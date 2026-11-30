import { createClient } from '@supabase/supabase-js';
import type { ToolContext } from '@lovable.dev/mcp-js';
import type { Database } from '@/integrations/supabase/types';

function runtimeEnv(name: string): string | undefined {
  return process.env[name];
}
function configuredEnv(names: readonly string[]): string | undefined {
  for (const name of names) {
    const value = runtimeEnv(name)?.trim();
    if (value) return value;
  }
  return undefined;
}
function projectUrl(): string {
  const url = configuredEnv(['SUPABASE_URL', 'VITE_SUPABASE_URL']) ?? import.meta.env['VITE_SUPABASE_URL'];
  if (!url) throw new Error('A conexão de dados não está configurada.');
  return url;
}
function publishableKey(): string {
  const direct = configuredEnv(['SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY']);
  if (direct) return direct;
  const keyset = runtimeEnv('SUPABASE_PUBLISHABLE_KEYS');
  if (keyset) {
    try {
      const parsed: unknown = JSON.parse(keyset);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const keys = parsed as Record<string, unknown>;
        const key = [keys['default'], ...Object.values(keys)].find((value): value is string => typeof value === 'string' && value.trim().startsWith('sb_publishable_'));
        if (key) return key.trim();
      }
    } catch { /* Try the existing publishable/legacy configuration. */ }
  }
  const key = configuredEnv(['SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY']) ?? import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (!key) throw new Error('A conexão de dados não está configurada.');
  return key;
}
export function supabaseForUser(ctx: ToolContext) {
  const token = ctx.getToken();
  if (!ctx.isAuthenticated() || !token) throw new Error('Conecte sua conta para consultar seus dados.');
  return createClient<Database>(projectUrl(), publishableKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}