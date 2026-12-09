import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { ApiService, cultureApiBase } from './ApiService';
import { ApiError } from './request.mjs';

type Session = { email: string; token: string; fullName?: string | null; expiresAt?: number };
type Auth = {
  session: Session | null;
  setSession: (session: Session | null) => void;
  signOut: () => void;
  restoring: boolean;
  restoreError: string;
  retryRestore: () => void;
};

const key = 'nusajejak.session.v1';
const SessionContext = createContext<Auth | null>(null);

const readSaved = () => Platform.OS === 'web'
  ? globalThis.sessionStorage.getItem(key)
  : SecureStore.getItemAsync(key);

async function writeSaved(value: string | null) {
  if (Platform.OS === 'web') {
    if (value) globalThis.sessionStorage.setItem(key, value);
    else globalThis.sessionStorage.removeItem(key);
  } else if (value) {
    await SecureStore.setItemAsync(key, value);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, updateSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const restore = useRef<AbortController>(null);
  const writes = useRef(Promise.resolve());

  const persist = useCallback((value: string | null) => {
    writes.current = writes.current.then(() => writeSaved(value)).catch(() => {});
  }, []);

  function setSession(next: Session | null) {
    restore.current?.abort();
    setRestoring(false);
    setRestoreError('');
    updateSession(next);
    persist(next?.expiresAt ? JSON.stringify({
      base: cultureApiBase(), token: next.token, expiresAt: next.expiresAt,
    }) : null);
  }

  useEffect(() => {
    const controller = new AbortController();
    restore.current = controller;

    async function restoreSession() {
      try {
        const raw = await readSaved();
        if (!raw || controller.signal.aborted) return;
        let saved;
        try { saved = JSON.parse(raw); }
        catch { persist(null); return; }
        if (saved?.base !== cultureApiBase() || !/^[a-f0-9]{64}$/.test(saved?.token ?? '')
          || !Number.isFinite(saved?.expiresAt) || saved.expiresAt <= Date.now()) {
          persist(null);
          return;
        }
        const profile = await ApiService.session(saved.token, controller.signal);
        if (!controller.signal.aborted) updateSession({ ...profile, token: saved.token });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && [401, 404].includes(error.status)) {
          persist(null);
        } else {
          setRestoreError('Sesi belum dapat dipulihkan. Coba lagi atau masuk kembali.');
        }
      } finally {
        if (!controller.signal.aborted) setRestoring(false);
      }
    }

    void restoreSession();
    return () => controller.abort();
  }, [attempt, persist]);

  useEffect(() => {
    if (!session?.expiresAt) return;
    const timer = setTimeout(() => {
      updateSession(null);
      persist(null);
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session, persist]);

  function signOut() {
    setSession(null);
    if (session?.expiresAt) void ApiService.logout(session.token).catch(() => {});
  }

  function retryRestore() {
    setRestoring(true);
    setRestoreError('');
    setAttempt(value => value + 1);
  }

  return <SessionContext.Provider value={{ session, setSession, signOut, restoring, restoreError, retryRestore }}>
    {children}
  </SessionContext.Provider>;
}

export function useSession() {
  const auth = useContext(SessionContext);
  if (!auth) throw new Error('SessionProvider diperlukan.');
  return auth;
}
