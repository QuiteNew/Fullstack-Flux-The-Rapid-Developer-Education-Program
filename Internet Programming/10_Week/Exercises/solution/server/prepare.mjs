// Prepares the json-server database.
//
// json-server rewrites its file on every POST, PUT, PATCH and DELETE. So the data we keep in git
// is db.seed.json, and the server works on a copy, db.json (ignored by git).
//
//   node server/prepare.mjs            copy the seed only if db.json does not exist yet
//   node server/prepare.mjs --reset    throw away all changes: copy the seed again
import { copyFileSync, existsSync } from 'node:fs';

const seed = new URL('./db.seed.json', import.meta.url);
const db = new URL('./db.json', import.meta.url);
const reset = process.argv.includes('--reset');

if (reset || !existsSync(db)) {
  copyFileSync(seed, db);
  console.log(reset ? 'server/db.json reset from db.seed.json' : 'server/db.json created from db.seed.json');
}
