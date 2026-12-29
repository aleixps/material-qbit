import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Folder,
  Globe,
  HardDrive,
  Layers,
  PauseCircle,
  Search,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { ActivePage, StatusFilter } from '../types/qbit';
import { formatBytes, matchesStatusFilter, parseTags } from '../utils/format';
import { M3IconButton } from './ui/M3';

const STATUS_ITEMS: Array<{ id: StatusFilter; label: string; icon: React.ReactNode }> = [
  { id: 'all', label: 'All Torrents', icon: <Layers className="w-4 h-4" /> },
  { id: 'downloading', label: 'Downloading', icon: <ArrowDownCircle className="w-4 h-4 text-dl" /> },
  { id: 'seeding', label: 'Seeding', icon: <ArrowUpCircle className="w-4 h-4 text-ul" /> },
  { id: 'completed', label: 'Completed', icon: <CheckCircle2 className="w-4 h-4" /> },
  { id: 'active', label: 'Active', icon: <Activity className="w-4 h-4 text-primary" /> },
  { id: 'stopped', label: 'Stopped', icon: <PauseCircle className="w-4 h-4" /> },
  { id: 'stalled', label: 'Stalled', icon: <Clock className="w-4 h-4 text-warn" /> },
  { id: 'errored', label: 'Errored', icon: <AlertCircle className="w-4 h-4 text-error" /> },
];

