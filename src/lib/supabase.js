import { createClient } from '@supabase/supabase-js';

const CONFIG_KEY = 'classarc_supabase_config';

let cachedClient = null;
let cachedSignature = '';

export function getSupabaseConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

  if (envUrl && envKey && !envUrl.includes('your-project-id')) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim(), source: 'runtime' };
      }
    }
  } catch {
    // ignore storage errors
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function isSupabaseConfigured() {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export function getSupabase() {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;

  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  cachedSignature = sig;
  return cachedClient;
}

export function saveSupabaseConfig(url, anonKey) {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();
  if (!cleanUrl.startsWith('https://')) {
    throw new Error('Supabase URL must start with https://');
  }
  if (cleanKey.length < 20) {
    throw new Error('Please enter a valid Supabase anon/public key.');
  }
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
  cachedClient = null;
  cachedSignature = '';
  return getSupabase();
}

export function clearSupabaseConfig() {
  localStorage.removeItem(CONFIG_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export async function testSupabaseConnection() {
  const client = getSupabase();
  if (!client) {
    return { ok: false, message: 'No Supabase credentials configured yet.' };
  }
  try {
    const { error } = await client.from('boards').select('code').limit(1);
    if (error) {
      return {
        ok: false,
        message: `Connected, but schema check returned: ${error.message}. Run supabase/schema.sql in your SQL Editor.`
      };
    }
    return { ok: true, message: 'Connected to Supabase successfully! Tables and RLS are ready.' };
  } catch (err) {
    return { ok: false, message: err?.message || 'Unable to reach Supabase project.' };
  }
}
