import { desk } from './desk.mjs';
const check = desk();
const info = {};
for (const [field, value] of Object.entries({
  item: 'bottle',
  color: 'blue',
  place: 'library',
  mark: process.argv[2] || 'fox',
})) {
  info[field] = value;
  const { bin, ...response } = check(info);
  console.log('Caller:', value, '| Hotline:', response);
  if (bin)
    console.log(
      'Staff only: inspect bin',
      bin,
      'and verify proof before release.',
    );
}
