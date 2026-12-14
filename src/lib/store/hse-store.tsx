'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { toast } from 'sonner';
import {
  createEmptyDatabase,
  createSeedDatabase,
} from '@/lib/hse/constants';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  loadFromSupabase,
  saveToSupabase,
  type SchemaMode,
} from '@/lib/supabase/sync';
import type { HseDatabase, SyncState, UserProfile } from '@/types/hse';

const LOCAL_SESSION_KEY = 'k3tools_local_session';
const THEME_KEY = 'k3_theme';
const PALETTE_KEY = 'k3_palette';
const DENSITY_KEY = 'k3_density';
const OUTDOOR_KEY = 'k3_outdoor';
export type ColorPalette = 'petrol' | 'garnet' | 'bordeaux' | 'studio';
const dataStorageKey = (email: string) => `k3tools_data_${email.toLowerCase()}`;
const legacyDataKey = (email: string) => `hse_data_${email.toLowerCase()}`;

interface HseContextValue {
  user: UserProfile | null;
  authReady: boolean;
  db: HseDatabase;
  syncState: SyncState;
  schemaMode: SchemaMode;
  lastSavedAt: string | null;
  theme: 'dark' | 'light';
  palette: ColorPalette;
  density: 'comfortable' | 'compact';
  outdoor: boolean;
  supabaseEnabled: boolean;
  toggleTheme: () => void;
  setPalette: (next: ColorPalette) => void;
  togglePalette: () => void;
  toggleDensity: () => void;
  toggleOutdoor: () => void;
  updateDb: (updater: (prev: HseDatabase) => HseDatabase) => void;
  signInWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message?: string }>;
  signUpWithSupabase: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsEmailConfirm?: boolean; message?: string }>;
  enterLocalDemo: (name?: string) => void;
  signOut: () => Promise<void>;
  forceCloudSync: () => Promise<void>;
  addCustomOption: (key: string, value: string) => void;
  removeCustomOption: (key: string, value: string) => void;
  resetToSeed: () => void;
  wipeAllData: () => void;
  importDatabase: (incoming: Partial<HseDatabase>) => void;
}

const HseContext = createContext<HseContextValue | null>(null);

function readLocalDb(email: string): HseDatabase | null {
  try {
    const raw =
      localStorage.getItem(dataStorageKey(email)) ||
      localStorage.getItem(legacyDataKey(email));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HseDatabase>;
    const seed = createSeedDatabase();
    return {
      ...createEmptyDatabase(),
      ...parsed,
      tbm: Array.isArray(parsed.tbm) ? parsed.tbm : seed.tbm,
      emergencyContacts: Array.isArray(parsed.emergencyContacts)
        ? parsed.emergencyContacts
        : seed.emergencyContacts,
    };
  } catch {
    return null;
  }
}

