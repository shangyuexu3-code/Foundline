import WebSocket from 'ws';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import twilio from 'twilio';
import { randomUUID } from 'node:crypto';
import { desk, inventory } from './desk.mjs';
import { bridge } from './bridge.mjs';
import { createGateway } from './http.mjs';
const item = { item: 'bottle', color: 'blue', place: 'library', mark: 'fox' };
test('no hints before proof', () =>
  assert.deepEqual(desk()({ ...item, mark: '' }), { ask: 'mark' }));
test('two similar bottles use distinct staff bins', () => {
  assert.equal(desk()(item).bin, 'A13');
  assert.equal(desk()({ ...item, mark: ' Moon ' }).bin, 'A12');
});
test('duplicate item needs staff', () =>
  assert.equal(desk([...inventory, inventory[1]])(item).status, 'manual'));
test('lock after two failures; separate calls are independent', () => {
  const check = desk(),
    wrong = { ...item, mark: 'cat' };
  assert.equal(check(wrong).status, 'retry');
  assert.equal(check(wrong).status, 'manual');
  assert.equal(check(item).status, 'manual');
  assert.equal(desk()(item).status, 'possible');
});
class Peer extends EventEmitter {
  out = [];
  send(msg) {
    this.out.push(JSON.parse(msg));
  }
  receive(msg) {
    this.emit('message', Buffer.from(JSON.stringify(msg)));
  }
  close() {
    this.closed = true;
  }
}
test('replay media, barge-in, duplicate tool event, shutdown', (t) => {
  const phone = new Peer(),
    ai = new Peer(),
    log = [];
  bridge(
    phone,
    () => ai,
    (...args) => log.push(args),
  );
  t.after(() => phone.emit('close'));
  phone.receive({ event: 'start', start: { streamSid: 'M1' } });
  phone.receive({ event: 'media', media: { payload: 'YQ==' } });
  ai.receive({ type: 'session.created' });
  ai.receive({ type: 'session.updated' });
  assert.equal(ai.out.at(-1).audio, 'YQ==');
  ai.receive({ type: 'response.output_audio.delta', delta: 'Yg==' });
  assert.equal(phone.out[0].media.payload, 'Yg==');
  ai.receive({ type: 'input_audio_buffer.speech_started' });
  assert.deepEqual(phone.out.at(-1), { event: 'clear', streamSid: 'M1' });
  for (const id of ['c1', 'c2'])
    ai.receive({
      type: 'response.done',
      response: {
        output: [
          {
            type: 'function_call',
            name: 'check_desk',
            call_id: id,
            arguments: JSON.stringify(item),
          },
        ],
      },
    });
  assert.equal(log.length, 1);
  assert.equal(log[0][1], 'A13');
  const reply = JSON.parse(ai.out.at(-2).item.output);
  assert.deepEqual(reply, { status: 'possible', reference: log[0][0] });
  phone.receive({ event: 'stop' });
  assert.ok(ai.closed);
});
test('signed TwiML only, no caller ID in XML', async (t) => {
  const token = randomUUID(),
    domain = 'desk.example.org';
  const app = createGateway(domain, token, () => {});
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const params = { From: 'synthetic-caller' };
  const sig = twilio.getExpectedTwilioSignature(
    token,
    'https://' + domain + '/incoming-call',
    params,
  );
  const post = (s) =>
    fetch('http://127.0.0.1:' + app.address().port + '/incoming-call', {
      method: 'POST',
      body: new URLSearchParams(params),
      headers: { 'x-twilio-signature': s },
    });
  assert.equal((await post('bad')).status, 403);
  const xml = await (await post(sig)).text();
  assert.ok(xml.includes('wss://desk.example.org/intercept'));
  assert.ok(!xml.includes(params.From));
});
test('real loopback WebSocket verifies Twilio handshake and routes audio both ways', async (t) => {
  const token = randomUUID(),
    domain = 'demo.example.org',
    ai = new Peer();
  const app = createGateway(domain, token, (socket) =>
    bridge(
      socket,
      () => ai,
      () => {},
    ),
  );
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => app.close());
  const url = 'ws://127.0.0.1:' + app.address().port + '/intercept';
  const invalid = new WebSocket(url);
  await once(invalid, 'error');
  const sig = twilio.getExpectedTwilioSignature(
    token,
    'https://' + domain + '/intercept',
    {},
  );
  const client = new WebSocket(url, { headers: { 'x-twilio-signature': sig } });
  t.after(() => client.terminate());
  await once(client, 'open');
  const audio = once(client, 'message', { signal: AbortSignal.timeout(3000) });
  ai.send = (msg) => {
    const event = JSON.parse(msg);
    if (event.type === 'input_audio_buffer.append')
      ai.receive({ type: 'response.output_audio.delta', delta: event.audio });
  };
  ai.on('newListener', (name) => {
    if (name === 'message')
      queueMicrotask(() => ai.receive({ type: 'session.updated' }));
  });
  client.send(
    JSON.stringify({ event: 'start', start: { streamSid: 'test-stream' } }),
  );
  client.send(JSON.stringify({ event: 'media', media: { payload: 'AQID' } }));
  const [reply] = await audio;
  assert.deepEqual(JSON.parse(reply.toString()), {
    event: 'media',
    streamSid: 'test-stream',
    media: { payload: 'AQID' },
  });
  client.close();
  await once(client, 'close');
});
