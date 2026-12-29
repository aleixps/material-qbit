import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  File,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  Info,
  Link2,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type {
  FilePriority,
  TorrentFile,
  TorrentPeer,
  TorrentProperties,
  TorrentTracker,
} from '../types/qbit';
import {
  buildFileTree,
  formatBytes,
  formatDate,
  formatDuration,
  formatEta,
  formatSpeed,
  getStateMeta,
  parseTags,
  type FileTreeNode,
} from '../utils/format';
import { M3Button, M3IconButton, M3Progress, M3Switch, StateBadge } from './ui/M3';

type InspectorTab = 'overview' | 'files' | 'trackers' | 'peers';

const PRIORITY_OPTIONS: Array<{ value: FilePriority; label: string }> = [
  { value: 0, label: 'Skip' },
  { value: 1, label: 'Normal' },
  { value: 6, label: 'High' },
  { value: 7, label: 'Maximum' },
];

export const TorrentInspector: React.FC = () => {
  const {
    api,
    torrentsMap,
    torrentSpeedHistory,
    categories,
    tags,
    inspectedHash,
    setInspectedHash,
    refreshNow,
    notify,
  } = useQbit();

  const torrent = inspectedHash ? torrentsMap[inspectedHash] : undefined;

  const [tab, setTab] = useState<InspectorTab>('overview');
  const [propsData, setPropsData] = useState<TorrentProperties | null>(null);
  const [files, setFiles] = useState<TorrentFile[]>([]);
  const [trackers, setTrackers] = useState<TorrentTracker[]>([]);
  const [peers, setPeers] = useState<TorrentPeer[]>([]);
  const [collapsedDirs, setCollapsedDirs] = useState<Set<string>>(new Set());

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [editingPath, setEditingPath] = useState(false);
  const [pathDraft, setPathDraft] = useState('');
  const [newTrackerUrl, setNewTrackerUrl] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  const fetchTabDetails = useCallback(async () => {
    if (!inspectedHash) return;
    try {
      if (tab === 'overview') {
        const p = await api.getTorrentProperties(inspectedHash);
        setPropsData(p);
      } else if (tab === 'files') {
        const f = await api.getTorrentFiles(inspectedHash);
        setFiles(f);
      } else if (tab === 'trackers') {
        const tr = await api.getTorrentTrackers(inspectedHash);
        setTrackers(tr);
      } else if (tab === 'peers') {
        const pr = await api.getTorrentPeers(inspectedHash);
        setPeers(pr);
      }
    } catch {
      // ignore transient errors during polling
    }
  }, [api, inspectedHash, tab]);

  useEffect(() => {
    if (!inspectedHash) return;
    setEditingName(false);
    setEditingPath(false);
    setCollapsedDirs(new Set());
  }, [inspectedHash]);

  useEffect(() => {
    if (!inspectedHash) return;
    fetchTabDetails();
    const id = setInterval(() => {
      if (!document.hidden) fetchTabDetails();
    }, 2000);
    return () => clearInterval(id);
  }, [inspectedHash, fetchTabDetails]);

  useEffect(() => {
    if (!inspectedHash) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedHash(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedHash, setInspectedHash]);

  const fileTree = useMemo(() => buildFileTree(files), [files]);
  const sparkPoints = inspectedHash ? torrentSpeedHistory[inspectedHash] ?? [] : [];

  if (!torrent || !inspectedHash) return null;

  const meta = getStateMeta(torrent.state);
  const torrentTags = parseTags(torrent.tags);

  const runAction = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await refreshNow();
      await fetchTabDetails();
      notify(msg, 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Operation failed', 'error');
    }
  };

  const handlePriorityChange = async (ids: number[], prio: FilePriority) => {
    await runAction('Updated file priority', () =>
      api.setFilePriority(inspectedHash, ids, prio)
    );
  };

  const toggleDir = (id: string) => {
    setCollapsedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderTree = (nodes: FileTreeNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      const collapsed = collapsedDirs.has(node.id);
      return (
        <React.Fragment key={node.id}>
          <div
            style={{ paddingLeft: `${12 + depth * 18}px` }}
            className="flex items-center gap-2 pr-3 py-2 hover:bg-surface-high/60 border-b border-outline-variant/40 text-xs"
          >
            {node.isFolder ? (
              <button
                onClick={() => toggleDir(node.id)}
                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                {collapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                )}
                {collapsed ? (
                  <Folder className="w-3.5 h-3.5 text-primary shrink-0" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                )}
                <span className="font-medium text-on-surface truncate" title={node.name}>
                  {node.name}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0 flex-1 pl-4">
                <File className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                <span
                  className={`truncate ${node.priority === 0 ? 'line-through text-on-surface-variant/60' : 'text-on-surface'}`}
                  title={node.name}
                >
                  {node.name}
                </span>
              </div>
            )}

            <span className="font-mono tabular-nums text-[11px] text-on-surface-variant shrink-0 w-16 text-right">
              {formatBytes(node.size, 1)}
            </span>

            <div className="w-16 shrink-0 hidden sm:block">
              <div className="text-[10px] font-mono tabular-nums text-right text-on-surface-variant mb-0.5">
                {(node.progress * 100).toFixed(0)}%
              </div>
              <M3Progress
                value={node.progress}
                tone={node.priority === 0 ? 'neutral' : node.progress >= 1 ? 'ul' : 'dl'}
                height="xs"
              />
            </div>

            <select
              value={node.priority === -1 ? '' : String(node.priority)}
              onChange={(e) => {
                const v = Number(e.target.value) as FilePriority;
                handlePriorityChange(node.fileIndexes, v);
              }}
              className="h-7 px-2 rounded-lg bg-surface-low border border-outline-variant text-[11px] text-on-surface shrink-0 cursor-pointer focus:outline-none focus:border-primary"
            >
              {node.priority === -1 && <option value="">Mixed</option>}
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {node.isFolder && !collapsed && renderTree(node.children, depth + 1)}
        </React.Fragment>
      );
    });

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setInspectedHash(null);
      }}
    >
      <div className="animate-drawer-in w-full max-w-[580px] h-full bg-surface-container border-l border-outline-variant flex flex-col m3-elev-3">
        <div className="px-5 pt-4 pb-3 border-b border-outline-variant bg-surface-low/70">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    autoFocus
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && nameDraft.trim()) {
                        setEditingName(false);
                        runAction('Torrent renamed', () =>
                          api.renameTorrent(torrent.hash, nameDraft.trim())
                        );
                      } else if (e.key === 'Escape') {
                        setEditingName(false);
                      }
                    }}
                    className="flex-1 h-8 px-2.5 rounded-xl bg-surface-container border border-primary text-sm text-on-surface focus:outline-none"
                  />
                  <M3IconButton
                    size="sm"
                    variant="filled"
                    onClick={() => {
                      if (!nameDraft.trim()) return;
                      setEditingName(false);
                      runAction('Torrent renamed', () =>
                        api.renameTorrent(torrent.hash, nameDraft.trim())
                      );
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </M3IconButton>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 group">
                  <h2 className="text-[15px] font-semibold text-on-surface leading-snug line-clamp-2">
                    {torrent.name}
                  </h2>
                  <button
                    onClick={() => {
                      setNameDraft(torrent.name);
                      setEditingName(true);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-high transition cursor-pointer shrink-0"
                    title="Rename torrent"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <StateBadge state={torrent.state} />
                <span className="text-xs font-mono tabular-nums text-on-surface-variant">
                  {formatBytes(torrent.size, 2)}
                </span>
                <span className="text-xs font-mono tabular-nums text-on-surface-variant">
                  · {(torrent.progress * 100).toFixed(1)}%
                </span>
                {torrent.eta > 0 && torrent.eta < 8640000 && (
                  <span className="text-xs font-mono tabular-nums text-on-surface-variant">
                    · ETA {formatEta(torrent.eta)}
                  </span>
                )}
              </div>
            </div>

            <M3IconButton onClick={() => setInspectedHash(null)} aria-label="Close inspector">
              <X className="w-4 h-4" />
            </M3IconButton>
          </div>

          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-0.5">
            {meta.isStopped ? (
              <M3Button
                variant="filled"
                size="sm"
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() => runAction('Torrent started', () => api.resumeTorrents([torrent.hash]))}
              >
                Start
              </M3Button>
            ) : (
              <M3Button
                variant="tonal"
                size="sm"
                icon={<Pause className="w-3.5 h-3.5" />}
                onClick={() => runAction('Torrent stopped', () => api.pauseTorrents([torrent.hash]))}
              >
                Stop
              </M3Button>
            )}

            <M3Button
              variant={torrent.force_start ? 'filled' : 'outlined'}
              size="sm"
              icon={<Zap className="w-3.5 h-3.5" />}
              onClick={() =>
                runAction(
                  torrent.force_start ? 'Force start disabled' : 'Force start enabled',
                  () => api.setForceStart([torrent.hash], !torrent.force_start)
                )
              }
            >
              Force
            </M3Button>

            <M3Button
              variant="outlined"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => runAction('Recheck started', () => api.recheckTorrents([torrent.hash]))}
            >
              Recheck
            </M3Button>

            <M3Button
              variant="outlined"
              size="sm"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() =>
                runAction('Reannounced to trackers', () => api.reannounceTorrents([torrent.hash]))
              }
            >
              Announce
            </M3Button>

            <M3Button
              variant="outlined"
              size="sm"
              icon={<Link2 className="w-3.5 h-3.5" />}
              onClick={() => {
                const magnet =
                  torrent.magnet_uri ||
                  `magnet:?xt=urn:btih:${torrent.hash}&dn=${encodeURIComponent(torrent.name)}`;
                navigator.clipboard?.writeText(magnet);
                notify('Magnet URI copied to clipboard');
              }}
            >
              Magnet
            </M3Button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1 p-1 rounded-full bg-surface-container border border-outline-variant">
            {(
              [
                { id: 'overview', label: 'Overview', icon: <Info className="w-3.5 h-3.5" /> },
                { id: 'files', label: 'Files', icon: <Folder className="w-3.5 h-3.5" /> },
                { id: 'trackers', label: 'Trackers', icon: <Radio className="w-3.5 h-3.5" /> },
                { id: 'peers', label: 'Peers', icon: <Users className="w-3.5 h-3.5" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`m3-state h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === item.id
                    ? 'bg-primary-container text-on-primary-container font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === 'overview' && (
            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-surface-low border border-outline-variant p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1 text-dl font-semibold">
                      <ArrowDown className="w-3.5 h-3.5" />
                      {formatSpeed(torrent.dlspeed)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ul font-semibold">
                      <ArrowUp className="w-3.5 h-3.5" />
                      {formatSpeed(torrent.upspeed)}
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-on-surface-variant">
                    {formatBytes(torrent.downloaded, 2)} / {formatBytes(torrent.size, 2)}
                  </span>
                </div>
                <M3Progress value={torrent.progress} tone={meta.tone} height="md" />
                {sparkPoints.length >= 2 && <MiniSparkline points={sparkPoints} />}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <StatCard label="Share Ratio" value={torrent.ratio.toFixed(2)} />
                <StatCard label="Uploaded" value={formatBytes(torrent.uploaded, 2)} />
                <StatCard
                  label="Seeds / Peers"
                  value={`${torrent.num_seeds} (${torrent.num_complete}) / ${torrent.num_leechs}`}
                />
                <StatCard
                  label="Pieces"
                  value={
                    propsData
                      ? `${propsData.pieces_have}/${propsData.pieces_num} (${formatBytes(propsData.piece_size, 0)})`
                      : '—'
                  }
                />
                <StatCard
                  label="Active / Seeding"
                  value={`${formatDuration(torrent.time_active)} / ${formatDuration(torrent.seeding_time ?? 0)}`}
                />
                <StatCard label="Added On" value={formatDate(torrent.added_on)} />
              </div>

              <div className="rounded-2xl bg-surface-low border border-outline-variant p-4 space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5" /> Save Path
                    </span>
                    {!editingPath && (
                      <button
                        onClick={() => {
                          setPathDraft(torrent.save_path);
                          setEditingPath(true);
                        }}
                        className="text-[11px] text-primary hover:underline cursor-pointer"
                      >
                        Move location
                      </button>
                    )}
                  </div>
                  {editingPath ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={pathDraft}
                        onChange={(e) => setPathDraft(e.target.value)}
                        className="flex-1 h-8 px-2.5 rounded-xl bg-surface-container border border-primary text-xs font-mono text-on-surface focus:outline-none"
                      />
                      <M3Button
                        size="sm"
                        variant="filled"
                        onClick={() => {
                          if (!pathDraft.trim()) return;
                          setEditingPath(false);
                          runAction('Save path updated', () =>
                            api.setTorrentLocation([torrent.hash], pathDraft.trim())
                          );
                        }}
                      >
                        Save
                      </M3Button>
                      <M3Button size="sm" variant="text" onClick={() => setEditingPath(false)}>
                        Cancel
                      </M3Button>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-on-surface break-all bg-surface-container px-3 py-2 rounded-xl border border-outline-variant/60">
                      {torrent.save_path}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                      Category
                    </label>
                    <select
                      value={torrent.category}
                      onChange={(e) =>
                        runAction('Category updated', () =>
                          api.setTorrentCategory([torrent.hash], e.target.value)
                        )
                      }
                      className="w-full h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="">Uncategorized</option>
                      {Object.keys(categories).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                      Info Hash
                    </label>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(torrent.hash);
                        notify('Info hash copied');
                      }}
                      className="w-full h-9 px-3 rounded-xl bg-surface-container border border-outline-variant hover:bg-surface-high text-xs font-mono text-on-surface-variant flex items-center justify-between gap-2 cursor-pointer"
                      title="Click to copy hash"
                    >
                      <span className="truncate">{torrent.hash}</span>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                    Tags
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {torrentTags.map((tg) => (
                      <span
                        key={tg}
                        className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-medium"
                      >
                        #{tg}
                        <button
                          onClick={() =>
                            runAction(`Removed tag #${tg}`, () =>
                              api.removeTorrentTags([torrent.hash], [tg])
                            )
                          }
                          className="p-0.5 rounded-full hover:bg-black/15 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <div className="inline-flex items-center gap-1">
                      <input
                        list="inspector-tags-list"
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && tagDraft.trim()) {
                            const val = tagDraft.trim();
                            setTagDraft('');
                            runAction(`Added tag #${val}`, () =>
                              api.addTorrentTags([torrent.hash], [val])
                            );
                          }
                        }}
                        placeholder="+ Add tag…"
                        className="h-7 w-28 px-2.5 rounded-full bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                      />
                      <datalist id="inspector-tags-list">
                        {tags.map((tg) => (
                          <option key={tg} value={tg} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-surface-low border border-outline-variant divide-y divide-outline-variant/60">
                <ToggleLine
                  label="Sequential Download"
                  desc="Download pieces strictly in order"
                  checked={torrent.seq_dl}
                  onChange={() =>
                    runAction('Toggled sequential download', () =>
                      api.toggleSequentialDownload([torrent.hash])
                    )
                  }
                />
                <ToggleLine
                  label="First & Last Piece Priority"
                  desc="Prioritize start/end pieces for media preview"
                  checked={torrent.f_l_piece_prio}
                  onChange={() =>
                    runAction('Toggled first/last piece priority', () =>
                      api.toggleFirstLastPiecePrio([torrent.hash])
                    )
                  }
                />
                <ToggleLine
                  label="Automatic Torrent Management"
                  desc="Move files automatically when category changes"
                  checked={torrent.auto_tmm}
                  onChange={(v) =>
                    runAction(`Auto TMM ${v ? 'enabled' : 'disabled'}`, () =>
                      api.setAutoManagement([torrent.hash], v)
                    )
                  }
                />
              </div>
            </div>
          )}

          {tab === 'files' && (
            <div>
              <div className="px-4 py-2.5 bg-surface-low/60 border-b border-outline-variant flex items-center justify-between text-xs text-on-surface-variant">
                <span>{files.length} file{files.length === 1 ? '' : 's'}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handlePriorityChange(files.map((f) => f.index), 1)}
                    className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-high text-on-surface text-[11px] cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    onClick={() => handlePriorityChange(files.map((f) => f.index), 0)}
                    className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-high text-on-surface text-[11px] cursor-pointer"
                  >
                    Skip All
                  </button>
                </div>
              </div>
              {fileTree.length === 0 ? (
                <div className="p-8 text-center text-xs text-on-surface-variant">
                  No file list available yet (metadata may still be downloading).
                </div>
              ) : (
                <div>{renderTree(fileTree)}</div>
              )}
            </div>
          )}

          {tab === 'trackers' && (
            <div className="p-4 space-y-3">
              <div className="flex gap-2">
                <input
                  value={newTrackerUrl}
                  onChange={(e) => setNewTrackerUrl(e.target.value)}
                  placeholder="Add tracker URL (udp:// or https://)…"
                  className="flex-1 h-9 px-3.5 rounded-full bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTrackerUrl.trim()) {
                      const url = newTrackerUrl.trim();
                      setNewTrackerUrl('');
                      runAction('Tracker added', () =>
                        api.addTorrentTrackers(torrent.hash, [url])
                      );
                    }
                  }}
                />
                <M3Button
                  variant="filled"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  disabled={!newTrackerUrl.trim()}
                  onClick={() => {
                    const url = newTrackerUrl.trim();
                    setNewTrackerUrl('');
                    runAction('Tracker added', () =>
                      api.addTorrentTrackers(torrent.hash, [url])
                    );
                  }}
                >
                  Add
                </M3Button>
              </div>

              <div className="space-y-2">
                {trackers.map((tr) => {
                  const statusLabel =
                    tr.status === 2
                      ? 'Working'
                      : tr.status === 3
                        ? 'Updating'
                        : tr.status === 4
                          ? 'Error'
                          : tr.status === 0
                            ? 'Disabled'
                            : 'Idle';
                  const statusTone =
                    tr.status === 2
                      ? 'bg-dl-container text-dl'
                      : tr.status === 4
                        ? 'bg-error-container text-error'
                        : 'bg-surface-high text-on-surface-variant';
                  const removable = !tr.url.startsWith('**');

                  return (
                    <div
                      key={`${tr.tier}-${tr.url}`}
                      className="rounded-2xl bg-surface-low border border-outline-variant p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                            <span className="font-mono text-on-surface break-all">{tr.url}</span>
                          </div>
                          {tr.msg && (
                            <div className="text-[11px] text-on-surface-variant mt-1">{tr.msg}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusTone}`}>
                            {statusLabel}
                          </span>
                          {removable && (
                            <M3IconButton
                              size="sm"
                              variant="danger"
                              title="Remove tracker"
                              onClick={() =>
                                runAction('Tracker removed', () =>
                                  api.removeTorrentTrackers(torrent.hash, [tr.url])
                                )
                              }
                            >
                              <Trash2 className="w-3 h-3" />
                            </M3IconButton>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-[11px] font-mono tabular-nums text-on-surface-variant">
                        <span>Tier {tr.tier}</span>
                        <span>Seeds {tr.num_seeds >= 0 ? tr.num_seeds : '—'}</span>
                        <span>Peers {tr.num_peers >= 0 ? tr.num_peers : '—'}</span>
                        <span>Leeches {tr.num_leeches >= 0 ? tr.num_leeches : '—'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'peers' && (
            <div className="p-4">
              {peers.length === 0 ? (
                <div className="rounded-2xl bg-surface-low border border-outline-variant p-8 text-center text-xs text-on-surface-variant">
                  No active peer connections for this torrent right now.
                </div>
              ) : (
                <div className="space-y-2">
                  {peers.map((p) => (
                    <div
                      key={`${p.ip}:${p.port}`}
                      className="rounded-2xl bg-surface-low border border-outline-variant p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded-md bg-surface-high font-mono text-[10px] font-semibold text-on-surface">
                            {p.country_code || '??'}
                          </span>
                          <span className="font-mono text-on-surface truncate">
                            {p.ip}:{p.port}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                            {p.connection}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-on-surface-variant shrink-0">
                          {(p.progress * 100).toFixed(0)}%
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-on-surface-variant">
                        <span className="truncate">{p.client || 'Unknown client'}</span>
                        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                          <span className={p.dl_speed > 0 ? 'text-dl' : 'opacity-50'}>
                            ↓ {formatSpeed(p.dl_speed)}
                          </span>
                          <span className={p.up_speed > 0 ? 'text-ul' : 'opacity-50'}>
                            ↑ {formatSpeed(p.up_speed)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-2xl bg-surface-low border border-outline-variant/70 px-3 py-2.5">
    <div className="text-[11px] text-on-surface-variant">{label}</div>
    <div className="mt-0.5 text-xs font-semibold font-mono tabular-nums text-on-surface truncate" title={value}>
      {value}
    </div>
  </div>
);

const ToggleLine: React.FC<{
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 px-4 py-3">
    <div>
      <div className="text-xs font-medium text-on-surface">{label}</div>
      <div className="text-[11px] text-on-surface-variant">{desc}</div>
    </div>
    <M3Switch checked={checked} onChange={onChange} label={label} />
  </div>
);

const MiniSparkline: React.FC<{ points: Array<{ dl: number; ul: number }> }> = ({ points }) => {
  const w = 460;
  const h = 48;
  const max = Math.max(1024 * 50, ...points.map((p) => Math.max(p.dl, p.ul))) * 1.15;

  const pathFor = (key: 'dl' | 'ul') =>
    points
      .map((p, i) => {
        const x = (i / Math.max(1, points.length - 1)) * w;
        const y = h - 4 - (p[key] / max) * (h - 8);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-11 mt-3">
      <path d={pathFor('ul')} fill="none" stroke="var(--md-ul)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
      <path d={pathFor('dl')} fill="none" stroke="var(--md-dl)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};
