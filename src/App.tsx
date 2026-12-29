import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, Info, X } from 'lucide-react';
import { QbitProvider, useQbit } from './context/QbitContext';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SpeedGraph } from './components/SpeedGraph';
import { TorrentList } from './components/TorrentList';
import { TorrentInspector } from './components/TorrentInspector';
import { AddTorrentDialog } from './components/AddTorrentDialog';
import { SearchView } from './components/SearchView';
import { CategoriesTagsView } from './components/CategoriesTagsView';
import { SettingsView } from './components/SettingsView';
import { CommandPalette, ShortcutsDialog } from './components/CommandPalette';
import { MobileBottomNav } from './components/MobileBottomNav';

const AppShell: React.FC = () => {
  const {
    authState,
    activePage,
    syncError,
    setCmdPaletteOpen,
    setAddDialogOpen,
    setPendingDropFiles,
    setShortcutsOpen,
    showGraph,
    setShowGraph,
    clearSelection,
    selectedHashes,
    toasts,
    dismissToast,
  } = useQbit();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const dragDepthRef = useRef(0);

  // Global keyboard shortcuts
  useEffect(() => {
    if (authState !== 'authenticated') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen(true);
        return;
      }

      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'a' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setAddDialogOpen(true);
      } else if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShowGraph(!showGraph);
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === 'Escape' && selectedHashes.size > 0) {
        clearSelection();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    authState,
    setCmdPaletteOpen,
    setAddDialogOpen,
    setShortcutsOpen,
    showGraph,
    setShowGraph,
    clearSelection,
    selectedHashes.size,
  ]);

  // Global .torrent file drag & drop
  useEffect(() => {
    if (authState !== 'authenticated') return;

    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        dragDepthRef.current++;
        setDraggingFiles(true);
      }
    };
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
      }
    };
    const onDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDraggingFiles(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setDraggingFiles(false);
      const dropped = Array.from(e.dataTransfer?.files ?? []).filter((f) =>
        f.name.toLowerCase().endsWith('.torrent')
      );
      if (dropped.length > 0) {
        setPendingDropFiles(dropped);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [authState, setPendingDropFiles]);

  if (authState === 'checking') {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-surface gap-3">
        <div className="h-11 w-11 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center font-bold animate-pulse">
          qB
        </div>
        <div className="text-xs text-on-surface-variant">Connecting to qBittorrent…</div>
      </div>
    );
  }

  if (authState === 'login') {
    return <LoginScreen />;
  }

  return (
    <div className="h-full w-full flex bg-surface text-on-surface overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar searchInputRef={searchInputRef} />

        {syncError && (
          <div className="mx-3 md:mx-5 mt-2 px-3.5 py-2 rounded-2xl bg-error-container text-error text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Sync warning: {syncError}</span>
          </div>
        )}

        {activePage === 'torrents' && (
          <>
            <SpeedGraph />
            <TorrentList />
          </>
        )}
        {activePage === 'search' && <SearchView />}
        {activePage === 'categories' && <CategoriesTagsView />}
        {activePage === 'settings' && <SettingsView />}
      </div>

      <MobileBottomNav />
      <TorrentInspector />
      <AddTorrentDialog />
      <CommandPalette />
      <ShortcutsDialog />

      {/* Global .torrent Drag & Drop Overlay */}
      {draggingFiles && (
        <div className="fixed inset-0 z-50 bg-surface/85 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-[32px] border-2 border-dashed border-primary bg-primary-container/30 px-12 py-10 text-center m3-elev-3">
            <FileUp className="w-12 h-12 text-primary mx-auto mb-3" />
            <div className="text-lg font-semibold text-on-surface">Drop .torrent files to add</div>
            <div className="text-xs text-on-surface-variant mt-1">
              Release anywhere to open the Add Torrent dialog
            </div>
          </div>
        </div>
      )}

      {/* Material 3 Snackbars / Toasts */}
      <div className="fixed bottom-18 md:bottom-5 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-slide-up pointer-events-auto flex items-center gap-2.5 pl-3.5 pr-2.5 py-2.5 rounded-2xl border m3-elev-3 text-xs font-medium max-w-sm ${
              t.tone === 'error'
                ? 'bg-error-container border-error/30 text-error'
                : t.tone === 'success'
                  ? 'bg-surface-highest border-dl/30 text-on-surface'
                  : 'bg-surface-highest border-outline-variant text-on-surface'
            }`}
          >
            {t.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-dl shrink-0" />
            ) : t.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-error shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-primary shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="p-1 rounded-full hover:bg-black/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <QbitProvider>
      <AppShell />
    </QbitProvider>
  );
}
