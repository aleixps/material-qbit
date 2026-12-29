import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { applyMainDataDelta, RealQbitClient, UnauthorizedError, type QbitApi } from '../api/qbitClient';
import { MockQbitClient } from '../api/mockQbit';
import type {
  AccentTheme,
  ActivePage,
  Category,
  Density,
  ServerState,
  SortDirection,
  SortField,
  SpeedPoint,
  StatusFilter,
  Torrent,
  ViewMode,
} from '../types/qbit';
import { extractTrackerHost, matchesStatusFilter, parseTags } from '../utils/format';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'neutral' | 'success' | 'error';
}

const DEFAULT_SERVER_STATE: ServerState = {
  alltime_dl: 0,
  alltime_ul: 0,
  average_time_queue: 0,
  connection_status: 'disconnected',
  dht_nodes: 0,
  dl_info_data: 0,
  dl_info_speed: 0,
  dl_rate_limit: 0,
  free_space_on_disk: 0,
  global_ratio: '0.00',
  queued_io_jobs: 0,
  queueing: false,
  read_cache_hits: '0',
  read_cache_overload: '0',
  refresh_interval: 1500,
  total_buffers_size: 0,
  total_peer_connections: 0,
  total_queued_size: 0,
  total_wasted_session: 0,
  up_info_data: 0,
  up_info_speed: 0,
  up_rate_limit: 0,
  use_alt_speed_limits: false,
  write_cache_overload: '0',
};

const STORAGE_KEY = 'material-qbit-ui-v1';

interface PersistedPrefs {
  theme: 'dark' | 'light';
  accent: AccentTheme;
  viewMode: ViewMode;
  density: Density;
  showGraph: boolean;
  demoMode: boolean;
}

function isStandaloneDemo(): boolean {
  return Boolean((window as unknown as { __MATERIAL_QBIT_STANDALONE_DEMO__?: boolean }).__MATERIAL_QBIT_STANDALONE_DEMO__);
}

function generateSeedSpeedHistory(points = 56): SpeedPoint[] {
  const MiB = 1024 ** 2;
  const now = Date.now();
  const list: SpeedPoint[] = [];
  let dl = 36 * MiB;
  let ul = 15 * MiB;
  for (let i = points; i >= 1; i--) {
    const wave = Math.sin(i * 0.28) * 6.5 * MiB + Math.cos(i * 0.13) * 4 * MiB;
    dl = Math.max(14 * MiB, Math.min(62 * MiB, 42 * MiB + wave + (Math.random() - 0.5) * 4.5 * MiB));
    ul = Math.max(6 * MiB, Math.min(26 * MiB, 15.5 * MiB + Math.cos(i * 0.22) * 3.5 * MiB + (Math.random() - 0.5) * 2 * MiB));
    list.push({ ts: now - i * 1500, dl: Math.round(dl), ul: Math.round(ul) });
  }
  return list;
}

function loadPersisted(): PersistedPrefs {
  const standalone = isStandaloneDemo();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        accent: ['indigo', 'teal', 'emerald', 'violet', 'amber', 'rose'].includes(parsed.accent)
          ? parsed.accent
          : 'indigo',
        viewMode: parsed.viewMode === 'cards' ? 'cards' : 'table',
        density: parsed.density === 'comfortable' ? 'comfortable' : 'compact',
        showGraph: standalone ? true : typeof parsed.showGraph === 'boolean' ? parsed.showGraph : true,
        demoMode: standalone ? true : Boolean(parsed.demoMode),
      };
    }
  } catch {
    // ignore
  }
  return {
    theme: 'dark',
    accent: 'indigo',
    viewMode: 'table',
    density: 'compact',
    showGraph: true,
    demoMode: standalone,
  };
}

interface QbitContextValue {
  api: QbitApi;
  authState: 'checking' | 'authenticated' | 'login';
  isDemoMode: boolean;
  version: { appVersion: string; apiVersion: string } | null;
  loginError: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;

