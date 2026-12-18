import StreamSocket from '../src/services/StreamSocket.ts';
import { desk, tool } from './desk.mjs';
const instructions = `You are Foundline, an AI demo for a campus lost-property desk with synthetic inventory.
Greet briefly and ask what they lost. Speak the caller's language. Ask one short question at a time.
Collect type of item, color, location and distinctive sticker or symbol. Normalize to singular English nouns.
Call check_desk with all known facts before announcing any result. Never suggest features or reveal other items.
If asked for a field, ask only for that. On retry ask to recheck the description without giving hints.
If manual, refer to campus reception. For possible, read the demo reference digit by digit and ask them to bring proof to reception.
Never promise ownership or release. Never request name, address, phone number or ID. Do not invent a reference.`;
export function bridge(socket, connect, record) {
  const stream = new StreamSocket({
    socket,
    logger: {
      info() {},
      error() {
        console.warn('Stream event rejected');
      },
    },
  });
  const lookup = desk();
  let ai,
    ready = false,
    ended = false,
    issued = false;
  const queued = [];
  const push = (obj) => ai.send(JSON.stringify(obj));
  const stop = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    if (ai) ai.close();
    socket.close();
  };
  const timer = setTimeout(stop, 180000);
  socket.once('close', stop);
  socket.once('error', stop);
  stream.onStop(stop);
  stream.onMedia((msg) => {
    if (!ai || ended) return;
    const packet = {
      type: 'input_audio_buffer.append',
      audio: msg.media.payload,
    };
    if (ready) push(packet);
    else if (queued.length < 250) queued.push(packet);
  });
  stream.onStart(() => {
    if (ai || ended) return stop();
    ai = connect();
    ai.once('error', stop);
    ai.once('close', stop);
    ai.on('message', (raw) => {
      if (ended) return;
      try {
        const e = JSON.parse(raw.toString());
        switch (e.type) {
          case 'session.created':
            push({
              type: 'session.update',
              session: {
                type: 'realtime',
                instructions,
                tools: [tool],
                audio: {
                  input: {
                    format: { type: 'audio/pcmu' },
                    turn_detection: {
                      type: 'server_vad',
                      interrupt_response: true,
                    },
                  },
                  output: { format: { type: 'audio/pcmu' }, voice: 'marin' },
                },
              },
            });
            break;
          case 'session.updated':
            if (ready) return;
            ready = true;
            push({ type: 'response.create' });
            queued.splice(0).forEach(push);
            break;
          case 'response.output_audio.delta':
            stream.send([e.delta]);
            break;
          case 'input_audio_buffer.speech_started':
            socket.send(
              JSON.stringify({ event: 'clear', streamSid: stream.streamSid }),
            );
            break;
          case 'response.done': {
            const calls = e.response.output.filter(
              (o) => o.type === 'function_call',
            );
            for (const c of calls) {
              let result = { status: 'manual' };
              if (c.name === tool.name)
                result = lookup(JSON.parse(c.arguments));
              if (result.bin && !issued) {
                record(result.reference, result.bin);
                issued = true;
              }
              const { bin, ...safe } = result;
              push({
                type: 'conversation.item.create',
                item: {
                  type: 'function_call_output',
                  call_id: c.call_id,
                  output: JSON.stringify(safe),
                },
              });
            }
            if (calls.length) push({ type: 'response.create' });
            break;
          }
          case 'error':
            console.warn('Realtime error', e.error?.code);
            stop();
            break;
        }
      } catch {
        stop();
      }
    });
  });
}
