import { createSignupClient, supabase } from '../lib/supabase';

export const correctionLabels = {
  employee_id: 'Employee ID',
  school_assignment: 'School assignment',
};
export type CorrectionField = keyof typeof correctionLabels;
export type CorrectionRequest = {
  id: string;
  field: CorrectionField;
  requested_at: string;
  response: string | null;
  responded_at: string | null;
};
export type DivisionCorrection = Omit<CorrectionRequest, 'response' | 'responded_at'> & {
  school: string;
  principal: string;
  details: string;
};
export type PrincipalSettings = {
  display_name: string;
  username: string;
  school: string;
  status: 'approved';
  employee_id: string | null;
  contact_number: string | null;
  class_code: string | null;
  department: string | null;
  email: string;
  email_verified: boolean;
  pending_email: string | null;
  requests: CorrectionRequest[];
  authenticators?: { id: string; name: string }[];
};

const allowedMessages = new Set([
  'Enter a valid display name and phone number',
  'Enter the correction details',
  'A request for this detail is already pending',
  'Enter a response and a valid employee ID',
  'The request has already been handled',
  'The employee record is unavailable for this request',
]);

export async function principalRpc<T>(procedure: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Account services are unavailable.');
  const { data, error } = await supabase.rpc(procedure, args);
  if (error) throw new Error(allowedMessages.has(error.message) ? error.message : 'The request could not be completed. Check your access and try again.');
  return data as T;
}

export function demoEmail(email: string) {
  return /@example\.(test|invalid)$/i.test(email);
}

export async function changePrincipalCredential(accountId: string, currentPassword: string, change: { email: string } | { password: string },
  authenticator?: { factorId: string; code: string }) {
  const settings = await principalRpc<PrincipalSettings>('staff_account_settings');
  if (!settings?.email || !settings.email_verified) throw new Error('A verified sign-in email is required.');
  if ('email' in change && demoEmail(settings.email)) throw new Error('This sample account uses password sign-in.');

  const factors = settings.authenticators ?? [];
  if (factors.length && (!authenticator || !factors.some(factor => factor.id === authenticator.factorId) || !/^\d{6}$/.test(authenticator.code))) {
    throw new Error('Enter a current six-digit code from your authenticator.');
  }

  const client = createSignupClient();
  const { data, error } = await client.auth.signInWithPassword({ email: settings.email, password: currentPassword });
  if (error || !data.session || data.user?.id !== accountId) {
    if (data.session) await client.auth.signOut({ scope: 'local' }).catch(() => {});
    throw new Error('The current password could not be verified. Check it and try again.');
  }
  try {
    if (factors.length && authenticator) {
      const { error: verificationError } = await client.auth.mfa.challengeAndVerify(authenticator);
      if (verificationError) throw new Error('The authenticator code could not be verified.');
    }
    const { error: updateError } = await client.auth.updateUser(change, { emailRedirectTo: window.location.origin });
    if (updateError) {
      if (updateError.code === 'same_password') throw new Error('Choose a different password.');
      if (updateError.code === 'weak_password') throw new Error('Choose a stronger password.');
      if (updateError.code === 'over_email_send_rate_limit') throw new Error('Wait a minute and try requesting the email change again.');
      throw new Error('The change could not be saved. Check your details and try again.');
    }
  } finally {
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
  }
}