  torrentsMap: Record<string, Torrent>;
  torrents: Torrent[];
  filteredTorrents: Torrent[];
  categories: Record<string, Category>;
  tags: string[];
  trackersList: Array<{ host: string; count: number }>;
  serverState: ServerState;
  speedHistory: SpeedPoint[];
  torrentSpeedHistory: Record<string, SpeedPoint[]>;
  syncError: string | null;
  refreshNow: () => Promise<void>;

  activePage: ActivePage;
  setActivePage: (p: ActivePage) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  accent: AccentTheme;
  setAccent: (a: AccentTheme) => void;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  density: Density;
  setDensity: (d: Density) => void;
  showGraph: boolean;
  setShowGraph: (v: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (v: boolean) => void;

  statusFilter: StatusFilter;
  setStatusFilter: (f: StatusFilter) => void;
  categoryFilter: string | null;
  setCategoryFilter: (c: string | null) => void;
  tagFilter: string | null;
  setTagFilter: (t: string | null) => void;
  trackerFilter: string | null;
  setTrackerFilter: (tr: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  toggleSort: (field: SortField) => void;
  resetFilters: () => void;

  selectedHashes: Set<string>;
  toggleSelectHash: (hash: string, multi?: boolean) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;
  inspectedHash: string | null;
  setInspectedHash: (hash: string | null) => void;

  addDialogOpen: boolean;
  setAddDialogOpen: (open: boolean) => void;
  pendingDropFiles: File[];
  setPendingDropFiles: (files: File[]) => void;
  cmdPaletteOpen: boolean;
  setCmdPaletteOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;

  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const QbitContext = createContext<QbitContextValue | null>(null);

export const QbitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersisted(), []);

  const [theme, setTheme] = useState<'dark' | 'light'>(initial.theme);
  const [accent, setAccent] = useState<AccentTheme>(initial.accent);
  const [viewMode, setViewMode] = useState<ViewMode>(initial.viewMode);
  const [density, setDensity] = useState<Density>(initial.density);
  const [showGraph, setShowGraph] = useState<boolean>(initial.showGraph);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(initial.demoMode);

  const realClientRef = useRef<RealQbitClient>(new RealQbitClient());
  const mockClientRef = useRef<MockQbitClient>(new MockQbitClient());
  const api: QbitApi = isDemoMode ? mockClientRef.current : realClientRef.current;

  const [authState, setAuthState] = useState<'checking' | 'authenticated' | 'login'>(
    initial.demoMode ? 'authenticated' : 'checking'
  );
  const [loginError, setLoginError] = useState<string | null>(null);
  const [version, setVersion] = useState<{ appVersion: string; apiVersion: string } | null>(null);

  const [dataState, setDataState] = useState<{
    torrents: Record<string, Torrent>;
    categories: Record<string, Category>;
    tags: string[];
    serverState: ServerState;
  }>({
    torrents: {},
    categories: {},
    tags: [],
    serverState: DEFAULT_SERVER_STATE,
  });

  const ridRef = useRef<number>(0);
  const [speedHistory, setSpeedHistory] = useState<SpeedPoint[]>([]);
  const [torrentSpeedHistory, setTorrentSpeedHistory] = useState<Record<string, SpeedPoint[]>>({});
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<ActivePage>('torrents');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [trackerFilter, setTrackerFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('added_on');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [selectedHashes, setSelectedHashes] = useState<Set<string>>(new Set());
  const [inspectedHash, setInspectedHash] = useState<string | null>(null);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [pendingDropFiles, setPendingDropFiles] = useState<File[]>([]);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-accent', accent);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0f1117' : '#f7f8fc');
    }
  }, [theme, accent]);

  useEffect(() => {
    try {
      const payload: PersistedPrefs = { theme, accent, viewMode, density, showGraph, demoMode: isDemoMode };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [theme, accent, viewMode, density, showGraph, isDemoMode]);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'neutral') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pollOnce = useCallback(async () => {
    try {
      const delta = await api.getMainData(ridRef.current);
      ridRef.current = delta.rid;
      setSyncError(null);
      setDataState((prev) => {
        const next = applyMainDataDelta(prev, delta);
        const ts = Date.now();
        setSpeedHistory((hist) => [
          ...hist.slice(-89),
          { ts, dl: next.serverState.dl_info_speed, ul: next.serverState.up_info_speed },
        ]);
        setTorrentSpeedHistory((prevMap) => {
          const updated: Record<string, SpeedPoint[]> = {};
          for (const [hash, t] of Object.entries(next.torrents)) {
            if (t.dlspeed > 0 || t.upspeed > 0 || prevMap[hash]) {
              let existing = prevMap[hash];
              if (!existing && isDemoMode && (t.dlspeed > 0 || t.upspeed > 0)) {
                existing = Array.from({ length: 28 }, (_, idx) => {
                  const factor = 0.72 + Math.sin(idx * 0.45) * 0.18 + Math.random() * 0.2;
                  return {
                    ts: ts - (28 - idx) * 1500,
                    dl: Math.round(t.dlspeed * factor),
                    ul: Math.round(t.upspeed * (0.75 + Math.cos(idx * 0.35) * 0.2)),
                  };
                });
              }
              updated[hash] = [...(existing ?? []).slice(-39), { ts, dl: t.dlspeed, ul: t.upspeed }];
            }
          }
          return updated;
        });
        return next;
      });
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setAuthState('login');
      } else {
        setSyncError(err instanceof Error ? err.message : 'Connection interrupted');
      }
    }
  }, [api, isDemoMode]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      ridRef.current = 0;
      setSpeedHistory(isDemoMode ? generateSeedSpeedHistory(56) : []);
      setTorrentSpeedHistory({});
      if (isDemoMode) {
        const v = await mockClientRef.current.getVersion();
        if (cancelled) return;
        setVersion(v);
        setAuthState('authenticated');
        return;
      }
      setAuthState('checking');
      try {
        const v = await realClientRef.current.getVersion();
        if (cancelled) return;
        setVersion(v);
        setAuthState('authenticated');
      } catch (err) {
        if (cancelled) return;
        if (err instanceof UnauthorizedError) {
          setAuthState('login');
        } else {
          setAuthState('login');
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode]);

  useEffect(() => {
    if (authState !== 'authenticated') return;
    pollOnce();
    const timer = setInterval(() => {
      if (!document.hidden) {
        pollOnce();
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [authState, pollOnce]);

  const login = useCallback(
    async (username: string, password: string) => {
      setLoginError(null);
      try {
        const ok = await realClientRef.current.login(username, password);
        if (!ok) {
          setLoginError('Invalid username or password.');
          return false;
        }
        const v = await realClientRef.current.getVersion();
        setVersion(v);
        ridRef.current = 0;
        setAuthState('authenticated');
        notify('Signed in to qBittorrent', 'success');
        return true;
      } catch (err) {
        setLoginError(
          err instanceof Error
            ? `Cannot reach qBittorrent (${err.message}). Check your server or proxy configuration.`
            : 'Connection failed.'
        );
        return false;
      }
    },
    [notify]
  );

  const logout = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setAuthState('login');
      return;
    }
    try {
      await realClientRef.current.logout();
    } catch {
      // ignore
    }
    setAuthState('login');
    setInspectedHash(null);
    setSelectedHashes(new Set());
  }, [isDemoMode]);

  const enterDemoMode = useCallback(() => {
    mockClientRef.current = new MockQbitClient();
    ridRef.current = 0;
    setIsDemoMode(true);
    setLoginError(null);
    notify('Entered interactive Demo Mode', 'success');
  }, [notify]);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    setInspectedHash(null);
    setSelectedHashes(new Set());
  }, []);

  const torrents = useMemo(() => Object.values(dataState.torrents), [dataState.torrents]);

  const trackersList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of torrents) {
      const host = extractTrackerHost(t.tracker);
      counts.set(host, (counts.get(host) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([host, count]) => ({ host, count }))
      .sort((a, b) => b.count - a.count || a.host.localeCompare(b.host));
  }, [torrents]);

  const filteredTorrents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = torrents.filter((t) => {
      if (!matchesStatusFilter(t, statusFilter)) return false;
      if (categoryFilter !== null && t.category !== categoryFilter) return false;
      if (tagFilter !== null) {
        const tTags = parseTags(t.tags);
        if (tagFilter === '' && tTags.length > 0) return false;
        if (tagFilter !== '' && !tTags.includes(tagFilter)) return false;
      }
      if (trackerFilter !== null && extractTrackerHost(t.tracker) !== trackerFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.category} ${t.tags} ${t.hash} ${t.save_path}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, undefined, { numeric: true });
          break;
        case 'size':
          cmp = a.size - b.size;
          break;
        case 'progress':
          cmp = a.progress - b.progress;
          break;
        case 'dlspeed':
          cmp = a.dlspeed - b.dlspeed;
          break;
        case 'upspeed':
          cmp = a.upspeed - b.upspeed;
          break;
        case 'eta':
          cmp = a.eta - b.eta;
          break;
        case 'ratio':
          cmp = a.ratio - b.ratio;
          break;
        case 'added_on':
          cmp = a.added_on - b.added_on;
          break;
        case 'num_seeds':
          cmp = a.num_seeds - b.num_seeds;
          break;
        case 'category':
          cmp = a.category.localeCompare(b.category);
          break;
        case 'state':
          cmp = a.state.localeCompare(b.state);
          break;
      }
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });

    return list;
  }, [torrents, statusFilter, categoryFilter, tagFilter, trackerFilter, searchQuery, sortField, sortDirection]);

  const toggleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDirection(field === 'name' || field === 'category' ? 'asc' : 'desc');
      return field;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setStatusFilter('all');
    setCategoryFilter(null);
    setTagFilter(null);
    setTrackerFilter(null);
    setSearchQuery('');
  }, []);

  const toggleSelectHash = useCallback((hash: string, multi = true) => {
    setSelectedHashes((prev) => {
      const next = new Set(multi ? prev : []);
      if (next.has(hash)) next.delete(hash);
      else next.add(hash);
      return next;
    });
  }, []);

  const selectAllFiltered = useCallback(() => {
    setSelectedHashes((prev) => {
      if (prev.size === filteredTorrents.length && filteredTorrents.length > 0) {
        return new Set();
      }
      return new Set(filteredTorrents.map((t) => t.hash));
    });
  }, [filteredTorrents]);

  const clearSelection = useCallback(() => setSelectedHashes(new Set()), []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value: QbitContextValue = {
    api,
    authState,
    isDemoMode,
    version,
    loginError,
    login,
    logout,
    enterDemoMode,
    exitDemoMode,
    torrentsMap: dataState.torrents,
    torrents,
    filteredTorrents,
    categories: dataState.categories,
    tags: dataState.tags,
    trackersList,
    serverState: dataState.serverState,
    speedHistory,
    torrentSpeedHistory,
    syncError,
    refreshNow: pollOnce,
    activePage,
    setActivePage,
    theme,
    toggleTheme,
    accent,
    setAccent,
    viewMode,
    setViewMode,
    density,
    setDensity,
    showGraph,
    setShowGraph,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    tagFilter,
    setTagFilter,
    trackerFilter,
    setTrackerFilter,
    searchQuery,
    setSearchQuery,
    sortField,
    sortDirection,
    toggleSort,
    resetFilters,
    selectedHashes,
    toggleSelectHash,
    selectAllFiltered,
    clearSelection,
    inspectedHash,
    setInspectedHash,
    addDialogOpen,
    setAddDialogOpen,
    pendingDropFiles,
    setPendingDropFiles,
    cmdPaletteOpen,
    setCmdPaletteOpen,
    shortcutsOpen,
    setShortcutsOpen,
    toasts,
    notify,
    dismissToast,
  };

  return <QbitContext.Provider value={value}>{children}</QbitContext.Provider>;
};

export function useQbit(): QbitContextValue {
  const ctx = useContext(QbitContext);
  if (!ctx) throw new Error('useQbit must be used inside QbitProvider');
  return ctx;
}
