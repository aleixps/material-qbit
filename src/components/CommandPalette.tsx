import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Gauge,
  Keyboard,
  Layers,
  LayoutGrid,
  List,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sun,
  Tag,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { AccentTheme } from '../types/qbit';
import { formatBytes } from '../utils/format';
import { M3Dialog } from './ui/M3';

interface CmdItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    api,
    torrents,
    serverState,
    cmdPaletteOpen,
    setCmdPaletteOpen,
    setAddDialogOpen,
    setActivePage,
    setInspectedHash,
    setStatusFilter,
    viewMode,
    setViewMode,
    showGraph,
    setShowGraph,
    theme,
    toggleTheme,
    setAccent,
    setShortcutsOpen,
    refreshNow,
    notify,
  } = useQbit();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cmdPaletteOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [cmdPaletteOpen]);

  const items = useMemo<CmdItem[]>(() => {
    const actions: CmdItem[] = [
      {
        id: 'add',
        group: 'Actions',
        label: 'Add Torrent (Magnet / URL / .torrent)',
        hint: 'A',
        icon: <Plus className="w-4 h-4" />,
        run: () => setAddDialogOpen(true),
      },
      {
        id: 'resume-all',
        group: 'Actions',
        label: 'Start / Resume All Torrents',
        icon: <Play className="w-4 h-4 text-dl" />,
        run: async () => {
          await api.resumeTorrents(['all']);
          await refreshNow();
          notify('Resumed all torrents', 'success');
        },
      },
      {
        id: 'pause-all',
        group: 'Actions',
        label: 'Stop / Pause All Torrents',
        icon: <Pause className="w-4 h-4 text-warn" />,
        run: async () => {
          await api.pauseTorrents(['all']);
          await refreshNow();
          notify('Stopped all torrents');
        },
      },
      {
        id: 'turtle',
        group: 'Actions',
        label: serverState.use_alt_speed_limits
          ? 'Disable Alternative Speed Limits (Turtle Mode)'
          : 'Enable Alternative Speed Limits (Turtle Mode)',
        icon: <Gauge className="w-4 h-4" />,
        run: async () => {
          await api.toggleSpeedLimitsMode();
          await refreshNow();
          notify('Toggled alternative speed limits');
        },
      },
      {
        id: 'nav-torrents',
        group: 'Navigation',
        label: 'Go to Torrents',
        icon: <Layers className="w-4 h-4" />,
        run: () => setActivePage('torrents'),
      },
      {
        id: 'nav-search',
        group: 'Navigation',
        label: 'Go to Search Plugins',
        icon: <Search className="w-4 h-4" />,
        run: () => setActivePage('search'),
      },
      {
        id: 'nav-categories',
        group: 'Navigation',
        label: 'Go to Categories & Tags',
        icon: <Tag className="w-4 h-4" />,
        run: () => setActivePage('categories'),
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Go to qBittorrent Settings',
        icon: <Settings className="w-4 h-4" />,
        run: () => setActivePage('settings'),
      },
      {
        id: 'filter-dl',
        group: 'Filters',
        label: 'Filter: Downloading Torrents',
        icon: <Layers className="w-4 h-4 text-dl" />,
        run: () => {
          setActivePage('torrents');
          setStatusFilter('downloading');
        },
      },
      {
        id: 'filter-active',
        group: 'Filters',
        label: 'Filter: Active Transfers',
        icon: <Activity className="w-4 h-4 text-primary" />,
        run: () => {
          setActivePage('torrents');
          setStatusFilter('active');
        },
      },
      {
        id: 'toggle-view',
        group: 'Appearance',
        label: viewMode === 'table' ? 'Switch to Card Grid View' : 'Switch to Dense Table View',
        icon: viewMode === 'table' ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />,
        run: () => setViewMode(viewMode === 'table' ? 'cards' : 'table'),
      },
      {
        id: 'toggle-graph',
        group: 'Appearance',
        label: showGraph ? 'Hide Live Speed Graph' : 'Show Live Speed Graph',
        icon: <Activity className="w-4 h-4" />,
        run: () => setShowGraph(!showGraph),
      },
      {
        id: 'toggle-theme',
        group: 'Appearance',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        icon: theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
        run: toggleTheme,
      },
      ...(['indigo', 'teal', 'emerald', 'violet', 'amber', 'rose'] as AccentTheme[]).map((a) => ({
        id: `accent-${a}`,
        group: 'Appearance',
        label: `Material You Accent: ${a.charAt(0).toUpperCase() + a.slice(1)}`,
        icon: <Palette className="w-4 h-4" />,
        run: () => setAccent(a),
      })),
      {
        id: 'shortcuts',
        group: 'Help',
        label: 'View Keyboard Shortcuts',
        hint: '?',
        icon: <Keyboard className="w-4 h-4" />,
        run: () => setShortcutsOpen(true),
      },
    ];

    const torrentItems: CmdItem[] = torrents.slice(0, 40).map((t) => ({
      id: `torrent-${t.hash}`,
      group: 'Torrents',
      label: t.name,
      hint: `${(t.progress * 100).toFixed(0)}% · ${formatBytes(t.size, 1)}`,
      icon: <Layers className="w-4 h-4 text-primary" />,
      run: () => {
        setActivePage('torrents');
        setInspectedHash(t.hash);
      },
    }));

    const all = [...actions, ...torrentItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    return all
      .filter((it) => `${it.label} ${it.group} ${it.hint ?? ''}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [
    api,
    torrents,
    serverState.use_alt_speed_limits,
    query,
    viewMode,
    showGraph,
    theme,
    setAddDialogOpen,
    setActivePage,
    setInspectedHash,
    setStatusFilter,
    setViewMode,
    setShowGraph,
    toggleTheme,
    setAccent,
    setShortcutsOpen,
    refreshNow,
    notify,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!cmdPaletteOpen) return null;

  const execute = (item: CmdItem) => {
    setCmdPaletteOpen(false);
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCmdPaletteOpen(false);
      }}
    >
      <div className="animate-dialog-in w-full max-w-xl rounded-[28px] bg-surface-container border border-outline-variant m3-elev-3 overflow-hidden">
        <div className="flex items-center gap-3 px-5 h-14 border-b border-outline-variant">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && items[activeIdx]) {
                e.preventDefault();
                execute(items[activeIdx]);
              } else if (e.key === 'Escape') {
                setCmdPaletteOpen(false);
              }
            }}
            placeholder="Type a command, theme, filter, or jump to a torrent…"
            className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {items.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-on-surface-variant">
              No matching commands or torrents.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => execute(item)}
                className={`w-full flex items-center justify-between gap-3 px-5 py-2.5 text-left text-xs transition cursor-pointer ${
                  idx === activeIdx
                    ? 'bg-primary-container/70 text-on-primary-container font-medium'
                    : 'text-on-surface hover:bg-surface-high'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 opacity-85">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  {item.hint && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant">
                      {item.hint}
                    </span>
                  )}
                  <span className="text-[10px] uppercase tracking-wider opacity-60">
                    {item.group}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const ShortcutsDialog: React.FC = () => {
  const { shortcutsOpen, setShortcutsOpen } = useQbit();
  const rows = [
    ['⌘K / Ctrl+K', 'Open Command Palette'],
    ['/', 'Focus torrent filter search'],
    ['A', 'Open Add Torrent dialog'],
    ['G', 'Toggle live transfer speed graph'],
    ['Esc', 'Close drawer, modal, or clear selection'],
    ['?', 'Show keyboard shortcuts'],
  ];

  return (
    <M3Dialog
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Keyboard Shortcuts"
      subtitle="Navigate Material qBit without touching the mouse"
      maxWidth="max-w-md"
    >
      <div className="divide-y divide-outline-variant/60">
        {rows.map(([keys, desc]) => (
          <div key={keys} className="flex items-center justify-between py-2.5 text-xs">
            <span className="text-on-surface">{desc}</span>
            <kbd className="font-mono px-2.5 py-1 rounded-full bg-surface-high border border-outline-variant text-on-surface font-medium">
              {keys}
            </kbd>
          </div>
        ))}
      </div>
    </M3Dialog>
  );
};