const NAV_ITEMS: Array<{ id: ActivePage; label: string; icon: React.ReactNode }> = [
  { id: 'torrents', label: 'Torrents', icon: <Layers className="w-4 h-4" /> },
  { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
  { id: 'categories', label: 'Categories & Tags', icon: <Tag className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const Sidebar: React.FC = () => {
  const {
    torrents,
    categories,
    tags,
    trackersList,
    serverState,
    version,
    isDemoMode,
    activePage,
    setActivePage,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    tagFilter,
    setTagFilter,
    trackerFilter,
    setTrackerFilter,
    mobileSidebarOpen,
    setMobileSidebarOpen,
  } = useQbit();

  const [openSections, setOpenSections] = useState({
    status: true,
    categories: true,
    tags: true,
    trackers: false,
  });

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: torrents.length,
      downloading: 0,
      seeding: 0,
      completed: 0,
      stopped: 0,
      active: 0,
      inactive: 0,
      stalled: 0,
      errored: 0,
    };
    for (const t of torrents) {
      for (const s of STATUS_ITEMS) {
        if (s.id !== 'all' && matchesStatusFilter(t, s.id)) counts[s.id]++;
      }
    }
    return counts;
  }, [torrents]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    let uncategorized = 0;
    for (const t of torrents) {
      if (!t.category) uncategorized++;
      else map.set(t.category, (map.get(t.category) ?? 0) + 1);
    }
    return { map, uncategorized };
  }, [torrents]);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of torrents) {
      for (const tg of parseTags(t.tags)) {
        map.set(tg, (map.get(tg) ?? 0) + 1);
      }
    }
    return map;
  }, [torrents]);

  const selectTorrentFilter = (fn: () => void) => {
    setActivePage('torrents');
    fn();
    setMobileSidebarOpen(false);
  };

  const content = (
    <aside className="flex flex-col h-full w-[256px] shrink-0 bg-surface-low border-r border-outline-variant select-none">
      <div className="h-14 px-4 flex items-center justify-between border-b border-outline-variant/60">
        <button
          onClick={() => setActivePage('torrents')}
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div className="h-8 w-8 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm m3-elev-1 group-hover:scale-105 transition-transform">
            qB
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-on-surface flex items-center gap-1.5">
              Material qBit
              {isDemoMode && (
                <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-full bg-primary-container text-on-primary-container">
                  Demo
                </span>
              )}
            </div>
            <div className="text-[11px] text-on-surface-variant font-mono">
              {version?.appVersion ?? 'qBittorrent'}
            </div>
          </div>
        </button>

        <div className="md:hidden">
          <M3IconButton size="sm" onClick={() => setMobileSidebarOpen(false)} aria-label="Close navigation">
            <X className="w-4 h-4" />
          </M3IconButton>
        </div>
      </div>

      <div className="px-3 pt-3 pb-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`m3-state w-full flex items-center gap-3 px-3.5 h-9 rounded-full text-[13px] cursor-pointer ${
                active
                  ? 'bg-primary-container text-on-primary-container font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high font-medium'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mx-4 my-1.5 h-px bg-outline-variant" />

      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-3">
        <div>
          <button
            onClick={() => setOpenSections((s) => ({ ...s, status: !s.status }))}
            className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span>Status</span>
            {openSections.status ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.status && (
            <div className="space-y-0.5 mt-0.5">
              {STATUS_ITEMS.map((item) => {
                const active = activePage === 'torrents' && statusFilter === item.id;
                const count = statusCounts[item.id];
                if (item.id === 'errored' && count === 0 && !active) return null;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTorrentFilter(() => setStatusFilter(item.id))}
                    className={`m3-state w-full flex items-center justify-between px-3 h-8 rounded-full text-xs cursor-pointer ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <button
            onClick={() => setOpenSections((s) => ({ ...s, categories: !s.categories }))}
            className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span>Categories</span>
            {openSections.categories ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {openSections.categories && (
            <div className="space-y-0.5 mt-0.5">
              <button
                onClick={() => selectTorrentFilter(() => setCategoryFilter(null))}
                className={`m3-state w-full flex items-center justify-between px-3 h-8 rounded-full text-xs cursor-pointer ${
                  categoryFilter === null
                    ? 'bg-secondary-container text-on-secondary-container font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Folder className="w-3.5 h-3.5" /> All Categories
                </span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">{torrents.length}</span>
              </button>
              {Object.keys(categories)
                .sort((a, b) => a.localeCompare(b))
                .map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => selectTorrentFilter(() => setCategoryFilter(active ? null : cat))}
                      className={`m3-state w-full flex items-center justify-between px-3 h-8 rounded-full text-xs cursor-pointer ${
                        active
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{cat}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] opacity-80">
                        {categoryCounts.map.get(cat) ?? 0}
                      </span>
                    </button>
                  );
                })}
              {categoryCounts.uncategorized > 0 && (
                <button
                  onClick={() => selectTorrentFilter(() => setCategoryFilter(categoryFilter === '' ? null : ''))}
                  className={`m3-state w-full flex items-center justify-between px-3 h-8 rounded-full text-xs cursor-pointer ${
                    categoryFilter === ''
                      ? 'bg-primary-container text-on-primary-container font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high'
                  }`}
                >
                  <span className="flex items-center gap-2.5 italic">
                    <Folder className="w-3.5 h-3.5 opacity-60" /> Uncategorized
                  </span>
                  <span className="font-mono tabular-nums text-[11px] opacity-80">
                    {categoryCounts.uncategorized}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {tags.length > 0 && (
          <div>
            <button
              onClick={() => setOpenSections((s) => ({ ...s, tags: !s.tags }))}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span>Tags</span>
              {openSections.tags ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {openSections.tags && (
              <div className="flex flex-wrap gap-1.5 px-1.5 pt-1">
                {tags.map((tg) => {
                  const active = tagFilter === tg;
                  const cnt = tagCounts.get(tg) ?? 0;
                  return (
                    <button
                      key={tg}
                      onClick={() => selectTorrentFilter(() => setTagFilter(active ? null : tg))}
                      className={`m3-state inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] cursor-pointer border ${
                        active
                          ? 'bg-primary-container text-on-primary-container border-primary/40 font-semibold'
                          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:bg-surface-high hover:text-on-surface'
                      }`}
                    >
                      <span>#{tg}</span>
                      <span className="opacity-70 font-mono tabular-nums">{cnt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {trackersList.length > 0 && (
          <div>
            <button
              onClick={() => setOpenSections((s) => ({ ...s, trackers: !s.trackers }))}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span>Trackers ({trackersList.length})</span>
              {openSections.trackers ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {openSections.trackers && (
              <div className="space-y-0.5 mt-0.5">
                {trackersList.map((tr) => {
                  const active = trackerFilter === tr.host;
                  return (
                    <button
                      key={tr.host}
                      onClick={() => selectTorrentFilter(() => setTrackerFilter(active ? null : tr.host))}
                      className={`m3-state w-full flex items-center justify-between px-3 h-8 rounded-full text-xs cursor-pointer ${
                        active
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Globe className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{tr.host}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] opacity-80">{tr.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-outline-variant bg-surface-container/50">
        <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5" />
            Free Disk
          </span>
          <span className="font-mono tabular-nums font-medium text-on-surface">
            {formatBytes(serverState.free_space_on_disk, 1)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-on-surface-variant font-mono tabular-nums">
          <span>All-time ↓ {formatBytes(serverState.alltime_dl, 1)}</span>
          <span>↑ {formatBytes(serverState.alltime_ul, 1)}</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:flex h-full">{content}</div>
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/55 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileSidebarOpen(false);
          }}
        >
          <div className="h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
};
