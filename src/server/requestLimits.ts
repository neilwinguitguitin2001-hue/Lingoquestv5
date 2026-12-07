import { createHmac } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

type LimitScope = 'login-ip' | 'login-account' | 'grammar-user';

export async function consumeRequestLimit(
  client: SupabaseClient,
  secret: string,
  scope: LimitScope,
  identifier: string,
): Promise<number> {
  const digest = createHmac('sha256', secret).update(scope).update(':').update(identifier).digest('hex');
  const { data, error } = await client.rpc('consume_request_limit', { p_bucket: `${scope}:${digest}` });
  if (error || typeof data !== 'number') throw Error('Request limiter is unavailable.');
  return data;
}
