import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PDF_MODULES } from '../src/data/curriculum/pdfCurriculum';
import { buildRevisedQuiz } from '../src/data/curriculum/revisedQuizQuestions';
import { createSourceGameSession, SOURCE_GAME_MODES } from '../src/utils/sourceGameSession';

const destination = resolve(process.argv[2] || '/private/tmp/lingoquest-reviewed-bank');
mkdirSync(destination, { recursive: true });
const quote = (text: string) => "'" + text.replaceAll("'", "''") + "'";
const levels = ['easy', 'moderate', 'hard'] as const;
const compact = (value: unknown) => quote(JSON.stringify(value)) + '::jsonb';
let bankCount = 0;
let roundCount = 0;
const batches: string[] = [];
// Keep the upload in restartable batches and leave the question data out of Git.
let block: string[] = [];
let blockBytes = 0;
function flush() {
  if (!block.length) return;
  const name = String(batches.length + 1).padStart(4, '0') + '.sql';
  writeFileSync(join(destination, name), "set local standard_conforming_strings=on;\n" +
    "insert into lq_private.quest_reviewed_import(module_id,bank,rounds) values\n" + block.join(',\n') +
    "\non conflict (module_id) do update set bank=excluded.bank,rounds=excluded.rounds;\n");
  batches.push(name);
  block = [];
  blockBytes = 0;
}

for (const module of PDF_MODULES) {
  const bank = buildRevisedQuiz(module);
  const rounds: {difficulty:string; ids:string[]}[] = [];
  for (const difficulty of levels) {
    for (const mode of SOURCE_GAME_MODES) {
      assert.ok(createSourceGameSession(module,bank,mode,difficulty,Math.random,new Set(),true), `${module.id} ${difficulty} ${mode}`);
    }
    const seen = new Set<string>();
    for (let seed = 1; seed <= 128 && seen.size < 20; seed++) {
      let state = seed + 128 * levels.indexOf(difficulty);
      const random = () => { state = (Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
      const game = createSourceGameSession(module,bank,'all',difficulty,random,new Set(),true);
      if (!game) continue;
      const ids = game.map(question=>question.id);
      const signature = [...ids].sort().join('|');
      if (seen.has(signature)) continue;
      seen.add(signature);
      rounds.push({difficulty,ids});
    }
    assert.ok(seen.size >= 12, `${module.id} ${difficulty}: insufficient distinct mixed rounds`);
  }
  const row = `(${quote(module.id)},${compact(bank)},${compact(rounds)})`;
  if (blockBytes + Buffer.byteLength(row) > 360_000) flush();
  block.push(row);
  blockBytes += Buffer.byteLength(row);
  bankCount += bank.length;
  roundCount += rounds.length;
}
flush();
writeFileSync(join(destination, 'manifest.json'), JSON.stringify({bankCount, roundCount, modules:PDF_MODULES.length, batches}));
console.log({bankCount, roundCount, modules:PDF_MODULES.length, batches:batches.length});