function writeLocalDb(email: string, db: HseDatabase): void {
  try {
    localStorage.setItem(dataStorageKey(email), JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

const PREFS_EVENT = 'k3_prefs_change';
const subscribePrefs = (onChange: () => void) => {
  window.addEventListener(PREFS_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PREFS_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};
const getThemeSnapshot = (): 'dark' | 'light' => {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};
const getPaletteSnapshot = (): ColorPalette => {
  try {
    const stored = localStorage.getItem(PALETTE_KEY);
    return stored === 'garnet' || stored === 'bordeaux' || stored === 'studio' ? stored : 'petrol';
  } catch {
    return 'petrol';
  }
};
const getDensitySnapshot = (): 'comfortable' | 'compact' => {
  try {
    return localStorage.getItem(DENSITY_KEY) === 'compact'
      ? 'compact'
      : 'comfortable';
  } catch {
    return 'comfortable';
  }
};
const getOutdoorSnapshot = (): boolean => {
  try {
    return localStorage.getItem(OUTDOOR_KEY) === '1';
  } catch {
    return false;
  }
};

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object')
    return JSON.stringify(value) ?? '';
  if (Array.isArray(value))
    return `[${value.map(canonicalStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`);
  return `{${entries.join(',')}}`;
}

export function HseProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [db, setDb] = useState<HseDatabase>(() => createSeedDatabase());
  const [syncState, setSyncState] = useState<SyncState>('lokal');
  const [schemaMode, setSchemaMode] = useState<SchemaMode>('local');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const theme = useSyncExternalStore<'dark' | 'light'>(
    subscribePrefs,
    getThemeSnapshot,
    () => 'light'
  );
  const palette = useSyncExternalStore<ColorPalette>(
    subscribePrefs,
    getPaletteSnapshot,
    () => 'petrol'
  );
  const density = useSyncExternalStore<'comfortable' | 'compact'>(
    subscribePrefs,
    getDensitySnapshot,
    () => 'comfortable'
  );
  const outdoor = useSyncExternalStore<boolean>(
    subscribePrefs,
    getOutdoorSnapshot,
    () => false
  );

  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dbRef = useRef<HseDatabase>(db);
  const userRef = useRef<UserProfile | null>(user);
  const schemaModeRef = useRef<SchemaMode>(schemaMode);
  const dirtyRef = useRef(false);
  const lastPushAtRef = useRef(0);

  useEffect(() => {
    dbRef.current = db;
    userRef.current = user;
    schemaModeRef.current = schemaMode;
  }, [db, user, schemaMode]);

  const applyDocumentTheme = useCallback(
    (mode: 'dark' | 'light', isOutdoor?: boolean, pal?: ColorPalette) => {
      const activePal = pal ?? getPaletteSnapshot();
      document.documentElement.classList.toggle('light', mode === 'light');
      document.documentElement.classList.toggle('dark', mode === 'dark');
      document.documentElement.setAttribute('data-palette', activePal);
      if (typeof isOutdoor === 'boolean') {
        document.documentElement.classList.toggle('k3-outdoor', isOutdoor);
      }
      document.documentElement.style.colorScheme = mode;
      const color =
        activePal === 'garnet'
          ? mode === 'light'
            ? '#330511'
            : '#160308'
          : activePal === 'bordeaux'
            ? mode === 'light'
              ? '#171a21'
              : '#060709'
            : activePal === 'studio'
              ? mode === 'light'
                ? '#d9dadc'
                : '#17181c'
            : mode === 'light'
              ? '#15434c'
              : '#071316';
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[data-k3-theme-color]'
      );
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.setAttribute('data-k3-theme-color', '1');
        document.head.appendChild(meta);
      }
      meta.content = color;
    },
    []
  );

  useEffect(() => {
    applyDocumentTheme(theme, outdoor, palette);
  }, [theme, outdoor, palette, applyDocumentTheme]);

  const toggleTheme = useCallback(() => {
    const next = getThemeSnapshot() === 'dark' ? 'light' : 'dark';
    const style = document.createElement('style');
    style.textContent = '*,*::before,*::after{transition:none !important}';
    document.head.appendChild(style);

    applyDocumentTheme(next, getOutdoorSnapshot(), getPaletteSnapshot());
    void document.body.offsetHeight;

    requestAnimationFrame(() => {
      style.remove();
    });

    try {
      localStorage.setItem(THEME_KEY, next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore
    }
  }, [applyDocumentTheme]);

  const setPalette = useCallback(
    (next: ColorPalette) => {
      applyDocumentTheme(getThemeSnapshot(), getOutdoorSnapshot(), next);
      try {
        localStorage.setItem(PALETTE_KEY, next);
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // Ignore
      }
      toast.success(
        next === 'garnet'
          ? 'Mode Palet Garnet (#B8283F → #330511) aktif'
          : next === 'bordeaux'
            ? 'Mode Palet Carbon Graphite (#858A92 → #060709) aktif'
            : next === 'studio'
              ? 'Mode Studio aktif — rel ikon + sidebar abu lembut'
            : 'Mode Palet Coastal Petrol (#126E7D → #15434C) aktif'
      );
    },
    [applyDocumentTheme]
  );

  const togglePalette = useCallback(() => {
    const current = getPaletteSnapshot();
    const next: ColorPalette =
      current === 'petrol' ? 'garnet' : current === 'garnet' ? 'bordeaux' : current === 'bordeaux' ? 'studio' : 'petrol';
    setPalette(next);
  }, [setPalette]);

  const toggleDensity = useCallback(() => {
    const next =
      getDensitySnapshot() === 'comfortable' ? 'compact' : 'comfortable';
    try {
      localStorage.setItem(DENSITY_KEY, next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore
    }
    toast.success(
      next === 'compact'
        ? 'Mode padat aktif — kepadatan tabel ditingkatkan'
        : 'Mode nyaman aktif'
    );
  }, []);

  const toggleOutdoor = useCallback(() => {
    const next = !getOutdoorSnapshot();
    document.documentElement.classList.toggle('k3-outdoor', next);
    try {
      localStorage.setItem(OUTDOOR_KEY, next ? '1' : '0');
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore
    }
    toast.success(
      next
        ? 'Mode Lapangan Kontras Tinggi aktif — lebih jelas di bawah sinar matahari'
        : 'Mode kontras standar aktif'
    );
  }, []);

  const pushNow = useCallback(async (targetUser: UserProfile, targetDb: HseDatabase) => {
    const sb = getSupabaseBrowserClient();
    if (!sb || !targetUser.cloud) {
      setSyncState('lokal');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return;
    }
    try {
      const nextMode = await saveToSupabase(
        sb,
        targetUser.id,
        targetDb,
        schemaModeRef.current === 'local' ? 'normalized' : schemaModeRef.current
      );
      setSchemaMode(nextMode);
      setSyncState('sinkron');
      setLastSavedAt(new Date().toISOString());
      dirtyRef.current = false;
      lastPushAtRef.current = Date.now();
    } catch {
      setSyncState('gagal');
    }
  }, []);

  const scheduleCloudPush = useCallback(
    (targetUser: UserProfile, targetDb: HseDatabase) => {
      if (!targetUser.cloud) {
        setSyncState('lokal');
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncState('offline');
        return;
      }
      setSyncState('antre');
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      pushTimerRef.current = setTimeout(() => {
        void pushNow(targetUser, targetDb);
      }, 900);
    },
    [pushNow]
  );

  const hydrateCloudUser = useCallback(
    async (profile: UserProfile) => {
      setUser(profile);
      const localCached = readLocalDb(profile.email);
      const initial = localCached ?? createSeedDatabase();
      setDb(initial);
      writeLocalDb(profile.email, initial);

      const sb = getSupabaseBrowserClient();
      if (!sb) {
        setSyncState('lokal');
        setSchemaMode('local');
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncState('offline');
        return;
      }

      try {
        setSyncState('antre');
        const { db: remoteDb, mode } = await loadFromSupabase(sb, profile.id);
        setSchemaMode(mode);
        if (remoteDb) {
          setDb(remoteDb);
          writeLocalDb(profile.email, remoteDb);
          setSyncState('sinkron');
          setLastSavedAt(new Date().toISOString());
        } else {
          // First login for cloud user: seed & push initial sample data
          const nextMode = await saveToSupabase(sb, profile.id, initial, mode);
          setSchemaMode(nextMode);
          setSyncState('sinkron');
          setLastSavedAt(new Date().toISOString());
        }
      } catch {
        setSyncState('gagal');
      }
    },
    []
  );

  // Boot session check + network reconnect listener
  useEffect(() => {
    let active = true;

    async function boot() {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        try {
          const {
            data: { session },
          } = await sb.auth.getSession();
          if (active && session?.user) {
            const u = session.user;
            const profile: UserProfile = {
              id: u.id,
              email: u.email || 'user@k3tools.local',
              name:
                (u.user_metadata?.full_name as string) ||
                (u.email ? u.email.split('@')[0] : 'HSE Officer'),
              cloud: true,
            };
            await hydrateCloudUser(profile);
            if (active) setAuthReady(true);
            return;
          }
        } catch {
          // Fall through to local check
        }
      }

      try {
        const localRaw = localStorage.getItem(LOCAL_SESSION_KEY);
        if (active && localRaw) {
          const localProfile = JSON.parse(localRaw) as UserProfile;
          const cachedDb = readLocalDb(localProfile.email) ?? createSeedDatabase();
          setUser(localProfile);
          setDb(cachedDb);
          setSyncState('lokal');
          setSchemaMode('local');
        }
      } catch {
        // Ignore
      }

      if (active) setAuthReady(true);
    }

    void boot();

    const handleOnline = () => {
      if (userRef.current?.cloud) {
        toast.info('Koneksi internet kembali — menyinkronkan data ke Supabase...');
        void pushNow(userRef.current, dbRef.current);
      }
    };
    const handleOffline = () => {
      if (userRef.current?.cloud) {
        setSyncState('offline');
        toast.warning('Mode offline aktif — perubahan disimpan aman di perangkat');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [hydrateCloudUser, pushNow]);

  const updateDb = useCallback(
    (updater: (prev: HseDatabase) => HseDatabase) => {
      dirtyRef.current = true;
      setDb((prev) => {
        const next = updater(prev);
        const now = new Date().toISOString();
        setLastSavedAt(now);
        if (userRef.current) {
          writeLocalDb(userRef.current.email, next);
          scheduleCloudPush(userRef.current, next);
        }
        return next;
      });
    },
    [scheduleCloudPush]
  );

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        return {
          ok: false,
          message:
            'Supabase belum dikonfigurasi. Gunakan Mode Lokal / Demo atau isi variabel env Supabase.',
        };
      }
      const { data, error } = await sb.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data.user) {
        return {
          ok: false,
          message:
            error?.message ||
            'Email atau kata sandi salah, atau akun belum terverifikasi.',
        };
      }
      localStorage.removeItem(LOCAL_SESSION_KEY);
      const u = data.user;
      await hydrateCloudUser({
        id: u.id,
        email: u.email || email,
        name:
          (u.user_metadata?.full_name as string) ||
          (u.email ? u.email.split('@')[0] : 'HSE Officer'),
        cloud: true,
      });
      return { ok: true };
    },
    [hydrateCloudUser]
  );

  const signUpWithSupabase = useCallback(
    async (name: string, email: string, password: string) => {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        return {
          ok: false,
          message: 'Supabase belum dikonfigurasi.',
        };
      }
      const { data, error } = await sb.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      if (data.session && data.user) {
        localStorage.removeItem(LOCAL_SESSION_KEY);
        await hydrateCloudUser({
          id: data.user.id,
          email: data.user.email || email,
          name: name.trim(),
          cloud: true,
        });
        return { ok: true };
      }
      return {
        ok: true,
        needsEmailConfirm: true,
        message: 'Akun dibuat. Cek inbox email Anda untuk konfirmasi lalu masuk.',
      };
    },
    [hydrateCloudUser]
  );

  const enterLocalDemo = useCallback((customName?: string) => {
    const profile: UserProfile = {
      id: 'local-demo',
      name: customName?.trim() || 'Ahmad Rizki Syah Putra',
      email: 'offline@k3tools.local',
      cloud: false,
    };
    const existing = readLocalDb(profile.email) ?? createSeedDatabase();
    writeLocalDb(profile.email, existing);
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
    setUser(profile);
    setDb(existing);
    setSyncState('lokal');
    setSchemaMode('local');
    setLastSavedAt(new Date().toISOString());
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabaseBrowserClient();
    if (sb && userRef.current?.cloud) {
      try {
        await sb.auth.signOut();
      } catch {
        // Ignore
      }
    }
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {
      // Ignore
    }
    setUser(null);
    setSyncState('lokal');
  }, []);

  const forceCloudSync = useCallback(async () => {
    if (!userRef.current?.cloud) {
      toast.info('Saat ini aktif di Mode Lokal. Masuk akun Supabase untuk sinkron cloud.');
      return;
    }
    setSyncState('antre');
    await pushNow(userRef.current, dbRef.current);
    toast.success('Sinkronisasi Supabase selesai');
  }, [pushNow]);

  const pullRemote = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser?.cloud || dirtyRef.current) return;
    if (Date.now() - lastPushAtRef.current < 5000) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const sb = getSupabaseBrowserClient();
    if (!sb) return;
    try {
      const { db: remoteDb, mode } = await loadFromSupabase(sb, currentUser.id);
      setSchemaMode(mode);
      if (
        remoteDb &&
        canonicalStringify(remoteDb) !== canonicalStringify(dbRef.current)
      ) {
        setDb(remoteDb);
        writeLocalDb(currentUser.email, remoteDb);
        setSyncState('sinkron');
        setLastSavedAt(new Date().toISOString());
        toast.success('Auto sinkron: data diperbarui dari cloud');
      }
    } catch {
      // Tarik data yang gagal tidak boleh mengganggu pekerjaan pengguna.
    }
  }, []);

  // Auto sinkron: tarik perubahan dari perangkat lain setiap 20 detik,
  // setiap kali tab kembali aktif/fokus, dan saat koneksi pulih.
  useEffect(() => {
    if (!user?.cloud) return;
    const onWake = () => {
      if (document.visibilityState === 'visible') void pullRemote();
    };
    const interval = setInterval(onWake, 20000);
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    window.addEventListener('online', onWake);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('online', onWake);
    };
  }, [user?.cloud, pullRemote]);

  const addCustomOption = useCallback(
    (key: string, value: string) => {
      const v = value.trim();
      if (!v) return;
      updateDb((prev) => {
        const cur = prev.customOptions?.[key] ?? [];
        if (cur.includes(v)) return prev;
        return {
          ...prev,
          customOptions: {
            ...(prev.customOptions ?? {}),
            [key]: [...cur, v],
          },
        };
      });
    },
    [updateDb]
  );

  const removeCustomOption = useCallback(
    (key: string, value: string) => {
      updateDb((prev) => {
        const cur = prev.customOptions?.[key] ?? [];
        return {
          ...prev,
          customOptions: {
            ...(prev.customOptions ?? {}),
            [key]: cur.filter((x) => x !== value),
          },
        };
      });
    },
    [updateDb]
  );

  const resetToSeed = useCallback(() => {
    const seeded = createSeedDatabase();
    updateDb(() => seeded);
    toast.success('Data contoh HSE berhasil dimuat ulang');
  }, [updateDb]);

  const wipeAllData = useCallback(() => {
    const empty = createEmptyDatabase();
    updateDb(() => empty);
    toast.success('Seluruh data operasional berhasil dikosongkan');
  }, [updateDb]);

  const importDatabase = useCallback(
    (incoming: Partial<HseDatabase>) => {
      const merged: HseDatabase = {
        ...createEmptyDatabase(),
        ...incoming,
      };
      updateDb(() => merged);
      toast.success('Data berhasil dipulihkan dari file JSON');
    },
    [updateDb]
  );

  const value = useMemo<HseContextValue>(
    () => ({
      user,
      authReady,
      db,
      syncState,
      schemaMode,
      lastSavedAt,
      theme,
      palette,
      density,
      outdoor,
      supabaseEnabled,
      toggleTheme,
      setPalette,
      togglePalette,
      toggleDensity,
      toggleOutdoor,
      updateDb,
      signInWithSupabase,
      signUpWithSupabase,
      enterLocalDemo,
      signOut,
      forceCloudSync,
      addCustomOption,
      removeCustomOption,
      resetToSeed,
      wipeAllData,
      importDatabase,
    }),
    [
      user,
      authReady,
      db,
      syncState,
      schemaMode,
      lastSavedAt,
      theme,
      palette,
      density,
      outdoor,
      supabaseEnabled,
      toggleTheme,
      setPalette,
      togglePalette,
      toggleDensity,
      toggleOutdoor,
      updateDb,
      signInWithSupabase,
      signUpWithSupabase,
      enterLocalDemo,
      signOut,
      forceCloudSync,
      addCustomOption,
      removeCustomOption,
      resetToSeed,
      wipeAllData,
      importDatabase,
    ]
  );

  return <HseContext.Provider value={value}>{children}</HseContext.Provider>;
}

export function useHse(): HseContextValue {
  const ctx = useContext(HseContext);
  if (!ctx) {
    throw new Error('useHse must be used inside HseProvider');
  }
  return ctx;
}
