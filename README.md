# Foundline · a voice lost-and-found desk

## Foundline Match · MoonBit

The [offline verification engine](match/README.md) selects a question without reading inventory values aloud. It runs independently of the JavaScript phone prototype below. With the MoonBit CLI installed, run these commands from the repository root.

```sh
cd match
moon test
moon run replay
moon bench
```

The [public API scenario](match/desk_test.mbt) follows a caller who gives an incorrect marking, corrects it and then withdraws it. Staff see the candidate count return from zero to one to two. The caller receives only a question or a referral to staff. The replay prints both views for demonstration using synthetic records. No call authorizes collection.

Development used AI assistance for implementation, tests and documentation.

## Voice prototype

Two blue bottles came back from the library. Only one has a fox sticker.
Foundline asks the caller what they remember without reading out a list of possible answers.

**Prototype status** · Synthetic inventory. Local transport and matching tests only.
A carrier call, model behavior and live deployment are still unverified.

## Try it without accounts

Use Node.js 24. Run these commands from the repository root. The root package is the original translation demo. Foundline has its own dependencies.

```sh
cd hotline
npm ci --ignore-scripts
npm test
npm run demo -- fox
npm run demo -- moon
npm run demo -- circle
```

The CLI replays the **matching tool** with structured answers. It prints both sides for inspection. Fox and moon should route to different staff bins. Circle should request another description. The tests also exercise a local WebSocket and HTTP webhook with synthetic signatures and a simulated model.

## Voice modes

The sample environment selects **ConversationRelay**. Twilio handles speech recognition and synthesis. A local English dialogue policy extracts a limited set of keywords and asks for missing facts. No external LLM key is used. ConversationRelay requires an eligible upgraded Twilio account and activation. A trial alone is insufficient. Unknown words, negation and ambiguity can require staff assistance.

For **Media Streams**, set VOICE_MODE=media and provide an OpenAI Realtime key in a supported region. The diagram below describes this second mode.

## How a Media Streams call works

```mermaid
sequenceDiagram
    participant C as Caller
    participant T as Twilio Voice
    participant F as Foundline
    participant A as Realtime model
    participant D as Property desk
    C->>T: Inbound call
    T->>F: Signed POST /incoming-call
    F-->>T: Disclosure and Connect Stream
    T->>F: Signed WebSocket /intercept
    F->>A: PCMU audio
    A->>F: check_desk with caller's description
    F->>D: Possible match, reference and bin
    F-->>A: Reference only, or request another detail
    A-->>F: Speech
    F-->>T: Audio or clear on interruption
    T-->>C: Instructions for in-person verification
```

The model never receives the inventory or storage bin from the tool. Each call gets its own matching state. Two failed complete descriptions end the search. Identical matches go to a person. A six-digit reference helps staff find a console entry. It has no authority to release property.

## Live configuration

Use only where both providers support your account and location. Live use can incur charges. Check billing, number restrictions and consent before testing. Use fictional items and a dedicated test number.

1. In `hotline`, copy `.env.example` to `.env`. Set the Twilio Auth Token for webhook validation and, only for Media Streams, an OpenAI API key with Realtime access. Do not share or commit credentials.
2. Open an HTTPS tunnel with WebSocket support to 127.0.0.1:5050. Set NGROK_DOMAIN to the public hostname only. Set the Twilio number's incoming voice webhook to HTTPS POST at `https://YOUR_HOST/incoming-call`. Keep the hostname and paths unchanged through the proxy. Update both settings after tunnel changes.
3. Run `npm start` from `hotline`. Have the desk operator watch the local console. No Studio, Flex, outbound dialer or second number is used in this fork's hotline.
4. Call the test number. Say “I lost a blue bottle at the library.” Wait for the identifying detail question. Say “A fox sticker.” Verify that the spoken reference matches the console and no bin is spoken. Repeat with an unknown description. Never give real identifying information.

## Scope and limitations

Each call is capped at 180 seconds. The app keeps no recording or transcript files. Audio is processed by the providers and their own retention policies apply. The console contains temporary references and bins. There is no persistent ticket database, cross-call rate limiting, or ownership verification. Use this controlled demo with synthetic data only. A deployed service would also need access controls, abuse protection and retention policies. The matcher uses exact English fields after model normalization. It can miss synonyms or misheard speech.

## Origin

MIT. Forked from [Twilio Samples](https://github.com/twilio-samples/live-translation-openai-realtime-api/tree/ce3c01a12bd9df2c56adf54073cce2d6f861f6b4). [Upstream instructions](UPSTREAM.md) describe the separate translation app. This version adapts its StreamSocket for Node 24 and adds a one-call voice gateway, tool-based matching, operator handoff, interruption handling and offline tests. The new implementation and documentation were developed with OpenAI Codex. See [demo outline](hotline/DEMO.md).

