import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccountDialog } from '../components/AccountDialog';
import { SaveToast, type Toast } from '../components/SaveToast';

type Kind = 'completed' | 'bookmarked';
type Progress = Record<Kind, string[]>;
/** Changes the account does not have yet, as `kind:questionId` → on or off. */
type Unsent = Record<string, boolean>;

export interface User {
  email: string;
  name: string;
}

interface ProgressContextValue {
  completedIds: string[];
  bookmarkedIds: string[];
  toggleCompleted: (id: string) => void;
  toggleBookmarked: (id: string) => void;
  user: User | null;
  /** False until the site has a Google client ID. */
  canSignIn: boolean;
  openAccount: () => void;
}

const KEYS = {
  completed: 'interview_prep_completed_v3',
  bookmarked: 'interview_prep_bookmarks_v3',
  unsent: 'interview_prep_unsent_v1',
  user: 'interview_prep_user_v1',
};

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

/** Returns whether the browser kept it. Private windows and full storage can refuse. */
function write(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(response.status, data?.error ?? 'Something went wrong. Please try again.');
  return data;
}

function withChange(progress: Progress, kind: Kind, id: string, on: boolean): Progress {
  const others = progress[kind].filter((item) => item !== id);
  return { ...progress, [kind]: on ? [...others, id] : others };
}

const splitKey = (key: string) => {
  const colon = key.indexOf(':');
  return { kind: key.slice(0, colon) as Kind, id: key.slice(colon + 1) };
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress needs a ProgressProvider.');
  return value;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => ({
    completed: read(KEYS.completed, []),
    bookmarked: read(KEYS.bookmarked, []),
  }));
  const [user, setUser] = useState<User | null>(() => read(KEYS.user, null));
  const [clientId, setClientId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  // The refs hold the latest values for code that runs after a request.
  const progressRef = useRef(progress);
  const userRef = useRef(user);
  const unsentRef = useRef<Unsent>(read(KEYS.unsent, {}));
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  const updateProgress = useCallback((next: Progress) => {
    progressRef.current = next;
    setProgress(next);
    const keptCompleted = write(KEYS.completed, next.completed);
    return write(KEYS.bookmarked, next.bookmarked) && keptCompleted;
  }, []);

  const updateUser = useCallback((next: User | null) => {
    userRef.current = next;
    setUser(next);
    write(KEYS.user, next);
  }, []);

  const updateUnsent = useCallback((next: Unsent) => {
    unsentRef.current = next;
    write(KEYS.unsent, Object.keys(next).length ? next : null);
  }, []);

  /** Sends what is unsent and takes over what the account has. One request at a time, so changes arrive in order. */
  const sync = useCallback(() => {
    const run = queueRef.current.then(async () => {
      const sent = unsentRef.current;
      const changes = Object.entries(sent).map(([key, on]) => ({ ...splitKey(key), on }));
      let next: Progress;
      try {
        next = await call<Progress>('POST', '/api/progress', { changes });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) updateUser(null);
        throw error;
      }
      const remaining = Object.fromEntries(Object.entries(unsentRef.current).filter(([key, on]) => sent[key] !== on));
      updateUnsent(remaining);
      for (const [key, on] of Object.entries(remaining)) {
        const { kind, id } = splitKey(key);
        next = withChange(next, kind, id, on);
      }
      updateProgress(next);
    });
    queueRef.current = run.catch(() => undefined);
    return run;
  }, [updateProgress, updateUnsent, updateUser]);

  useEffect(() => {
    call<{ clientId: string | null; user: User | null }>('GET', '/api/session')
      .then((session) => {
        setClientId(session.clientId);
        updateUser(session.user);
        return session.user ? sync() : undefined;
      })
      .catch(() => undefined); // Offline: progress still works in this browser.

    const retry = () => {
      if (userRef.current) sync().catch(() => undefined);
    };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [sync, updateUser]);

  const toggle = useCallback(
    async (kind: Kind, id: string) => {
      const on = !progressRef.current[kind].includes(id);
      const isKept = updateProgress(withChange(progressRef.current, kind, id, on));
      const local: Toast = isKept ? { place: 'local' } : { place: 'none' };

      if (!userRef.current) {
        setToast(local);
        return;
      }
      updateUnsent({ ...unsentRef.current, [`${kind}:${id}`]: on });
      try {
        await sync();
        setToast({ place: 'google' });
      } catch {
        setToast(isKept ? { place: 'local', reason: userRef.current ? 'unreachable' : 'signed-out' } : local);
      }
    },
    [sync, updateProgress, updateUnsent],
  );

  const signIn = useCallback(
    async (credential: string) => {
      const { user: signedIn } = await call<{ user: User }>('POST', '/api/session', { credential });
      updateUser(signedIn);
      // Bring along what was saved in this browser before signing in.
      const local: Unsent = {};
      for (const kind of ['completed', 'bookmarked'] as const) {
        for (const id of progressRef.current[kind]) local[`${kind}:${id}`] = true;
      }
      updateUnsent({ ...local, ...unsentRef.current });
      setIsAccountOpen(false);
      try {
        await sync();
        setToast({ place: 'google' });
      } catch {
        setToast({ place: 'local', reason: 'unreachable' });
      }
    },
    [sync, updateUnsent, updateUser],
  );

  const signOut = useCallback(async () => {
    // Everything has to be in the account first, because this browser's copy is cleared.
    if (Object.keys(unsentRef.current).length) await sync();
    await call('DELETE', '/api/session');
    updateUser(null);
    updateUnsent({});
    updateProgress({ completed: [], bookmarked: [] });
    setIsAccountOpen(false);
    setToast({ place: 'signed-out' });
  }, [sync, updateProgress, updateUnsent, updateUser]);

  const openAccount = useCallback(() => {
    setToast(null);
    setIsAccountOpen(true);
  }, []);
  const closeAccount = useCallback(() => setIsAccountOpen(false), []);
  const closeToast = useCallback(() => setToast(null), []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      completedIds: progress.completed,
      bookmarkedIds: progress.bookmarked,
      toggleCompleted: (id) => void toggle('completed', id),
      toggleBookmarked: (id) => void toggle('bookmarked', id),
      user,
      canSignIn: clientId !== null,
      openAccount,
    }),
    [progress, user, clientId, toggle, openAccount],
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
      <SaveToast toast={toast} email={user?.email} onSignIn={clientId && !user ? openAccount : undefined} onClose={closeToast} />
      {isAccountOpen && (
        <AccountDialog user={user} clientId={clientId} onSignIn={signIn} onSignOut={signOut} onClose={closeAccount} />
      )}
    </ProgressContext.Provider>
  );
}
