import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  return url.length > 0 && anonKey.length > 0 && url.startsWith('http');
}

let browserClient: SupabaseClient | null = null;

/** Cliente Supabase para o navegador. Sem as env vars, retorna um cliente com URL vazia (as chamadas falham de forma controlada). */
export function createClient(): SupabaseClient {
  if (browserClient) return browserClient;
  browserClient = createBrowserClient(
    url || 'https://placeholder.supabase.co',
    anonKey || 'placeholder',
  );
  return browserClient;
}
