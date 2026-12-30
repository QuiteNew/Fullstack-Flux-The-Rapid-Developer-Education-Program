// Where the data comes from: json-server (`npm run api`, or `npm run all`), which serves
// server/db.json at localhost:3000.
//
// To use the public JSONPlaceholder instead, change this one line to
// 'https://jsonplaceholder.typicode.com'. It has the same routes but a different data shape:
// numeric ids, and no likes or publishedAt on posts. The mapping functions in
// users/user-dto.ts turn both shapes into the same client model, so nothing else changes.
// (Its POST and DELETE only pretend, though: nothing is saved.)
export const API = 'http://localhost:3000';
