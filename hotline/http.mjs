import twilio from 'twilio';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
export function createGateway(domain, token, accept, useRelay = false) {
  if (!token || !domain || !/^[a-z0-9.-]+$/i.test(domain))
    throw Error('Set public DNS name and Twilio token');
  const verify = (req, params) =>
    twilio.validateRequest(
      token,
      req.headers['x-twilio-signature'] || '',
      'https://' + domain + req.url,
      params,
    );
  const server = createServer(async (req, res) => {
    try {
      if (req.method !== 'POST' || req.url !== '/incoming-call') {
        res.writeHead(404).end();
        return;
      }
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 65536) {
          res.writeHead(413).end();
          return;
        }
      }
      if (!verify(req, Object.fromEntries(new URLSearchParams(body)))) {
        res.writeHead(403).end();
        return;
      }
      const xml = new twilio.twiml.VoiceResponse();
      if (useRelay) {
        xml
          .connect()
          .conversationRelay({
            url: 'wss://' + domain + '/intercept',
            welcomeGreeting:
              'Foundline AI demo. Use fictional details only. What did you lose?',
          });
      } else {
        xml.say(
          'AI demo. Use fictional details only. Audio goes to OpenAI. Hang up now to opt out.',
        );
        xml.pause({ length: 2 });
        xml
          .connect()
          .stream({ name: 'Foundline', url: 'wss://' + domain + '/intercept' });
      }
      res.writeHead(200, { 'Content-Type': 'text/xml' }).end(xml.toString());
    } catch {
      res.writeHead(400).end();
    }
  });
  const ws = new WebSocketServer({ noServer: true, maxPayload: 65536 });
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/intercept' || !verify(req, {})) return socket.destroy();
    ws.handleUpgrade(req, socket, head, accept);
  });
  return server;
}
