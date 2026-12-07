import { createHmac } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIP } from 'node:net';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req: IncomingMessage & {body?: unknown}, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(405, { error: 'Use POST.' });
  }

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const unavailable = { error: 'Could not check the class code. Please try again.' };
  if (!url || !secret) return send(503, unavailable);

  let body = req.body;
  try {
    if (body === undefined) {
      let source = '';
      for await (const chunk of req) {
        source += chunk;
        if (Buffer.byteLength(source) > 512) return send(413, { error: 'Request too large.' });
      }
      body = source;
    }
    if (typeof body === 'string') {
      if (Buffer.byteLength(body) > 512) return send(413, { error: 'Request too large.' });
      body = JSON.parse(body);
    }
  } catch {
    return send(400, { error: 'Enter the class code from your teacher.' });
  }
  const code = (body as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || code.length > 80 || code.trim().length < 4 || code.trim().length > 40) {
    return send(400, { error: 'Enter the class code from your teacher.' });
  }

  // Vercel supplies this header, and the local server uses its connection address.
  const address = process.env.VERCEL === '1'
    ? req.headers['x-vercel-forwarded-for']
    : req.socket?.remoteAddress;
  if (typeof address !== 'string' || !isIP(address)) return send(503, unavailable);
  const caller = createHmac('sha256', secret).update('lingoquest:class-code:' + address).digest('hex');

  try {
    const client = createClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) },
    });
    const { data, error } = await client.rpc('check_class_code', { p_code: code.trim(), p_caller: caller });
    if (error || !data) return send(503, unavailable);
    if (typeof data.retryAfter === 'number') {
      res.setHeader('Retry-After', String(data.retryAfter));
      return send(429, { error: 'Too many class code checks. Wait a few minutes and try again.' });
    }
    return send(200, data.choices ?? null);
  } catch {
    return send(503, unavailable);
  }
}
