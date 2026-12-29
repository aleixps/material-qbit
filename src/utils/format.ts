import type { Torrent, TorrentFile, TorrentState, StatusFilter } from '../types/qbit';

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes < 1) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
  const i = Math.max(0, Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1));
  const val = bytes / Math.pow(k, i);
  const d = i === 0 ? 0 : val >= 100 ? 1 : decimals;
  return `${val.toFixed(d)} ${sizes[i]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0 B/s';
  return `${formatBytes(bytesPerSec, 1)}/s`;
}

export function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds >= 8640000) return '∞';
  if (seconds === 0) return '—';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatDate(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return '—';
  const d = new Date(unixSeconds * 1000);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return '—';
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - unixSeconds));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(unixSeconds);
}

export function extractTrackerHost(trackerUrl: string): string {
  if (!trackerUrl) return 'No tracker';
  try {
    const u = new URL(trackerUrl);
    return u.hostname;
  } catch {
    return trackerUrl.replace(/^[a-z]+:\/\//i, '').split('/')[0] || 'Unknown';
  }
}

export function parseTags(tagsStr: string): string[] {
  if (!tagsStr) return [];
  return tagsStr
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

export interface StateMeta {
  label: string;
  shortLabel: string;
  tone: 'dl' | 'ul' | 'primary' | 'warn' | 'error' | 'neutral';
  isStopped: boolean;
  isDownloading: boolean;
  isSeeding: boolean;
  isActive: boolean;
  isStalled: boolean;
  isErrored: boolean;
}

export function getStateMeta(state: TorrentState): StateMeta {
  switch (state) {
    case 'downloading':
    case 'forcedDL':
      return {
        label: state === 'forcedDL' ? 'Forced DL' : 'Downloading',
        shortLabel: state === 'forcedDL' ? 'Forced' : 'Downloading',
        tone: 'dl',
        isStopped: false,
        isDownloading: true,
        isSeeding: false,
        isActive: true,
        isStalled: false,
        isErrored: false,
      };
    case 'metaDL':
      return {
        label: 'Fetching Metadata',
        shortLabel: 'Metadata',
        tone: 'primary',
        isStopped: false,
        isDownloading: true,
        isSeeding: false,
        isActive: true,
        isStalled: false,
        isErrored: false,
      };
    case 'stalledDL':
      return {
        label: 'Stalled DL',
        shortLabel: 'Stalled',
        tone: 'warn',
        isStopped: false,
        isDownloading: true,
        isSeeding: false,
        isActive: false,
        isStalled: true,
        isErrored: false,
      };
    case 'uploading':
    case 'forcedUP':
      return {
        label: state === 'forcedUP' ? 'Forced Seed' : 'Seeding',
        shortLabel: 'Seeding',
        tone: 'ul',
        isStopped: false,
        isDownloading: false,
        isSeeding: true,
        isActive: true,
        isStalled: false,
        isErrored: false,
      };
    case 'stalledUP':
      return {
        label: 'Seeding (Idle)',
        shortLabel: 'Seeding',
        tone: 'ul',
        isStopped: false,
        isDownloading: false,
        isSeeding: true,
        isActive: false,
        isStalled: true,
        isErrored: false,
      };
    case 'pausedDL':
    case 'stoppedDL':
      return {
        label: 'Stopped',
        shortLabel: 'Stopped',
        tone: 'neutral',
        isStopped: true,
        isDownloading: false,
        isSeeding: false,
        isActive: false,
        isStalled: false,
        isErrored: false,
      };
    case 'pausedUP':
    case 'stoppedUP':
      return {
        label: 'Completed',
        shortLabel: 'Completed',
        tone: 'neutral',
        isStopped: true,
        isDownloading: false,
        isSeeding: false,
        isActive: false,
        isStalled: false,
        isErrored: false,
      };
    case 'queuedDL':
    case 'queuedUP':
      return {
        label: 'Queued',
        shortLabel: 'Queued',
        tone: 'neutral',
        isStopped: false,
        isDownloading: state === 'queuedDL',
        isSeeding: state === 'queuedUP',
        isActive: false,
        isStalled: false,
        isErrored: false,
      };
    case 'checkingDL':
    case 'checkingUP':
    case 'checkingResumeData':
    case 'allocating':
    case 'moving':
      return {
        label: state === 'moving' ? 'Moving' : 'Checking',
        shortLabel: state === 'moving' ? 'Moving' : 'Checking',
        tone: 'primary',
        isStopped: false,
        isDownloading: false,
        isSeeding: false,
        isActive: true,
        isStalled: false,
        isErrored: false,
      };
    case 'error':
    case 'missingFiles':
      return {
        label: state === 'missingFiles' ? 'Missing Files' : 'Error',
        shortLabel: 'Error',
        tone: 'error',
        isStopped: false,
        isDownloading: false,
        isSeeding: false,
        isActive: false,
        isStalled: false,
        isErrored: true,
      };
    default:
      return {
        label: 'Unknown',
        shortLabel: 'Unknown',
        tone: 'neutral',
        isStopped: false,
        isDownloading: false,
        isSeeding: false,
        isActive: false,
        isStalled: false,
        isErrored: false,
      };
  }
}

export function matchesStatusFilter(t: Torrent, filter: StatusFilter): boolean {
  const meta = getStateMeta(t.state);
  switch (filter) {
    case 'all':
      return true;
    case 'downloading':
      return meta.isDownloading || t.state === 'pausedDL' || t.state === 'stoppedDL';
    case 'seeding':
      return meta.isSeeding;
    case 'completed':
      return t.progress >= 1;
    case 'stopped':
      return meta.isStopped;
    case 'active':
      return t.dlspeed > 0 || t.upspeed > 0;
    case 'inactive':
      return t.dlspeed === 0 && t.upspeed === 0;
    case 'stalled':
      return meta.isStalled;
    case 'errored':
      return meta.isErrored;
    default:
      return true;
  }
}

export interface FileTreeNode {
  id: string;
  name: string;
  path: string;
  isFolder: boolean;
  size: number;
  progress: number;
  priority: number; // -1 for mixed in folder
  fileIndex?: number;
  fileIndexes: number[];
  children: FileTreeNode[];
}

export function buildFileTree(files: TorrentFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  const folderMap = new Map<string, FileTreeNode>();

  for (const file of files) {
    const parts = file.name.replace(/\\/g, '/').split('/').filter(Boolean);
    let currentChildren = root;
    let currentPath = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      currentPath = currentPath ? `${currentPath}/${part}` : part;

      if (isLast) {
        currentChildren.push({
          id: `file-${file.index}`,
          name: part,
          path: currentPath,
          isFolder: false,
          size: file.size,
          progress: file.progress,
          priority: file.priority,
          fileIndex: file.index,
          fileIndexes: [file.index],
          children: [],
        });
      } else {
        let folder = folderMap.get(currentPath);
        if (!folder) {
          folder = {
            id: `dir-${currentPath}`,
            name: part,
            path: currentPath,
            isFolder: true,
            size: 0,
            progress: 0,
            priority: -1,
            fileIndexes: [],
            children: [],
          };
          folderMap.set(currentPath, folder);
          currentChildren.push(folder);
        }
        currentChildren = folder.children;
      }
    }
  }

  function finalize(nodes: FileTreeNode[]): void {
    nodes.sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });

    for (const node of nodes) {
      if (node.isFolder) {
        finalize(node.children);
        let totalSize = 0;
        let downloaded = 0;
        const prios = new Set<number>();
        const indexes: number[] = [];

        for (const child of node.children) {
          totalSize += child.size;
          downloaded += child.size * child.progress;
          prios.add(child.priority);
          indexes.push(...child.fileIndexes);
        }

        node.size = totalSize;
        node.progress = totalSize > 0 ? downloaded / totalSize : 0;
        node.priority = prios.size === 1 ? Array.from(prios)[0] : -1;
        node.fileIndexes = indexes;
      }
    }
  }

  finalize(root);
  return root;
}
