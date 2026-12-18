import { relay } from './relay.mjs';
const useRelay = process.env.VOICE_MODE === 'relay';
import WebSocket from 'ws';
import { bridge } from './bridge.mjs';
import { createGateway } from './http.mjs';
const { NGROK_DOMAIN, TWILIO_AUTH_TOKEN, OPENAI_API_KEY } = process.env;
if (!useRelay && !OPENAI_API_KEY) throw Error('Missing OPENAI_API_KEY');
const connect = () =>
  new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-realtime', {
    headers: { Authorization: 'Bearer ' + OPENAI_API_KEY },
    handshakeTimeout: 12000,
  });
const record = (ref, bin) =>
  console.log('Desk only |', ref, '| bin', bin, '| verify proof in person');
createGateway(
  NGROK_DOMAIN,
  TWILIO_AUTH_TOKEN,
  (s) => (useRelay ? relay(s, record) : bridge(s, connect, record)),
  useRelay,
).listen(5050, '127.0.0.1', () =>
  console.log('Foundline ready on localhost:5050'),
);
