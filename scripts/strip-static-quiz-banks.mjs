import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// The deployed learner and staff games use the published question bank.
// Keep the historical snapshots available to curriculum tooling in the repository.
const directory = 'dist/assets/curriculum/content';
const names = await readdir(directory);
for (const name of names.filter(name => name.endsWith('.json'))) {
  const path = join(directory, name);
  const payload = JSON.parse(await readFile(path, 'utf8'));
  if (!Object.hasOwn(payload, 'games')) continue;
  delete payload.games;
  await writeFile(path, JSON.stringify(payload) + '\n');
}
