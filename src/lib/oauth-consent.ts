import { supabase } from '@/integrations/supabase/client';

export type AuthorizationDetails = {
  authorization_id?: string;
  client?: { name?: string; client_name?: string; client_id?: string };
  user?: { email?: string };
  redirect_uri?: string;
  scope?: string;
  scopes?: string;
  redirect_url?: string;
  redirect_to?: string;
};
type OAuthResult = { data: AuthorizationDetails | null; error: { message: string } | null };
type OAuthClient = {
  getAuthorizationDetails(id: string): Promise<OAuthResult>;
  approveAuthorization(id: string): Promise<OAuthResult>;
  denyAuthorization(id: string): Promise<OAuthResult>;
};
// Keep the beta OAuth methods behind one typed adapter; use the managed SDK, never raw endpoints.
export const oauth = (supabase.auth as unknown as { oauth: OAuthClient }).oauth;

export function authorizationRedirect(details: AuthorizationDetails | null): string | null {
  const target = details?.redirect_url ?? details?.redirect_to;
  if (!target) return null;
  try {
    const parsed = new URL(target);
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : null;
  } catch { return null; }
}