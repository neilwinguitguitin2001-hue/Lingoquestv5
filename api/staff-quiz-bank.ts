import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';

const limits = { auth: { persistSession: false, autoRefreshToken: false } };

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Authorization');
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { error: 'Use GET.' });
  }
  const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
  if (!token) return send(401, { error: 'Sign in to open the staff quiz preview.' });
  const { searchParams } = new URL(req.url ?? '/', 'http://localhost');
  const moduleId = searchParams.get('module') ?? '';
  const grade = Number(/^g(7|8|9|10)-[a-z0-9-]{2,45}$/.exec(moduleId)?.[1]);
  if (!grade) return send(400, { error: 'Choose a valid curriculum module.' });

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !secret) return send(503, { error: 'The student question bank is temporarily unavailable.' });

  try {
    const viewer = createClient(url, key, { ...limits, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: authError } = await viewer.auth.getUser(token);
    if (!user || authError) return send(401, { error: 'Sign in again to continue.' });
    const { data: assignments } = await viewer.rpc('teaching_assignments', { p_teacher: user.id });
    const teacherGrades = assignments?.configured ? assignments.classes : assignments?.suggested;
    if (assignments) {
      if (!Array.isArray(teacherGrades) || !teacherGrades.some(item => item.grade === grade)) {
        return send(403, { error: 'This grade is outside your teaching assignments.' });
      }
    } else {
      const { data: workspace, error } = await viewer.rpc('school_governance_dashboard');
      if (error || (workspace?.role !== 'principal' && workspace?.role !== 'division')) {
        return send(403, { error: 'Approved school staff access is required.' });
      }
    }

    const database = createClient(url, secret, limits);
    const { data, error } = await database.from('quest_question_bank')
      .select('payload').eq('module_id', moduleId).like('id', '%-revised-%').order('id').limit(501);
    if (error || !data || data.length > 500) return send(503, { error: 'The student question bank is temporarily unavailable.' });
    if (data.length === 0) return send(404, { error: 'This module has no published student questions.' });
    return send(200, { questions: data.map(row => row.payload) });
  } catch {
    return send(503, { error: 'The student question bank is temporarily unavailable.' });
  }
}
