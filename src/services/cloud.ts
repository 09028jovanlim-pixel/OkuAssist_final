import { supabase } from './supabase';
import { Alarm, Task, UserProfile } from '../types';
import { normalizeRoutePrefs } from '../utils/routePrefs';

/** false in demo mode (no Supabase keys): everything then stays on the phone */
export const cloudEnabled = supabase !== null;

export interface CloudState {
  profile: UserProfile;
  tasks: Task[];
  alarms: Alarm[];
}

export interface CloudFetch {
  profile: UserProfile | null;
  tasks: Task[];
  alarms: Alarm[];
}

type ProfileRow = {
  display_name: string | null;
  disabilities: string[] | null;
  needs: string[] | null;
  text_scale: number | string | null;
  high_contrast: boolean | null;
  speak_replies: boolean | null;
  onboarded: boolean | null;
  route_prefs?: unknown;
};
type TaskRow = { id: string; title: string; time: string | null; date: string; done: boolean };
type AlarmRow = { id: string; label: string; hour: number; minute: number; enabled: boolean };

function client() {
  if (!supabase) throw new Error('Online database is not configured');
  return supabase;
}

function check(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function profileFromRow(r: ProfileRow): UserProfile {
  const scale = Number(r.text_scale);
  const textScale: UserProfile['textScale'] = scale === 1.25 ? 1.25 : scale === 1.5 ? 1.5 : 1;
  return {
    name: r.display_name ?? '',
    disabilities: (r.disabilities ?? []) as UserProfile['disabilities'],
    needs: (r.needs ?? []) as UserProfile['needs'],
    textScale,
    highContrast: r.high_contrast ?? false,
    speakReplies: r.speak_replies ?? false,
    onboarded: r.onboarded ?? false,
    routePrefs: normalizeRoutePrefs(r.route_prefs),
  };
}

const taskRow = (userId: string, t: Task) => ({
  id: t.id,
  user_id: userId,
  title: t.title,
  time: t.time || null,
  date: t.date,
  done: t.done,
});

// notificationId is not saved: it belongs to this phone only
const alarmRow = (userId: string, a: Alarm) => ({
  id: a.id,
  user_id: userId,
  label: a.label,
  hour: a.hour,
  minute: a.minute,
  enabled: a.enabled,
});

export async function fetchAll(userId: string): Promise<CloudFetch> {
  const c = client();
  const [p, t, a] = await Promise.all([
    c.from('profiles').select('*').eq('id', userId).maybeSingle(),
    c.from('tasks').select('*').eq('user_id', userId),
    c.from('alarms').select('*').eq('user_id', userId),
  ]);
  check(p.error);
  check(t.error);
  check(a.error);
  return {
    profile: p.data ? profileFromRow(p.data as ProfileRow) : null,
    tasks: ((t.data ?? []) as TaskRow[]).map((r) => ({
      id: r.id,
      title: r.title,
      time: r.time ?? '',
      date: r.date,
      done: r.done,
    })),
    alarms: ((a.data ?? []) as AlarmRow[]).map((r) => ({
      id: r.id,
      label: r.label,
      hour: r.hour,
      minute: r.minute,
      enabled: r.enabled,
    })),
  };
}

export async function upsertProfile(userId: string, p: UserProfile): Promise<void> {
  const row = {
    id: userId,
    display_name: p.name,
    disabilities: p.disabilities,
    needs: p.needs,
    text_scale: p.textScale,
    high_contrast: p.highContrast,
    speak_replies: p.speakReplies,
    onboarded: p.onboarded,
  };
  const { error } = await client()
    .from('profiles')
    .upsert({ ...row, route_prefs: p.routePrefs });
  // If migration 003 has not been run yet, the column is missing. Save everything else so the
  // rest of the app keeps working (route settings then stay on this phone only).
  if (error && /route_prefs/i.test(error.message)) {
    console.warn('route_prefs column missing: run supabase/migrations/003_route_prefs.sql');
    check((await client().from('profiles').upsert(row)).error);
    return;
  }
  check(error);
}

export async function upsertTask(userId: string, t: Task): Promise<void> {
  check((await client().from('tasks').upsert(taskRow(userId, t))).error);
}

export async function upsertAlarm(userId: string, a: Alarm): Promise<void> {
  check((await client().from('alarms').upsert(alarmRow(userId, a))).error);
}

export async function deleteRow(table: 'tasks' | 'alarms', id: string): Promise<void> {
  check((await client().from(table).delete().eq('id', id)).error);
}

/** Delete online rows that are not in `keep`. */
async function pruneRows(table: 'tasks' | 'alarms', userId: string, keep: string[]): Promise<void> {
  const c = client();
  const { data, error } = await c.from(table).select('id').eq('user_id', userId);
  check(error);
  const stale = ((data ?? []) as { id: string }[]).map((r) => r.id).filter((id) => !keep.includes(id));
  if (stale.length) check((await c.from(table).delete().in('id', stale)).error);
}

/**
 * Send a whole state online. With prune = true the online copy is made identical
 * (rows that are not on the phone are deleted). With prune = false nothing is deleted.
 */
export async function pushAll(userId: string, s: CloudState, prune: boolean): Promise<void> {
  const c = client();
  await upsertProfile(userId, s.profile);
  if (s.tasks.length) check((await c.from('tasks').upsert(s.tasks.map((t) => taskRow(userId, t)))).error);
  if (s.alarms.length) check((await c.from('alarms').upsert(s.alarms.map((a) => alarmRow(userId, a)))).error);
  if (prune) {
    await pruneRows('tasks', userId, s.tasks.map((t) => t.id));
    await pruneRows('alarms', userId, s.alarms.map((a) => a.id));
  }
}
