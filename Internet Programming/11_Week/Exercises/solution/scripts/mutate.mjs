// Exercise 3: "break the code on purpose and see which tests notice" — done by a script.
// This is mutation testing by hand: each "mutant" is one small, realistic bug. For each one we
// change src/app/stats/post-stats.ts, run both spec files, and put the file back.
//
//   npm run mutate        (takes a minute or two: every run is a real `ng test`)
//
// A test suite is only as good as the bugs it catches. A mutant that no test notices ("survived")
// is a bug your tests would let through.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../src/app/stats/post-stats.ts', import.meta.url);
const specs = {
  'AI tests': 'src/app/stats/post-stats.ai.spec.ts',
  'our tests': 'src/app/stats/post-stats.spec.ts',
};

const mutants = [
  ['total starts at 1', 'post.likes, 0)', 'post.likes, 1)'],
  ['average of nothing is NaN', '  if (posts.length === 0) return 0;\n', ''],
  ['sorted the wrong way', 'b.likes - a.likes', 'a.likes - b.likes'],
  ['tie-break forgotten', ' || time(b) - time(a)', ''],
  ['sorts the caller\'s array', '[...posts]', '(posts as Post[])'],
  ['months counted from 0', 'getUTCMonth() + 1', 'getUTCMonth()'],
];

const original = readFileSync(file, 'utf8');

function passes(spec) {
  const run = spawnSync(`npx ng test --watch=false --include ${spec}`, { shell: true, encoding: 'utf8' });
  return run.status === 0;
}

const rows = [];
try {
  for (const [name, spec] of Object.entries(specs)) {
    if (!passes(spec)) throw new Error(`${name} fail on the ORIGINAL code; fix that first.`);
  }
  for (const [name, find, replace] of mutants) {
    if (!original.includes(find)) throw new Error(`mutant "${name}": cannot find ${JSON.stringify(find)}`);
    writeFileSync(file, original.replace(find, replace));
    const row = { mutant: name };
    for (const [label, spec] of Object.entries(specs)) row[label] = passes(spec) ? 'survived' : 'caught';
    rows.push(row);
    console.log(`${name.padEnd(28)} AI tests: ${row['AI tests'].padEnd(9)} our tests: ${row['our tests']}`);
  }
} finally {
  writeFileSync(file, original);   // always put the real code back
}

console.log('\nCaught:', Object.keys(specs).map((label) =>
  `${label} ${rows.filter((r) => r[label] === 'caught').length}/${rows.length}`).join(', '));
