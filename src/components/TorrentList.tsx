import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckSquare,
  Copy,
  Folder,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { SortField, Torrent } from '../types/qbit';
import {
  formatBytes,
  formatDate,
  formatEta,
  formatSpeed,
  getStateMeta,
  parseTags,
} from '../utils/format';
import { M3Button, M3Dialog, M3IconButton, M3Progress, StateBadge } from './ui/M3';

interface ContextMenuState {
  x: number;
  y: number;
  torrent: Torrent;
}

export const TorrentList: React.FC = () => {
  const {
    api,
    filteredTorrents,
    categories,
    tags,
    viewMode,
    density,
    statusFilter,
    categoryFilter,
    tagFilter,
    trackerFilter,
    searchQuery,
    resetFilters,
    sortField,
    sortDirection,
    toggleSort,
    selectedHashes,
    toggleSelectHash,
    selectAllFiltered,
    clearSelection,
    inspectedHash,
    setInspectedHash,
    refreshNow,
    notify,
  } = useQbit();

  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null);
  const [deleteFiles, setDeleteFiles] = useState(false);
  const [categoryModalTarget, setCategoryModalTarget] = useState<string[] | null>(null);
  const [tagModalTarget, setTagModalTarget] = useState<string[] | null>(null);
  const [newTagInput, setNewTagInput] = useState('');

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== null ||
    tagFilter !== null ||
    trackerFilter !== null ||
    searchQuery.trim() !== '';

  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('contextmenu', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('contextmenu', close);
    };
  }, [ctxMenu]);

  const runAction = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await refreshNow();
      notify(label, 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Action failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.length) return;
    const hashes = deleteTarget;
    setDeleteTarget(null);
    await runAction(
      `Removed ${hashes.length} torrent${hashes.length > 1 ? 's' : ''}${deleteFiles ? ' & files' : ''}`,
      () => api.deleteTorrents(hashes, deleteFiles)
    );
    if (inspectedHash && hashes.includes(inspectedHash)) setInspectedHash(null);
    clearSelection();
    setDeleteFiles(false);
  };

  const allSelected =
    filteredTorrents.length > 0 && selectedHashes.size === filteredTorrents.length;

  const SortHeader: React.FC<{ field: SortField; label: string; align?: 'left' | 'right' }> = ({
    field,
    label,
    align = 'left',
  }) => {
    const active = sortField === field;
    return (
      <th
        onClick={() => toggleSort(field)}
        className={`px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider select-none cursor-pointer transition-colors hover:text-on-surface ${
          active ? 'text-primary' : 'text-on-surface-variant'
        } ${align === 'right' ? 'text-right' : 'text-left'}`}
      >
        <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
          {label}
          <ArrowUpDown className={`w-3 h-3 ${active ? 'opacity-100' : 'opacity-35'}`} />
          {active && <span className="text-[10px]">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
        </span>
      </th>
    );
  };

  const padY = density === 'compact' ? 'py-2' : 'py-3';

  return (
    <div className="flex-1 flex flex-col min-h-0 px-3 md:px-5 pt-2.5 pb-16 md:pb-4 relative">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 min-h-[28px]">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-on-surface-variant">
            {filteredTorrents.length} torrent{filteredTorrents.length === 1 ? '' : 's'}
          </span>
          {statusFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-medium">
              Status: {statusFilter}
            </span>
          )}
          {categoryFilter !== null && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-medium">
              <Folder className="w-3 h-3" /> {categoryFilter || 'Uncategorized'}
            </span>
          )}
          {tagFilter !== null && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-medium">
              #{tagFilter || 'Untagged'}
            </span>
          )}
          {trackerFilter !== null && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-medium">
              {trackerFilter}
            </span>
          )}
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-primary hover:underline text-xs font-medium ml-1 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="flex md:hidden items-center gap-1.5">
          <select
            value={sortField}
            onChange={(e) => toggleSort(e.target.value as SortField)}
            className="h-7 px-2.5 rounded-full bg-surface-container border border-outline-variant text-xs text-on-surface"
          >
            <option value="added_on">Sort: Added</option>
            <option value="name">Sort: Name</option>
            <option value="dlspeed">Sort: DL Speed</option>
            <option value="upspeed">Sort: UL Speed</option>
            <option value="progress">Sort: Progress</option>
            <option value="size">Sort: Size</option>
            <option value="ratio">Sort: Ratio</option>
          </select>
        </div>
      </div>

      {filteredTorrents.length === 0 ? (
        <div className="flex-1 rounded-3xl bg-surface-container/60 border border-outline-variant flex flex-col items-center justify-center p-10 text-center">
          <div className="h-12 w-12 rounded-2xl bg-surface-high text-on-surface-variant flex items-center justify-center mb-3">
            <Folder className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-on-surface">No torrents match your current view</p>
          <p className="text-xs text-on-surface-variant mt-1 max-w-sm">
            {hasActiveFilters
              ? 'Try clearing your filters or search query.'
              : 'Drop a .torrent file anywhere on this window or click "Add Torrent" to get started.'}
          </p>
          {hasActiveFilters && (
            <M3Button variant="tonal" size="sm" onClick={resetFilters} className="mt-4">
              Clear Filters
            </M3Button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <>
          <div className="hidden md:block flex-1 min-h-0 rounded-3xl bg-surface-container border border-outline-variant overflow-auto m3-elev-1">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-surface-low/95 backdrop-blur-sm border-b border-outline-variant">
                <tr>
                  <th className="w-10 pl-3.5 pr-1 py-2.5">
                    <button
                      onClick={selectAllFiltered}
                      className="text-on-surface-variant hover:text-primary flex items-center cursor-pointer"
                      aria-label="Select all"
                    >
                      {allSelected ? (
                        <CheckSquare className="w-4 h-4 text-primary" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <SortHeader field="name" label="Name" />
                  <SortHeader field="size" label="Size" align="right" />
                  <SortHeader field="progress" label="Progress" />
                  <SortHeader field="state" label="Status" />
                  <SortHeader field="dlspeed" label="Down" align="right" />
                  <SortHeader field="upspeed" label="Up" align="right" />
                  <SortHeader field="eta" label="ETA" align="right" />
                  <SortHeader field="ratio" label="Ratio" align="right" />
                  <SortHeader field="num_seeds" label="Peers" align="right" />
                  <th className="w-20 pr-3 text-right text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {filteredTorrents.map((t) => {
                  const selected = selectedHashes.has(t.hash);
                  const inspected = inspectedHash === t.hash;
                  const meta = getStateMeta(t.state);
                  const tTags = parseTags(t.tags);

                  return (
                    <tr
                      key={t.hash}
                      onClick={() => setInspectedHash(t.hash)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setCtxMenu({ x: e.clientX, y: e.clientY, torrent: t });
                      }}
                      className={`group cursor-pointer transition-colors ${
                        inspected
                          ? 'bg-primary-container/35'
                          : selected
                            ? 'bg-secondary-container/50'
                            : 'hover:bg-surface-high/65'
                      }`}
                    >
                      <td
                        className={`pl-3.5 pr-1 ${padY}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectHash(t.hash, true);
                        }}
                      >
                        <button className="text-on-surface-variant hover:text-primary flex items-center cursor-pointer">
                          {selected ? (
                            <CheckSquare className="w-4 h-4 text-primary" />
                          ) : (
                            <Square className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                          )}
                        </button>
                      </td>

                      <td className={`px-3 ${padY} max-w-[340px] xl:max-w-[440px]`}>
                        <div className="font-medium text-[13px] text-on-surface truncate" title={t.name}>
                          {t.name}
                        </div>
                        {(t.category || tTags.length > 0) && (
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            {t.category && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.2 rounded-md bg-surface-high text-on-surface-variant font-medium">
                                <Folder className="w-2.5 h-2.5" />
                                {t.category}
                              </span>
                            )}
                            {tTags.slice(0, 3).map((tg) => (
                              <span
                                key={tg}
                                className="text-[10px] px-1.5 py-0.2 rounded-md bg-primary-container/50 text-on-primary-container"
                              >
                                #{tg}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs text-on-surface-variant whitespace-nowrap`}>
                        {formatBytes(t.size, 1)}
                      </td>

                      <td className={`px-3 ${padY} min-w-[136px]`}>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                          <span className="text-on-surface font-medium">
                            {(t.progress * 100).toFixed(t.progress >= 1 ? 0 : 1)}%
                          </span>
                          {t.progress < 1 && t.amount_left >= 1 && (
                            <span className="text-on-surface-variant text-[10px]">
                              {formatBytes(t.amount_left, 1)} left
                            </span>
                          )}
                        </div>
                        <M3Progress value={t.progress} tone={meta.tone} height="xs" />
                      </td>

                      <td className={`px-3 ${padY}`}>
                        <StateBadge state={t.state} compact />
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs whitespace-nowrap ${t.dlspeed > 0 ? 'text-dl font-medium' : 'text-on-surface-variant/50'}`}>
                        {t.dlspeed > 0 ? formatSpeed(t.dlspeed) : '—'}
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs whitespace-nowrap ${t.upspeed > 0 ? 'text-ul font-medium' : 'text-on-surface-variant/50'}`}>
                        {t.upspeed > 0 ? formatSpeed(t.upspeed) : '—'}
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs text-on-surface-variant whitespace-nowrap`}>
                        {formatEta(t.eta)}
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs whitespace-nowrap ${t.ratio >= 1 ? 'text-on-surface font-medium' : 'text-on-surface-variant'}`}>
                        {t.ratio.toFixed(2)}
                      </td>

                      <td className={`px-3 ${padY} text-right font-mono tabular-nums text-xs text-on-surface-variant whitespace-nowrap`}>
                        <span title={`Seeds: ${t.num_seeds} connected (${t.num_complete} total)`}>{t.num_seeds}</span>
                        <span className="opacity-40">/</span>
                        <span title={`Peers: ${t.num_leechs} connected (${t.num_incomplete} total)`}>{t.num_leechs}</span>
                      </td>

                      <td
                        className={`pr-3 ${padY} text-right`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                          {meta.isStopped ? (
                            <M3IconButton
                              size="sm"
                              title="Start / Resume"
                              onClick={() => runAction('Torrent started', () => api.resumeTorrents([t.hash]))}
                            >
                              <Play className="w-3.5 h-3.5" />
                            </M3IconButton>
                          ) : (
                            <M3IconButton
                              size="sm"
                              title="Stop / Pause"
                              onClick={() => runAction('Torrent stopped', () => api.pauseTorrents([t.hash]))}
                            >
                              <Pause className="w-3.5 h-3.5" />
                            </M3IconButton>
                          )}
                          <M3IconButton
                            size="sm"
                            variant="danger"
                            title="Delete torrent"
                            onClick={() => setDeleteTarget([t.hash])}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </M3IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex-1 overflow-y-auto space-y-2.5">
            {filteredTorrents.map((t) => (
              <TorrentCard
                key={t.hash}
                torrent={t}
                selected={selectedHashes.has(t.hash)}
                inspected={inspectedHash === t.hash}
                onSelect={() => toggleSelectHash(t.hash, true)}
                onInspect={() => setInspectedHash(t.hash)}
                onToggleRun={() => {
                  const meta = getStateMeta(t.state);
                  runAction(meta.isStopped ? 'Torrent started' : 'Torrent stopped', () =>
                    meta.isStopped ? api.resumeTorrents([t.hash]) : api.pauseTorrents([t.hash])
                  );
                }}
                onDelete={() => setDeleteTarget([t.hash])}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3 auto-rows-max pb-4">
          {filteredTorrents.map((t) => (
            <TorrentCard
              key={t.hash}
              torrent={t}
              selected={selectedHashes.has(t.hash)}
              inspected={inspectedHash === t.hash}
              onSelect={() => toggleSelectHash(t.hash, true)}
              onInspect={() => setInspectedHash(t.hash)}
              onContextMenu={(e) => {
                e.preventDefault();
                setCtxMenu({ x: e.clientX, y: e.clientY, torrent: t });
              }}
              onToggleRun={() => {
                const meta = getStateMeta(t.state);
                runAction(meta.isStopped ? 'Torrent started' : 'Torrent stopped', () =>
                  meta.isStopped ? api.resumeTorrents([t.hash]) : api.pauseTorrents([t.hash])
                );
              }}
              onDelete={() => setDeleteTarget([t.hash])}
            />
          ))}
        </div>
      )}

      {selectedHashes.size > 0 && (
        <div className="animate-slide-up fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-highest border border-outline-variant m3-elev-3 max-w-[95vw] overflow-x-auto">
          <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold whitespace-nowrap">
            {selectedHashes.size} selected
          </span>

          <M3Button
            variant="text"
            size="sm"
            icon={<Play className="w-3.5 h-3.5" />}
            onClick={() =>
              runAction(`Started ${selectedHashes.size} torrent(s)`, () =>
                api.resumeTorrents(Array.from(selectedHashes))
              )
            }
          >
            Start
          </M3Button>

          <M3Button
            variant="text"
            size="sm"
            icon={<Pause className="w-3.5 h-3.5" />}
            onClick={() =>
              runAction(`Stopped ${selectedHashes.size} torrent(s)`, () =>
                api.pauseTorrents(Array.from(selectedHashes))
              )
            }
          >
            Stop
          </M3Button>

          <M3Button
            variant="text"
            size="sm"
            icon={<Folder className="w-3.5 h-3.5" />}
            onClick={() => setCategoryModalTarget(Array.from(selectedHashes))}
          >
            Category
          </M3Button>

          <M3Button
            variant="text"
            size="sm"
            icon={<Tag className="w-3.5 h-3.5" />}
            onClick={() => setTagModalTarget(Array.from(selectedHashes))}
          >
            Tag
          </M3Button>

          <M3Button
            variant="text"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() =>
              runAction('Force recheck started', () =>
                api.recheckTorrents(Array.from(selectedHashes))
              )
            }
          >
            Recheck
          </M3Button>

          <M3Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => setDeleteTarget(Array.from(selectedHashes))}
          >
            Delete
          </M3Button>

          <M3IconButton size="sm" onClick={clearSelection} title="Clear selection">
            <X className="w-4 h-4" />
          </M3IconButton>
        </div>
      )}

      {ctxMenu && (
        <div
          style={{
            top: Math.min(ctxMenu.y, window.innerHeight - 320),
            left: Math.min(ctxMenu.x, window.innerWidth - 220),
          }}
          className="fixed z-50 w-52 rounded-2xl bg-surface-container border border-outline-variant py-1.5 m3-elev-3 animate-dialog-in text-xs"
        >
          <div className="px-3 py-1.5 text-[11px] font-medium text-on-surface-variant truncate border-b border-outline-variant/60 mb-1">
            {ctxMenu.torrent.name}
          </div>
          <CtxItem
            icon={<Play className="w-3.5 h-3.5" />}
            label="Start / Resume"
            onClick={() => runAction('Torrent started', () => api.resumeTorrents([ctxMenu.torrent.hash]))}
          />
          <CtxItem
            icon={<Pause className="w-3.5 h-3.5" />}
            label="Stop / Pause"
            onClick={() => runAction('Torrent stopped', () => api.pauseTorrents([ctxMenu.torrent.hash]))}
          />
          <CtxItem
            icon={<Zap className="w-3.5 h-3.5" />}
            label={ctxMenu.torrent.force_start ? 'Disable Force Start' : 'Force Start'}
            onClick={() =>
              runAction('Updated force start', () =>
                api.setForceStart([ctxMenu.torrent.hash], !ctxMenu.torrent.force_start)
              )
            }
          />
          <div className="my-1 h-px bg-outline-variant/60" />
          <CtxItem
            icon={<Folder className="w-3.5 h-3.5" />}
            label="Set Category…"
            onClick={() => setCategoryModalTarget([ctxMenu.torrent.hash])}
          />
          <CtxItem
            icon={<Tag className="w-3.5 h-3.5" />}
            label="Add Tag…"
            onClick={() => setTagModalTarget([ctxMenu.torrent.hash])}
          />
          <CtxItem
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            label="Force Recheck"
            onClick={() => runAction('Recheck started', () => api.recheckTorrents([ctxMenu.torrent.hash]))}
          />
          <CtxItem
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            label="Force Reannounce"
            onClick={() => runAction('Reannounced to trackers', () => api.reannounceTorrents([ctxMenu.torrent.hash]))}
          />
          <CtxItem
            icon={<Copy className="w-3.5 h-3.5" />}
            label="Copy Info Hash"
            onClick={() => {
              navigator.clipboard?.writeText(ctxMenu.torrent.hash);
              notify('Info hash copied to clipboard');
            }}
          />
          <div className="my-1 h-px bg-outline-variant/60" />
          <CtxItem
            icon={<Trash2 className="w-3.5 h-3.5" />}
            label="Delete Torrent…"
            danger
            onClick={() => setDeleteTarget([ctxMenu.torrent.hash])}
          />
        </div>
      )}

      <M3Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteFiles(false);
        }}
        title={`Remove ${deleteTarget?.length ?? 0} torrent${(deleteTarget?.length ?? 0) > 1 ? 's' : ''}?`}
        subtitle="This action removes the torrent from qBittorrent."
        footer={
          <>
            <M3Button
              variant="text"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteFiles(false);
              }}
            >
              Cancel
            </M3Button>
            <M3Button variant="danger" icon={<Trash2 className="w-4 h-4" />} onClick={confirmDelete}>
              {deleteFiles ? 'Delete with Files' : 'Remove Torrent'}
            </M3Button>
          </>
        }
      >
        <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-error-container/50 border border-error/25 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={deleteFiles}
            onChange={(e) => setDeleteFiles(e.target.checked)}
            className="mt-0.5 accent-error h-4 w-4 rounded"
          />
          <div>
            <div className="text-sm font-medium text-on-surface">Also permanently delete files on disk</div>
            <div className="text-xs text-on-surface-variant mt-0.5">
              Downloaded data in the save path cannot be recovered once deleted.
            </div>
          </div>
        </label>
      </M3Dialog>

      <M3Dialog
        open={Boolean(categoryModalTarget)}
        onClose={() => setCategoryModalTarget(null)}
        title="Assign Category"
        subtitle={`Choose a category for ${categoryModalTarget?.length ?? 0} torrent(s)`}
      >
        <div className="space-y-1.5">
          <button
            onClick={() => {
              const target = categoryModalTarget!;
              setCategoryModalTarget(null);
              runAction('Cleared category', () => api.setTorrentCategory(target, ''));
            }}
            className="m3-state w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-surface-low hover:bg-surface-high text-sm text-on-surface-variant italic cursor-pointer"
          >
            <span>No category (clear)</span>
          </button>
          {Object.values(categories).map((cat) => (
            <button
              key={cat.name}
              onClick={() => {
                const target = categoryModalTarget!;
                setCategoryModalTarget(null);
                runAction(`Category set to "${cat.name}"`, () =>
                  api.setTorrentCategory(target, cat.name)
                );
              }}
              className="m3-state w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-surface-low hover:bg-surface-high text-left cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium text-on-surface">{cat.name}</div>
                <div className="text-[11px] font-mono text-on-surface-variant">{cat.savePath || 'Default path'}</div>
              </div>
              <Folder className="w-4 h-4 text-primary" />
            </button>
          ))}
        </div>
      </M3Dialog>

      <M3Dialog
        open={Boolean(tagModalTarget)}
        onClose={() => setTagModalTarget(null)}
        title="Add Tags"
        subtitle={`Apply tags to ${tagModalTarget?.length ?? 0} torrent(s)`}
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              placeholder="New tag name…"
              className="flex-1 h-10 px-3.5 rounded-2xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTagInput.trim() && tagModalTarget) {
                  const tg = newTagInput.trim();
                  const target = tagModalTarget;
                  setNewTagInput('');
                  setTagModalTarget(null);
                  runAction(`Added tag #${tg}`, () => api.addTorrentTags(target, [tg]));
                }
              }}
            />
            <M3Button
              variant="filled"
              disabled={!newTagInput.trim()}
              onClick={() => {
                if (!newTagInput.trim() || !tagModalTarget) return;
                const tg = newTagInput.trim();
                const target = tagModalTarget;
                setNewTagInput('');
                setTagModalTarget(null);
                runAction(`Added tag #${tg}`, () => api.addTorrentTags(target, [tg]));
              }}
            >
              Apply
            </M3Button>
          </div>
          {tags.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
                Existing Tags
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tg) => (
                  <button
                    key={tg}
                    onClick={() => {
                      const target = tagModalTarget!;
                      setTagModalTarget(null);
                      runAction(`Added tag #${tg}`, () => api.addTorrentTags(target, [tg]));
                    }}
                    className="m3-state px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant hover:bg-primary-container hover:text-on-primary-container text-xs font-medium cursor-pointer"
                  >
                    #{tg}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </M3Dialog>
    </div>
  );
};

const CtxItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}> = ({ icon, label, danger, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition cursor-pointer ${
      danger
        ? 'text-error hover:bg-error-container'
        : 'text-on-surface hover:bg-surface-high'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const TorrentCard: React.FC<{
  torrent: Torrent;
  selected: boolean;
  inspected: boolean;
  onSelect: () => void;
  onInspect: () => void;
  onToggleRun: () => void;
  onDelete: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}> = ({ torrent: t, selected, inspected, onSelect, onInspect, onToggleRun, onDelete, onContextMenu }) => {
  const meta = getStateMeta(t.state);
  const tTags = parseTags(t.tags);

  return (
    <div
      onClick={onInspect}
      onContextMenu={onContextMenu}
      className={`m3-state rounded-3xl p-4 border cursor-pointer m3-elev-1 ${
        inspected
          ? 'bg-primary-container/30 border-primary/50'
          : selected
            ? 'bg-secondary-container/45 border-primary/35'
            : 'bg-surface-container border-outline-variant hover:bg-surface-high/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="mt-0.5 text-on-surface-variant hover:text-primary cursor-pointer shrink-0"
          >
            {selected ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 opacity-50" />}
          </button>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold text-on-surface leading-snug line-clamp-2" title={t.name}>
              {t.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <StateBadge state={t.state} compact />
              {t.category && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant font-medium">
                  <Folder className="w-2.5 h-2.5" /> {t.category}
                </span>
              )}
              {tTags.slice(0, 2).map((tg) => (
                <span
                  key={tg}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-primary-container/45 text-on-primary-container"
                >
                  #{tg}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <M3IconButton size="sm" onClick={onToggleRun} title={meta.isStopped ? 'Start' : 'Stop'}>
            {meta.isStopped ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </M3IconButton>
          <M3IconButton size="sm" variant="danger" onClick={onDelete} title="Delete">
            <Trash2 className="w-3.5 h-3.5" />
          </M3IconButton>
        </div>
      </div>

      <div className="mt-3.5">
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
          <span className="font-semibold text-on-surface">
            {(t.progress * 100).toFixed(t.progress >= 1 ? 0 : 1)}%
          </span>
          <span className="text-on-surface-variant">
            {formatBytes(t.downloaded, 1)} / {formatBytes(t.size, 1)}
          </span>
        </div>
        <M3Progress value={t.progress} tone={meta.tone} height="sm" />
      </div>

      <div className="mt-3 pt-2.5 border-t border-outline-variant/60 flex items-center justify-between text-[11px] font-mono tabular-nums">
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-0.5 ${t.dlspeed > 0 ? 'text-dl font-medium' : 'text-on-surface-variant/60'}`}>
            <ArrowDown className="w-3 h-3" />
            {formatSpeed(t.dlspeed)}
          </span>
          <span className={`inline-flex items-center gap-0.5 ${t.upspeed > 0 ? 'text-ul font-medium' : 'text-on-surface-variant/60'}`}>
            <ArrowUp className="w-3 h-3" />
            {formatSpeed(t.upspeed)}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-on-surface-variant">
          <span>ETA {formatEta(t.eta)}</span>
          <span>R {t.ratio.toFixed(2)}</span>
          <span className="hidden sm:inline" title={`Added ${formatDate(t.added_on)}`}>
            {t.num_seeds}/{t.num_leechs}
          </span>
        </div>
      </div>
    </div>
  );
};
