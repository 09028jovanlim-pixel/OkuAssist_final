import { supabase } from './supabase';

/** Address of your FastAPI server, from the app's .env file (EXPO_PUBLIC_API_URL). */
export const API_URL: string | null = process.env.EXPO_PUBLIC_API_URL
  ? process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')
  : null;

/** Sends the logged-in user's token so the server knows who is asking. */
export async function authHeader(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
