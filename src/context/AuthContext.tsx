import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { supabase, supabaseEnabled } from '../services/supabase';
import { AuthUser } from '../types';

const DEMO_KEY = 'oku.demoUser.v1';

export interface AuthResult {
  error?: string;
  info?: string;
}

interface Ctx {
  loading: boolean;
  user: AuthUser | null;
  /** true when Supabase keys are not set: login is a stand-in and checks nothing */
  demo: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, name: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
}

const AuthContext = createContext<Ctx | null>(null);

function fromSupabase(u: User | null | undefined): AuthUser | null {
  if (!u) return null;
  const meta = u.user_metadata?.display_name as string | undefined;
  return {
    id: u.id,
    email: u.email ?? '',
    displayName: meta || u.email?.split('@')[0] || 'User',
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!supabase) {
      // Demo mode: restore the last demo user
      AsyncStorage.getItem(DEMO_KEY)
        .then((raw) => raw && setUser(JSON.parse(raw) as AuthUser))
        .catch(() => {})
        .finally(() => setLoading(false));
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(fromSupabase(data.session?.user));
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(fromSupabase(session?.user));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) {
      // Demo: no password is checked or saved
      const u: AuthUser = { id: `demo-${email}`, email, displayName: email.split('@')[0] };
      await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(u));
      setUser(u);
      return {};
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  }, []);

  const signUp = useCallback(async (email: string, password: string, name: string): Promise<AuthResult> => {
    if (!supabase) {
      const u: AuthUser = { id: `demo-${email}`, email, displayName: name };
      await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(u));
      setUser(u);
      return {};
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });
    if (error) return { error: error.message };
    // If "confirm email" is switched on in Supabase, there is no session until the user clicks the email link
    if (!data.session) return { info: 'Check your email to confirm your account, then log in.' };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    else {
      await AsyncStorage.removeItem(DEMO_KEY);
      setUser(null);
    }
  }, []);

  const updateName = useCallback(
    async (name: string) => {
      if (supabase) {
        await supabase.auth.updateUser({ data: { display_name: name } });
      } else if (user) {
        const u = { ...user, displayName: name };
        await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(u));
        setUser(u);
      }
    },
    [user]
  );

  const value = useMemo(
    () => ({ loading, user, demo: !supabaseEnabled, signIn, signUp, signOut, updateName }),
    [loading, user, signIn, signUp, signOut, updateName]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Ctx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
