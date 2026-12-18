import { desk } from './desk.mjs';
const prompts = {
  item: 'What did you lose?',
  place: 'Where did you last see it?',
  color: 'What color was it?',
  mark: 'What was on its sticker or other distinctive marking?',
};
const words = {
  item: /\b(bottle|umbrella|backpack|rucksack|flask|bag|phone|wallet)\b/i,
  place: /\b(library|gym|station|cafe|park|bus|school)\b/i,
  color: /\b(blue|black|green|red|purple|yellow|white|gray|pink|brown)\b/i,
  mark: /\b(fox|moon|star|panda|circle|cat|dog|heart|sun|bird)\b/i,
};
export function dialogue(record) {
  const lookup = desk(),
    facts = {};
  let last = '',
    finished,
    turns = 0;
  return (sentence) => {
    if (finished) return finished;
    if (++turns > 7)
      return (finished = 'Please visit campus reception for a manual check.');
    const text = sentence.toLowerCase();
    if (/\b(no|not|without|or|maybe)\b/.test(text))
      return 'Please repeat only the details you are sure of.';
    for (const [field, re] of Object.entries(words)) {
      const value = text.match(re)?.[1];
      if (value)
        facts[field] =
          { flask: 'bottle', rucksack: 'backpack' }[value] || value;
    }
    if (last === 'mark' && !words.mark.test(text)) facts.mark = 'unknown';
    const result = lookup(facts);
    if (result.ask) {
      last = result.ask;
      return prompts[last];
    }
    if (result.status === 'retry') {
      delete facts.mark;
      last = 'mark';
      return 'Please double-check the description and the marking.';
    }
    if (!result.bin)
      return (finished = 'Please visit campus reception for a manual check.');
    record(result.reference, result.bin);
    return (finished =
      'Possible match. Your reference is ' +
      result.reference.split('').join(', ') +
      '. Bring proof of ownership to campus reception.');
  };
}
export function relay(socket, record) {
  const reply = dialogue(record);
  const timer = setTimeout(() => socket.close(), 180000);
  socket.once('close', () => clearTimeout(timer));
  socket.on('error', () => socket.close());
  socket.on('message', (raw) => {
    try {
      const e = JSON.parse(raw.toString());
      if (
        e.type === 'prompt' &&
        e.last === true &&
        typeof e.voicePrompt === 'string'
      ) {
        socket.send(
          JSON.stringify({
            type: 'text',
            token: reply(e.voicePrompt),
            last: true,
          }),
        );
      }
    } catch {
      socket.close();
    }
  });
}
