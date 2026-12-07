import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alarm, Task, UserProfile } from '../types';
import { Colors, palette } from '../theme';
import { cancelAlarm, cancelAllAlarms, scheduleAlarm } from '../services/alarms';
import { cloudEnabled, deleteRow, pushAll, upsertAlarm, upsertProfile, upsertTask } from '../services/cloud';
import { LocalState, OFFLINE_MESSAGE, reconcile, storageKey } from '../services/sync';
import { todayStr } from '../utils/date';
import { uuid } from '../utils/id';
import { DEFAULT_ROUTE_PREFS, normalizeRoutePrefs } from '../utils/routePrefs';

export const defaultProfile: UserProfile = {
  name: '',
  disabilities: [],
  needs: [],
  textScale: 1,
  highContrast: false,
  speakReplies: false,
  onboarded: false,
  routePrefs: DEFAULT_ROUTE_PREFS,
};

const alarmOrder = (a: Alarm, b: Alarm) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute);

export interface SyncState {
  /** false in demo mode: data stays on this phone */
  cloud: boolean;
  /** changes waiting to be sent online */
  pending: boolean;
  error: string | null;
}

interface Ctx {
  loading: boolean;
  profile: UserProfile;
  tasks: Task[];
  alarms: Alarm[];
  sync: SyncState;
  syncNow: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  addTask: (title: string, time: string, date: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  /** resolves true if the phone notification was scheduled */
  addAlarm: (label: string, hour: number, minute: number) => Promise<boolean>;
  toggleAlarm: (id: string) => Promise<boolean>;
  removeAlarm: (id: string) => Promise<void>;
  resetAll: () => Promise<void>;
}

const ProfileContext = createContext<Ctx | null>(null);

async function readLocal(userId: string): Promise<LocalState> {
  let profile: UserProfile | null = null;
  let tasks: Task[] = [];
  let alarms: Alarm[] = [];
  try {
    const [rp, rt, ra] = await Promise.all([
      AsyncStorage.getItem(storageKey('profile', userId)),
      AsyncStorage.getItem(storageKey('tasks', userId)),
      AsyncStorage.getItem(storageKey('alarms', userId)),
    ]);
    if (rp) {
      const parsed = JSON.parse(rp);
      profile = { ...defaultProfile, ...parsed, routePrefs: normalizeRoutePrefs(parsed.routePrefs) };
    }
    if (rt) tasks = (JSON.parse(rt) as Task[]).map((x) => ({ ...x, date: x.date ?? todayStr() }));
    if (ra) alarms = JSON.parse(ra) as Alarm[];
  } catch {
    // corrupted storage: start fresh
  }
  return { profile, tasks, alarms };
}

/** Phone notifications belong to the phone, so clear and re-create them from the alarm list. */
async function rescheduleAll(alarms: Alarm[]): Promise<Alarm[]> {
  await cancelAllAlarms();
  return Promise.all(
    alarms.map(async (al) =>
      al.enabled ? { ...al, notificationId: await scheduleAlarm(al) } : { ...al, notificationId: undefined }
    )
  );
}

export function ProfileProvider({
  userId,
  defaultName,
  children,
}: {
  userId: string | null;
  defaultName: string;
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [sync, setSync] = useState<SyncState>({ cloud: cloudEnabled, pending: false, error: null });

  // Always-current copies, so quick successive changes never use stale data
  const stateRef = useRef<{ profile: UserProfile; tasks: Task[]; alarms: Alarm[] }>({
    profile: defaultProfile,
    tasks: [],
    alarms: [],
  });
  const nameRef = useRef(defaultName);
  nameRef.current = defaultName;
  const readyRef = useRef(false);
  const dirtyRef = useRef(false);
  const syncedRef = useRef(false);
  const retryingRef = useRef(false);
  const retryRef = useRef<(() => Promise<void>) | undefined>(undefined);

  const commit = useCallback((patch: Partial<{ profile: UserProfile; tasks: Task[]; alarms: Alarm[] }>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    if (patch.profile) setProfile(patch.profile);
    if (patch.tasks) setTasks(patch.tasks);
    if (patch.alarms) setAlarms(patch.alarms);
  }, []);

  // Load when the logged-in user changes: phone copy first, then bring it in line with Supabase
  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    setLoading(true);

    if (!userId) {
      cancelAllAlarms();
      commit({ profile: defaultProfile, tasks: [], alarms: [] });
      setSync({ cloud: cloudEnabled, pending: false, error: null });
      setLoading(false);
      return;
    }

    (async () => {
      const local = await readLocal(userId);
      const r = await reconcile(userId, local, { ...defaultProfile, name: nameRef.current });
      const scheduled = await rescheduleAll(r.state.alarms);
      if (cancelled) return;
      dirtyRef.current = r.dirty;
      syncedRef.current = r.synced;
      commit({ profile: r.state.profile, tasks: r.state.tasks, alarms: scheduled });
      setSync({ cloud: cloudEnabled, pending: r.dirty, error: r.error });
      readyRef.current = true;
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Keep the phone copy (cache) up to date.
  // userId is deliberately not a dependency: a user switch must not write old data under the new key.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (!loading && userId)
      AsyncStorage.setItem(storageKey('profile', userId), JSON.stringify(profile)).catch(() => {});
  }, [profile, loading]);
  useEffect(() => {
    if (!loading && userId) AsyncStorage.setItem(storageKey('tasks', userId), JSON.stringify(tasks)).catch(() => {});
  }, [tasks, loading]);
  useEffect(() => {
    if (!loading && userId) AsyncStorage.setItem(storageKey('alarms', userId), JSON.stringify(alarms)).catch(() => {});
  }, [alarms, loading]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // ---------- saving online ----------
  const markDirty = useCallback(async (uid: string) => {
    dirtyRef.current = true;
    setSync({ cloud: true, pending: true, error: OFFLINE_MESSAGE });
    try {
      await AsyncStorage.setItem(storageKey('dirty', uid), '1');
    } catch {
      // ignore
    }
  }, []);

  /** Save one change online. If it fails, remember that this phone has changes to send later. */
  const runSync = useCallback(
    (op: (uid: string) => Promise<void>) => {
      if (!cloudEnabled || !userId) return;
      op(userId).then(
        () => {
          if (dirtyRef.current) setTimeout(() => retryRef.current?.(), 500); // network is back: send the backlog
        },
        () => {
          markDirty(userId);
        }
      );
    },
    [userId, markDirty]
  );

  const retry = useCallback(async () => {
    if (!cloudEnabled || !userId || !readyRef.current || retryingRef.current) return;
    if (!dirtyRef.current && syncedRef.current) return;
    retryingRef.current = true;
    try {
      const r = await reconcile(userId, stateRef.current, { ...defaultProfile, name: nameRef.current });
      if (r.error) {
        setSync({ cloud: true, pending: true, error: r.error });
        return;
      }
      dirtyRef.current = false;
      syncedRef.current = true;
      const scheduled = await rescheduleAll(r.state.alarms);
      commit({ profile: r.state.profile, tasks: r.state.tasks, alarms: scheduled });
      setSync({ cloud: true, pending: false, error: null });
    } finally {
      retryingRef.current = false;
    }
  }, [userId, commit]);
  retryRef.current = retry;

  // Try again whenever the app comes back to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') retryRef.current?.();
    });
    return () => sub.remove();
  }, []);

  // ---------- profile ----------
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const next = { ...stateRef.current.profile, ...patch };
      commit({ profile: next });
      runSync((uid) => upsertProfile(uid, next));
    },
    [commit, runSync]
  );

  // ---------- tasks ----------
  const addTask = useCallback(
    (title: string, time: string, date: string) => {
      const task: Task = { id: uuid(), title, time, date, done: false };
      commit({ tasks: [...stateRef.current.tasks, task] });
      runSync((uid) => upsertTask(uid, task));
    },
    [commit, runSync]
  );

  const toggleTask = useCallback(
    (id: string) => {
      const cur = stateRef.current.tasks.find((t) => t.id === id);
      if (!cur) return;
      const updated = { ...cur, done: !cur.done };
      commit({ tasks: stateRef.current.tasks.map((t) => (t.id === id ? updated : t)) });
      runSync((uid) => upsertTask(uid, updated));
    },
    [commit, runSync]
  );

  const removeTask = useCallback(
    (id: string) => {
      commit({ tasks: stateRef.current.tasks.filter((t) => t.id !== id) });
      runSync(() => deleteRow('tasks', id));
    },
    [commit, runSync]
  );

  // ---------- alarms ----------
  const addAlarm = useCallback(
    async (label: string, hour: number, minute: number) => {
      const a: Alarm = { id: uuid(), label, hour, minute, enabled: true };
      a.notificationId = await scheduleAlarm(a);
      commit({ alarms: [...stateRef.current.alarms, a].sort(alarmOrder) });
      runSync((uid) => upsertAlarm(uid, a));
      return a.notificationId !== undefined;
    },
    [commit, runSync]
  );

  const toggleAlarm = useCallback(
    async (id: string) => {
      const cur = stateRef.current.alarms.find((x) => x.id === id);
      if (!cur) return true;
      let next: Alarm;
      if (cur.enabled) {
        await cancelAlarm(cur.notificationId);
        next = { ...cur, enabled: false, notificationId: undefined };
      } else {
        next = { ...cur, enabled: true, notificationId: await scheduleAlarm(cur) };
      }
      commit({ alarms: stateRef.current.alarms.map((x) => (x.id === id ? next : x)) });
      runSync((uid) => upsertAlarm(uid, next));
      return next.enabled ? next.notificationId !== undefined : true;
    },
    [commit, runSync]
  );

  const removeAlarm = useCallback(
    async (id: string) => {
      await cancelAlarm(stateRef.current.alarms.find((x) => x.id === id)?.notificationId);
      commit({ alarms: stateRef.current.alarms.filter((x) => x.id !== id) });
      runSync(() => deleteRow('alarms', id));
    },
    [commit, runSync]
  );

  const resetAll = useCallback(async () => {
    await cancelAllAlarms();
    const fresh: UserProfile = { ...defaultProfile, name: nameRef.current };
    commit({ profile: fresh, tasks: [], alarms: [] });
    runSync((uid) => pushAll(uid, { profile: fresh, tasks: [], alarms: [] }, true));
  }, [commit, runSync]);

  const value = useMemo(
    () => ({
      loading,
      profile,
      tasks,
      alarms,
      sync,
      syncNow: retry,
      updateProfile,
      addTask,
      toggleTask,
      removeTask,
      addAlarm,
      toggleAlarm,
      removeAlarm,
      resetAll,
    }),
    [loading, profile, tasks, alarms, sync, retry, updateProfile, addTask, toggleTask, removeTask, addAlarm, toggleAlarm, removeAlarm, resetAll]
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): Ctx {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}

export function useTheme(): { colors: Colors; scale: number; highContrast: boolean } {
  const { profile } = useProfile();
  return {
    colors: profile.highContrast ? palette.contrast : palette.light,
    scale: profile.textScale,
    highContrast: profile.highContrast,
  };
}
