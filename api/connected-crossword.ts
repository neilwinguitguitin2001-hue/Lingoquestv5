import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { createRequire } from 'node:module';
import type { createServerCrossword } from '../src/server/connectedCrosswordCurriculum';

const require = createRequire(import.meta.url);

const validSessionId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST') return send(405, { error: 'Use POST.' });

  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return send(401, { error: 'Sign in to open a scored crossword.' });
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !anon || !secret) return send(503, { error: 'Scored crosswords are temporarily unavailable.' });

  try {
    let raw = req.body;
    if (raw === undefined) {
      let payload = '';
      for await (const chunk of req) {
        payload += chunk;
        if (payload.length > 4096) return send(413, { error: 'Request too large.' });
      }
      raw = payload;
    }
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch { return send(400, { error: 'Invalid crossword request.' }); }
    }
    if (!raw || typeof raw !== 'object') return send(400, { error: 'Invalid crossword request.' });
    const body = raw as Record<string, unknown>;
    const { data: { user }, error: authError } = await createClient(url, anon, options).auth.getUser(token);
    if (authError || !user) return send(401, { error: 'Sign in again to continue.' });
    const admin = createClient(url, secret, options);

    if (body.action === 'start') {
      const difficulty = body.difficulty;
      const moduleId = body.moduleId;
      if (typeof moduleId !== 'string' || (difficulty !== 'easy' && difficulty !== 'moderate' && difficulty !== 'hard')) {
        return send(400, { error: 'Choose a module and difficulty.' });
      }
      const curriculum = require('../src/server/connectedCrosswordCurriculum.cjs') as {
        createServerCrossword: typeof createServerCrossword;
      };
      const board = curriculum.createServerCrossword(moduleId, difficulty);
      if (!board) return send(422, { error: 'This module’s crossword could not be opened.' });

      const { data, error } = await admin.rpc('quest_connected_start', {
        p_user: user.id,
        p_module: moduleId,
        p_difficulty: difficulty,
        p_questions: board.entries.map(({ question }) => question),
      });
      if (error) {
        if (error.code === 'P0001') return send(403, { error: error.message });
        console.error('Connected crossword start failed', error.code);
        return send(503, { error: 'The scored crossword could not be opened. Please try again.' });
      }

      const entries = board.entries.map(({ question, letters, ...placement }) => ({
        ...placement,
        letters: '•'.repeat(letters.length),
        question: {
          id: question.id,
          prompt: question.prompt,
          contextSentence: question.contextSentence,
          type: question.type,
          difficulty: question.difficulty,
          timeLimitSeconds: 0,
          answer: '',
          explanation: '',
        },
      }));
      return send(200, { ...data, board: { rows: board.rows, columns: board.columns, cells: board.cells, entries } });
    }

    if (body.action === 'submit') {
      const { sessionId, answers } = body;
      if (typeof sessionId !== 'string' || !validSessionId.test(sessionId) ||
          !Array.isArray(answers) || answers.length !== 5 ||
          !answers.every(answer => typeof answer === 'string' && /^[A-Z]{0,12}$/.test(answer))) {
        return send(400, { error: 'Invalid crossword submission.' });
      }
      const { data, error } = await admin.rpc('quest_connected_submit', {
        p_user: user.id, p_session: sessionId, p_answers: answers,
      });
      if (error) {
        if (error.code === 'P0001') return send(403, { error: error.message });
        console.error('Connected crossword submit failed', error.code);
        return send(503, { error: 'Could not save this grid. Please retry.' });
      }
      return send(200, data);
    }
    return send(400, { error: 'Invalid crossword action.' });
  } catch (error) {
    console.error('Connected crossword service failed', error instanceof Error ? error.name : 'Unknown error');
    return send(503, { error: 'The crossword service is temporarily unavailable. Please try again.' });
  }
}
