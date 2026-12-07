import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alarm, Task, UserProfile } from '../types';
import { CloudState, cloudEnabled, fetchAll, pushAll } from './cloud';
import { isUuid, uuid } from '../utils/id';

/** Local copies (a cache) are saved per user on the phone. */
export const storageKey = (name: string, userId: string) => `oku.${name}.v2.${userId}`;

export interface LocalState {
  profile: UserProfile | null;
  tasks: Task[];
  alarms: Alarm[];
}

export interface Reconciled {
  state: CloudState;
  /** true if changes made earlier still have not reached the online database */
  dirty: boolean;
  /** true once this phone has loaded the online data at least once */
  synced: boolean;
  error: string | null;
}

export const OFFLINE_MESSAGE =
  'Could not reach the online database. Your changes are kept on this phone and will be sent later.';

/** Old local items used timestamps as ids. Supabase needs uuids. */
function withUuids(s: CloudState): CloudState {
  return {
    profile: s.profile,
    tasks: s.tasks.map((t) => (isUuid(t.id) ? t : { ...t, id: uuid() })),
    alarms: s.alarms.map((a) => (isUuid(a.id) ? a : { ...a, id: uuid() })),
  };
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const ids = new Set(primary.map((x) => x.id));
  return [...primary, ...secondary.filter((x) => !ids.has(x.id))];
}

const named = (p: UserProfile, fallbackName: string): UserProfile => ({ ...p, name: p.name || fallbackName });

/**
 * Decide what the phone should show, and bring the phone and Supabase in line.
 *
 *  - Demo mode: nothing online, use the phone copy.
 *  - Changes that failed to upload earlier (dirty): send the phone copy online.
 *  - First time this phone talks to Supabase: MERGE the phone's old data with the online data and upload the difference.
 *  - Otherwise: the online data wins.
 */
export async function reconcile(userId: string, local: LocalState, fallbackProfile: UserProfile): Promise<Reconciled> {
  const own: CloudState = { profile: local.profile ?? fallbackProfile, tasks: local.tasks, alarms: local.alarms };
  if (!cloudEnabled) return { state: own, dirty: false, synced: false, error: null };

  let dirty = false;
  let synced = false;
  try {
    dirty = (await AsyncStorage.getItem(storageKey('dirty', userId))) === '1';
    synced = (await AsyncStorage.getItem(storageKey('synced', userId))) === '1';

    let result: CloudState;
    if (dirty && synced) {
      result = withUuids(own);
      await pushAll(userId, result, true);
    } else {
      const cloud = await fetchAll(userId);
      if (synced) {
        result = {
          profile: cloud.profile ? named(cloud.profile, fallbackProfile.name) : own.profile,
          tasks: cloud.tasks,
          alarms: cloud.alarms,
        };
      } else {
        const mine = withUuids(own);
        const profile = cloud.profile?.onboarded
          ? cloud.profile
          : local.profile?.onboarded
          ? local.profile
          : cloud.profile ?? mine.profile;
        result = {
          profile: named(profile, fallbackProfile.name),
          tasks: mergeById(cloud.tasks, mine.tasks),
          alarms: mergeById(cloud.alarms, mine.alarms),
        };
        const needsUpload =
          result.tasks.length > cloud.tasks.length ||
          result.alarms.length > cloud.alarms.length ||
          (!cloud.profile?.onboarded && result.profile.onboarded);
        if (needsUpload) await pushAll(userId, result, false);
      }
    }

    await AsyncStorage.removeItem(storageKey('dirty', userId));
    await AsyncStorage.setItem(storageKey('synced', userId), '1');
    return { state: result, dirty: false, synced: true, error: null };
    } catch (e) {
    console.warn('Supabase sync failed:', e);
    return { state: own, dirty, synced, error: OFFLINE_MESSAGE };
  }}