import { Place, Task, UserProfile } from '../types';
import { FEATURE_LABELS, assessPlace } from './accessibility';
import { supabase } from './supabase';
import { fmtTime, todayStr } from '../utils/date';
import { pickChatPlaces, toChatPlaces } from './chatPlaces';
import { PlaceReports } from './reportLogic';

/**
 * Address of your FastAPI server, set in the app's .env file, for example:
 *   EXPO_PUBLIC_API_URL=http://192.168.1.23:8000
 * If it is empty, the chat uses the simple built-in replies below.
 * The instruction sheet for the AI now lives on the server (app/prompt.py).
 */
const API_URL: string | null = process.env.EXPO_PUBLIC_API_URL || null;

export interface HistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatAction {
  type: 'add_task';
  title: string;
  time: string;
  date: string;
}

interface Context {
  profile: UserProfile;
  places: Place[];
  tasks: Task[];
  /** recent visitor reports for the places, so the chat can say what the map says */
  reports?: Record<string, PlaceReports>;
  /** earlier messages, so the AI remembers the conversation */
  history?: HistoryItem[];
  /** called when the AI adds a task for the user */
  onAddTask?: (title: string, time: string, date: string) => void;
}

async function authHeader(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function askAssistant(message: string, ctx: Context): Promise<string> {
  if (API_URL) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000); // local AI models can be slow
    try {
      const now = new Date();
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({
          message,
          profile: {
            name: ctx.profile.name,
            disabilities: ctx.profile.disabilities,
            needs: ctx.profile.needs,
          },
          tasks: ctx.tasks.map((t) => ({ id: t.id, title: t.title, time: t.time, date: t.date, done: t.done })),
          history: ctx.history ?? [],
          // The places the map has loaded: the chat may only talk about these
          places: toChatPlaces(pickChatPlaces(ctx.places), ctx.reports),
          today: todayStr(),
          now: fmtTime(now.getHours(), now.getMinutes()),
        }),
      });

      if (res.status === 401) return 'Your login has expired. Please log out and log in again.';
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { detail?: string } | null;
        return `Sorry, the assistant had a problem. ${typeof body?.detail === 'string' ? body.detail : ''}`.trim();
      }

      const data = (await res.json()) as { reply: string; actions?: ChatAction[] };
      (data.actions ?? []).forEach((a) => {
        if (a.type === 'add_task') ctx.onAddTask?.(a.title, a.time, a.date);
      });
      return data.reply;
    } catch (e) {
      // Server unreachable or too slow: fall back so the chat still works
      const why = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      console.warn('Assistant request failed:', API_URL, why);
      return (
        `Offline mode: I could not reach the assistant server (${API_URL}, ${why}). ` +
        localReply(message.toLowerCase(), ctx)
      );
    } finally {
      clearTimeout(timer);
    }
  }

  await new Promise((r) => setTimeout(r, 1000)); // fake latency
  return 'Built-in replies (no server address set in the app .env). ' + localReply(message.toLowerCase(), ctx);
}

// Simple built-in replies, used when there is no server. Can be deleted once the server is reliable.
function localReply(q: string, { profile, places, tasks }: Context): string {
  const name = profile.name ? `${profile.name}, ` : '';

  if (/(plan|today|task|schedule|reminder)/.test(q)) {
    const pending = tasks.filter((t) => !t.done && t.date === todayStr());
    if (!pending.length) return `${name}you have no pending tasks today. You can add some on the Home tab.`;
    return (
      `${name}you have ${pending.length} pending task${pending.length > 1 ? 's' : ''}: ` +
      pending.map((t) => `${t.title}${t.time ? ' at ' + t.time : ''}`).join(', ') +
      '.'
    );
  }

  if (/(where|go|visit|place|route|navigate|mall|clinic|park|station|recommend)/.test(q)) {
    const ranked = places
      .map((p) => ({ p, a: assessPlace(p, profile.needs) }))
      .sort((x, y) => order(x.a.verdict) - order(y.a.verdict));
    const best = ranked[0];
    if (!best) return 'I do not have any places in my data yet.';
    if (best.a.verdict === 'unsuitable')
      return `${name}none of the places I know match all your needs. Open the Navigate tab to see what each one is missing.`;
    const caveat =
      best.a.verdict === 'check'
        ? ` Some details are unknown or old (${[...best.a.unknown, ...best.a.stale]
            .map((f) => FEATURE_LABELS[f].toLowerCase())
            .join(', ')}). Please call ahead to confirm.`
        : '';
    return `${name}the best match for your needs is ${best.p.name} in ${best.p.area}.${caveat} Open the Navigate tab for step-by-step directions.`;
  }

  if (/(toilet|lift|ramp|elevator)/.test(q)) {
    return `${name}I can only answer this for a specific place. Open it in the Navigate tab and I will show what the data says and how recent it is.`;
  }

  return `${name}I can help you plan your day, find places that suit your needs, or describe a photo. What would you like to do?`;
}

const order = (v: 'suitable' | 'check' | 'unsuitable') => ({ suitable: 0, check: 1, unsuitable: 2 }[v]);

/** A photo for the server to describe. The picker already shrinks it; the server checks it again. */
export interface PhotoToDescribe {
  base64: string;
  mimeType: string;
}

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Normalises what the picker gives (mimeType can be missing or odd) to a type the server accepts. */
export function photoMediaType(mimeType: string | null | undefined): string {
  const t = (mimeType ?? '').toLowerCase();
  return PHOTO_TYPES.includes(t) ? t : 'image/jpeg';
}

/** Asks the server's AI to describe a photo for this user. Throws a message the person can read. */
export async function describeImage(photo: PhotoToDescribe, profile: UserProfile): Promise<string> {
  if (!API_URL) {
    return 'Photo descriptions need the server. Add EXPO_PUBLIC_API_URL to the app .env file.';
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(`${API_URL}/describe`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
      body: JSON.stringify({
        image_base64: photo.base64,
        media_type: photoMediaType(photo.mimeType),
        profile: { name: profile.name, disabilities: profile.disabilities, needs: profile.needs },
      }),
    });
    if (res.status === 401) return 'Your login has expired. Please log out and log in again.';
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { detail?: unknown } | null;
      const detail = typeof body?.detail === 'string' ? body.detail : `The server returned an error (${res.status}).`;
      return `Sorry, I could not describe this photo. ${detail}\n\nServer used by the app: ${API_URL}`;
    }
    const data = (await res.json()) as { description?: string };
    return data.description?.trim() || 'Sorry, I could not describe this photo. Please try another one.';
  } catch (e) {
    const why = e instanceof Error ? e.name : 'error';
    return why === 'AbortError'
      ? 'The description took too long. The server may be waking up, so please try again in a minute.'
      : 'Could not reach the server. Check that you have a connection and try again.';
  } finally {
    clearTimeout(timer);
  }
}
