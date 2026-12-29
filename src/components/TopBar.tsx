import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Command,
  Gauge,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Moon,
  Palette,
  Plus,
  Rows2,
  Rows3,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { AccentTheme } from '../types/qbit';
import { formatSpeed } from '../utils/format';
import { M3Button, M3IconButton } from './ui/M3';

const ACCENTS: Array<{ id: AccentTheme; label: string; swatch: string }> = [
  { id: 'indigo', label: 'Indigo', swatch: '#5b7cfa' },
  { id: 'teal', label: 'Teal', swatch: '#14b8a6' },
  { id: 'emerald', label: 'Emerald', swatch: '#22c55e' },
  { id: 'violet', label: 'Violet', swatch: '#8b5cf6' },
  { id: 'amber', label: 'Amber', swatch: '#f59e0b' },
  { id: 'rose', label: 'Rose', swatch: '#f43f5e' },
];

export const TopBar: React.FC<{ searchInputRef: React.RefObject<HTMLInputElement | null> }> = ({
  searchInputRef,
}) => {
  const {
    api,
    isDemoMode,
    serverState,
    refreshNow,
    notify,
    activePage,
    setActivePage,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    density,
    setDensity,
    showGraph,
    setShowGraph,
    theme,
    toggleTheme,
    accent,
    setAccent,
    setAddDialogOpen,
    setCmdPaletteOpen,
    setMobileSidebarOpen,
    logout,
  } = useQbit();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paletteOpen) return;
    const onClick = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [paletteOpen]);

  const handleToggleAltSpeed = async () => {
    try {
      await api.toggleSpeedLimitsMode();
      await refreshNow();
      notify(
        serverState.use_alt_speed_limits
          ? 'Normal speed limits restored'
          : 'Alternative (Turtle) speed limits enabled',
        'neutral'
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to toggle speed mode', 'error');
    }
  };

  return (
    <header className="h-14 shrink-0 px-3 md:px-5 flex items-center justify-between gap-2.5 bg-surface-low/80 backdrop-blur-md border-b border-outline-variant z-20">
      <div className="flex items-center gap-2 flex-1 min-w-0 max-w-xl">
        <div className="md:hidden">
          <M3IconButton onClick={() => setMobileSidebarOpen(true)} aria-label="Open menu">
            <Menu className="w-5 h-5" />
          </M3IconButton>
        </div>

        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activePage !== 'torrents') setActivePage('torrents');
            }}
            placeholder="Filter torrents by name, tag, category, path…"
            className="w-full h-9 pl-9 pr-16 rounded-full bg-surface-container border border-outline-variant text-[13px] text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary focus:bg-surface-high transition"
          />
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-highest cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => setCmdPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 absolute right-2 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-surface-high text-[11px] font-mono text-on-surface-variant hover:text-on-surface border border-outline-variant cursor-pointer"
              title="Open Command Palette (Ctrl+K / ⌘K)"
            >
              <Command className="w-3 h-3" />K
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => setShowGraph(!showGraph)}
          title={showGraph ? 'Hide transfer stats graph' : 'Show transfer stats graph'}
          className={`hidden ${showGraph ? 'xl:inline-flex' : 'lg:inline-flex'} m3-state items-center gap-2.5 h-8 px-3 rounded-full bg-surface-container border border-outline-variant text-xs font-mono tabular-nums cursor-pointer hover:bg-surface-high`}
        >
          <span className="inline-flex items-center gap-1 text-dl">
            <ArrowDown className="w-3.5 h-3.5" />
            {formatSpeed(serverState.dl_info_speed)}
          </span>
          <span className="h-3 w-px bg-outline-variant" />
          <span className="inline-flex items-center gap-1 text-ul">
            <ArrowUp className="w-3.5 h-3.5" />
            {formatSpeed(serverState.up_info_speed)}
          </span>
        </button>

        <M3IconButton
          size="sm"
          active={serverState.use_alt_speed_limits}
          onClick={handleToggleAltSpeed}
          title={
            serverState.use_alt_speed_limits
              ? 'Alternative speed limits active (click to disable)'
              : 'Enable alternative speed limits (Turtle mode)'
          }
        >
          <Gauge className="w-4 h-4" />
        </M3IconButton>

        {activePage === 'torrents' && (
          <M3IconButton
            size="sm"
            active={showGraph}
            onClick={() => setShowGraph(!showGraph)}
            title="Toggle live speed graph"
            className="hidden sm:inline-flex"
          >
            <Activity className="w-4 h-4" />
          </M3IconButton>
        )}

        {activePage === 'torrents' && (
          <div className="hidden md:flex items-center rounded-full bg-surface-container border border-outline-variant p-0.5">
            <button
              onClick={() => setViewMode('table')}
              title="Table view"
              className={`h-7 w-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              title="Card grid view"
              className={`h-7 w-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activePage === 'torrents' && viewMode === 'table' && (
          <M3IconButton
            size="sm"
            onClick={() => setDensity(density === 'compact' ? 'comfortable' : 'compact')}
            title={`Row density: ${density} (click to switch)`}
            className="hidden lg:inline-flex"
          >
            {density === 'compact' ? <Rows3 className="w-4 h-4" /> : <Rows2 className="w-4 h-4" />}
          </M3IconButton>
        )}

        <div className="relative" ref={paletteRef}>
          <M3IconButton
            size="sm"
            active={paletteOpen}
            onClick={() => setPaletteOpen((o) => !o)}
            title="Material You accent color"
          >
            <Palette className="w-4 h-4" />
          </M3IconButton>
          {paletteOpen && (
            <div className="animate-dialog-in absolute right-0 mt-2 w-52 rounded-2xl bg-surface-container border border-outline-variant p-3 m3-elev-3 z-40">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
                Material You Accent
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setAccent(a.id);
                      setPaletteOpen(false);
                    }}
                    className={`m3-state flex flex-col items-center gap-1 p-2 rounded-xl text-[11px] cursor-pointer border ${
                      accent === a.id
                        ? 'bg-primary-container/70 border-primary/50 text-on-surface font-semibold'
                        : 'bg-surface-low border-transparent text-on-surface-variant hover:bg-surface-high'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full ring-2 ring-black/15"
                      style={{ backgroundColor: a.swatch }}
                    />
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <M3IconButton size="sm" onClick={toggleTheme} title="Toggle dark/light mode">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </M3IconButton>

        <M3IconButton
          size="sm"
          onClick={logout}
          title={isDemoMode ? 'Exit Demo Mode' : 'Sign out'}
          className="hidden sm:inline-flex"
        >
          <LogOut className="w-4 h-4" />
        </M3IconButton>

        <M3Button
          variant="filled"
          size="md"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setAddDialogOpen(true)}
          className="ml-1"
        >
          <span className="hidden sm:inline">Add Torrent</span>
          <span className="sm:hidden">Add</span>
        </M3Button>
      </div>
    </header>
  );
};
