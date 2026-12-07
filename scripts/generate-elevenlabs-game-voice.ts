import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { dashboardTours, getTourNarration, type TourRole } from '../src/data/dashboardTours';

import { gameVoiceDirectory, gameVoiceId } from '../src/data/gameVoice';
const model = 'eleven_multilingual_v2';
const root = fileURLToPath(new URL('..', import.meta.url));
const clips = new Map<string, string>();
for (const role of Object.keys(dashboardTours) as TourRole[]) {
  dashboardTours[role].forEach((step, index) => {
    const { clip, text, speech } = getTourNarration(role, index, step.target === 'quiz' ? 'LESSON_QUIZ' : 'MAP');
    clips.set(`tours/${clip}.mp3`, speech ?? text);
    if (role === 'student' && (step.target === 'quiz' || step.target === 'lesson')) {
      const alternate = getTourNarration(role, index, step.target === 'quiz' ? 'MAP' : 'LESSON_QUIZ');
      clips.set(`tours/${alternate.clip}.mp3`, alternate.text);
    }
  });
}
clips.set('quiz-results/perfect.mp3', 'Perfect round! You got every question right. Well done!');
clips.set('quiz-results/bridge.mp3', 'You passed and restored the bridge! Your next island quest is ready.');
clips.set('quiz-results/passed.mp3', 'Nice work! You passed this quest. Keep going when you’re ready.');
clips.set('quiz-results/practice.mp3', 'Practice round complete. Revisit the lesson examples, then give it another try.');

const characters = [...clips.values()].reduce((sum, line) => sum + line.length, 0);
console.log(`${clips.size - 4} tour clips and 4 quiz result clips, ${characters} characters.`);
if (process.argv.includes('--scripts')) {
  for (const [path, line] of clips) console.log(`\n${path}\n${line}`);
}
if (process.argv.includes('--generate')) await generate();

async function generate() {
  dotenv.config({ path: join(root, '.env.local'), quiet: true });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('Set ELEVENLABS_API_KEY privately in the workspace .env.local file or shell environment.');
  const headers = { 'xi-api-key': key };
  const destination = join(root, 'public', gameVoiceDirectory);
  const pending: [string, string][] = [];
  for (const [path, line] of clips) {
    if (!await readFile(join(destination, path)).then(isMp3, error => {
      if (error.code !== 'ENOENT') throw error;
      return false;
    })) pending.push([path, line.replaceAll(' & ', ' and ')]);
  }
  if (!pending.length) return;

  const subscription = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
    headers, signal: AbortSignal.timeout(15000),
  });
  if (!subscription.ok) throw new Error(`ElevenLabs subscription check failed (${subscription.status}).`);
  const { character_limit, character_count } = await subscription.json();
  const required = pending.reduce((sum, [, line]) => sum + line.length, 0);
  if (character_limit - character_count < required) {
    throw new Error(`This batch needs ${required} credits; ${Math.max(0, character_limit - character_count)} are available.`);
  }

  for (const [path, line] of pending) {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${gameVoiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ text: line, model_id: model }),
      signal: AbortSignal.timeout(90000),
    });
    if (!response.ok) throw new Error(`Generation stopped at ${path} (HTTP ${response.status}). Saved clips can be reused.`);
    const audio = Buffer.from(await response.arrayBuffer());
    if (!response.headers.get('content-type')?.startsWith('audio/') || !isMp3(audio)) {
      throw new Error(`Invalid MP3 response for ${path}.`);
    }
    const file = join(destination, path);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(`${file}.tmp`, audio);
    await rename(`${file}.tmp`, file);
    console.log(`Saved ${path}`);
  }
}

function isMp3(audio: Buffer) {
  return audio.length > 1000 && (audio.toString('ascii', 0, 3) === 'ID3'
    || (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0));
}
