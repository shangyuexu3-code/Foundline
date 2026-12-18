import { randomInt } from 'node:crypto';
export const inventory = [
  ['bottle', 'blue', 'library', 'moon', 'A12'],
  ['bottle', 'blue', 'library', 'fox', 'A13'],
  ['backpack', 'black', 'gym', 'panda', 'B07'],
  ['umbrella', 'green', 'station', 'star', 'C15'],
];
export const tool = {
  type: 'function',
  name: 'check_desk',
  description:
    'Check a lost item. Use only details supplied by caller. Send all known details each turn. Never guess.',
  parameters: {
    type: 'object',
    properties: Object.fromEntries(
      ['item', 'color', 'place', 'mark'].map((key) => [
        key,
        {
          type: 'string',
          description:
            'Single English noun, or empty if unknown. For mark use the motif only.',
        },
      ]),
    ),
    additionalProperties: false,
  },
};
export function desk(rows = inventory) {
  let attempts = 0,
    closed;
  return (data) => {
    if (closed) return closed;
    const fields = ['item', 'color', 'place', 'mark'];
    const values = fields.map((k) =>
      typeof data?.[k] === 'string' ? data[k].trim().toLowerCase() : '',
    );
    const i = values.indexOf('');
    if (i >= 0) return { ask: fields[i] };
    const matches = rows.filter((row) => values.every((v, j) => v === row[j]));
    if (matches.length === 1) {
      return (closed = {
        status: 'possible',
        reference: randomInt(100000, 1000000).toString(),
        bin: matches[0][4],
      });
    }
    if (++attempts >= 2 || matches.length > 1)
      return (closed = { status: 'manual' });
    return { status: 'retry' };
  };
}
