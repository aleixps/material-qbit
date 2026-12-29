import type {
  AddTorrentOptions,
  AppPreferences,
  Category,
  FilePriority,
  MainData,
  SearchPlugin,
  SearchResult,
  SearchStatus,
  ServerState,
  Torrent,
  TorrentFile,
  TorrentPeer,
  TorrentProperties,
  TorrentTracker,
} from '../types/qbit';

export interface QbitApi {
  readonly isMock: boolean;
  login(username: string, password: string): Promise<boolean>;
  logout(): Promise<void>;
  getVersion(): Promise<{ appVersion: string; apiVersion: string }>;
  getMainData(rid: number): Promise<MainData>;

  // Torrent actions
  pauseTorrents(hashes: string[]): Promise<void>;
  resumeTorrents(hashes: string[]): Promise<void>;
  deleteTorrents(hashes: string[], deleteFiles: boolean): Promise<void>;
  recheckTorrents(hashes: string[]): Promise<void>;
  reannounceTorrents(hashes: string[]): Promise<void>;
  setForceStart(hashes: string[], value: boolean): Promise<void>;
  toggleSequentialDownload(hashes: string[]): Promise<void>;
  toggleFirstLastPiecePrio(hashes: string[]): Promise<void>;
  setAutoManagement(hashes: string[], enable: boolean): Promise<void>;
  setTorrentCategory(hashes: string[], category: string): Promise<void>;
  addTorrentTags(hashes: string[], tags: string[]): Promise<void>;
  removeTorrentTags(hashes: string[], tags: string[]): Promise<void>;
  renameTorrent(hash: string, name: string): Promise<void>;
  setTorrentLocation(hashes: string[], location: string): Promise<void>;
  setTorrentDownloadLimit(hashes: string[], limit: number): Promise<void>;
  setTorrentUploadLimit(hashes: string[], limit: number): Promise<void>;
  addTorrent(options: AddTorrentOptions): Promise<void>;

  // Inspector data
  getTorrentProperties(hash: string): Promise<TorrentProperties>;
  getTorrentFiles(hash: string): Promise<TorrentFile[]>;
  setFilePriority(hash: string, ids: number[], priority: FilePriority): Promise<void>;
  getTorrentTrackers(hash: string): Promise<TorrentTracker[]>;
  addTorrentTrackers(hash: string, urls: string[]): Promise<void>;
  removeTorrentTrackers(hash: string, urls: string[]): Promise<void>;
  getTorrentPeers(hash: string): Promise<TorrentPeer[]>;

  // Transfer
  toggleSpeedLimitsMode(): Promise<void>;
  setGlobalDownloadLimit(limit: number): Promise<void>;
  setGlobalUploadLimit(limit: number): Promise<void>;

  // Categories & Tags
  createCategory(category: string, savePath: string): Promise<void>;
  editCategory(category: string, savePath: string): Promise<void>;
  removeCategories(categories: string[]): Promise<void>;
  createTags(tags: string[]): Promise<void>;
  deleteTags(tags: string[]): Promise<void>;

  // Preferences
  getPreferences(): Promise<AppPreferences>;
  setPreferences(prefs: Partial<AppPreferences>): Promise<void>;
  getNetworkInterfaces(): Promise<Array<{ name: string; value: string }>>;

  // Search
  getSearchPlugins(): Promise<SearchPlugin[]>;
  enableSearchPlugins(names: string[], enable: boolean): Promise<void>;
  installSearchPlugins(sources: string[]): Promise<void>;
  uninstallSearchPlugins(names: string[]): Promise<void>;
  updateSearchPlugins(): Promise<void>;
  startSearch(pattern: string, plugins: string, category: string): Promise<number>;
  getSearchStatus(id: number): Promise<SearchStatus[]>;
  getSearchResults(id: number, limit?: number, offset?: number): Promise<{ results: SearchResult[]; status: string; total: number }>;
  stopSearch(id: number): Promise<void>;
  deleteSearch(id: number): Promise<void>;
}

const API_BASE = './api/v2';

function formEncode(data: Record<string, string | number | boolean>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(data)) {
    params.append(k, String(v));
  }
  return params;
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export class RealQbitClient implements QbitApi {
  readonly isMock = false;
  private useV5StopStart: boolean | null = null;

  private async request(path: string, init?: RequestInit): Promise<Response> {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...init,
    });
    if (res.status === 401 || res.status === 403) {
      throw new UnauthorizedError();
    }
    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      throw new Error(`qBittorrent API error (${res.status}): ${text || res.statusText}`);
    }
    return res;
  }

  private async postForm(path: string, data: Record<string, string | number | boolean>): Promise<Response> {
    return this.request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: formEncode(data),
    });
  }

  async login(username: string, password: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: formEncode({ username, password }),
    });
    if (!res.ok) return false;
    if (res.status === 204) return true;
    const text = (await res.text()).trim();
    return text === 'Ok.';
  }

  async logout(): Promise<void> {
    await this.request('/auth/logout', { method: 'POST' });
  }

  async getVersion(): Promise<{ appVersion: string; apiVersion: string }> {
    const [appRes, apiRes] = await Promise.all([
      this.request('/app/version'),
      this.request('/app/webapiVersion'),
    ]);
    const appVersion = (await appRes.text()).trim();
    const apiVersion = (await apiRes.text()).trim();
    this.useV5StopStart = compareSemver(apiVersion, '2.11.0') >= 0;
    return { appVersion, apiVersion };
  }

  async getMainData(rid: number): Promise<MainData> {
    const res = await this.request(`/sync/maindata?rid=${rid}`);
    return res.json();
  }

  async pauseTorrents(hashes: string[]): Promise<void> {
    const payload = { hashes: hashes.join('|') };
    if (this.useV5StopStart !== false) {
      try {
        await this.postForm('/torrents/stop', payload);
        this.useV5StopStart = true;
        return;
      } catch (err) {
        if (err instanceof UnauthorizedError) throw err;
        this.useV5StopStart = false;
      }
    }
    await this.postForm('/torrents/pause', payload);
  }

  async resumeTorrents(hashes: string[]): Promise<void> {
    const payload = { hashes: hashes.join('|') };
    if (this.useV5StopStart !== false) {
      try {
        await this.postForm('/torrents/start', payload);
        this.useV5StopStart = true;
        return;
      } catch (err) {
        if (err instanceof UnauthorizedError) throw err;
        this.useV5StopStart = false;
      }
    }
    await this.postForm('/torrents/resume', payload);
  }

  async deleteTorrents(hashes: string[], deleteFiles: boolean): Promise<void> {
    await this.postForm('/torrents/delete', {
      hashes: hashes.join('|'),
      deleteFiles,
    });
  }

  async recheckTorrents(hashes: string[]): Promise<void> {
    await this.postForm('/torrents/recheck', { hashes: hashes.join('|') });
  }

  async reannounceTorrents(hashes: string[]): Promise<void> {
    await this.postForm('/torrents/reannounce', { hashes: hashes.join('|') });
  }

  async setForceStart(hashes: string[], value: boolean): Promise<void> {
    await this.postForm('/torrents/setForceStart', { hashes: hashes.join('|'), value });
  }

  async toggleSequentialDownload(hashes: string[]): Promise<void> {
    await this.postForm('/torrents/toggleSequentialDownload', { hashes: hashes.join('|') });
  }

  async toggleFirstLastPiecePrio(hashes: string[]): Promise<void> {
    await this.postForm('/torrents/toggleFirstLastPiecePrio', { hashes: hashes.join('|') });
  }

  async setAutoManagement(hashes: string[], enable: boolean): Promise<void> {
    await this.postForm('/torrents/setAutoManagement', { hashes: hashes.join('|'), enable });
  }

  async setTorrentCategory(hashes: string[], category: string): Promise<void> {
    await this.postForm('/torrents/setCategory', { hashes: hashes.join('|'), category });
  }

  async addTorrentTags(hashes: string[], tags: string[]): Promise<void> {
    await this.postForm('/torrents/addTags', { hashes: hashes.join('|'), tags: tags.join(',') });
  }

  async removeTorrentTags(hashes: string[], tags: string[]): Promise<void> {
    await this.postForm('/torrents/removeTags', { hashes: hashes.join('|'), tags: tags.join(',') });
  }

  async renameTorrent(hash: string, name: string): Promise<void> {
    await this.postForm('/torrents/rename', { hash, name });
  }

  async setTorrentLocation(hashes: string[], location: string): Promise<void> {
    await this.postForm('/torrents/setLocation', { hashes: hashes.join('|'), location });
  }

  async setTorrentDownloadLimit(hashes: string[], limit: number): Promise<void> {
    await this.postForm('/torrents/setDownloadLimit', { hashes: hashes.join('|'), limit });
  }

  async setTorrentUploadLimit(hashes: string[], limit: number): Promise<void> {
    await this.postForm('/torrents/setUploadLimit', { hashes: hashes.join('|'), limit });
  }

  async addTorrent(options: AddTorrentOptions): Promise<void> {
    const fd = new FormData();
    if (options.urls?.trim()) fd.append('urls', options.urls.trim());
    if (options.files?.length) {
      for (const f of options.files) {
        fd.append('torrents', f, f.name);
      }
    }
    if (options.savepath) fd.append('savepath', options.savepath);
    if (options.category) fd.append('category', options.category);
    if (options.tags) fd.append('tags', options.tags);
    if (options.paused !== undefined) {
      fd.append('paused', String(options.paused));
      fd.append('stopped', String(options.paused));
    }
    if (options.autoTMM !== undefined) fd.append('autoTMM', String(options.autoTMM));
    if (options.sequentialDownload !== undefined) fd.append('sequentialDownload', String(options.sequentialDownload));
    if (options.firstLastPiecePrio !== undefined) fd.append('firstLastPiecePrio', String(options.firstLastPiecePrio));
    if (options.skip_checking !== undefined) fd.append('skip_checking', String(options.skip_checking));
    if (options.dlLimit !== undefined && options.dlLimit > 0) fd.append('dlLimit', String(options.dlLimit));
    if (options.upLimit !== undefined && options.upLimit > 0) fd.append('upLimit', String(options.upLimit));

    await this.request('/torrents/add', { method: 'POST', body: fd });
  }

  async getTorrentProperties(hash: string): Promise<TorrentProperties> {
    const res = await this.request(`/torrents/properties?hash=${encodeURIComponent(hash)}`);
    return res.json();
  }

  async getTorrentFiles(hash: string): Promise<TorrentFile[]> {
    const res = await this.request(`/torrents/files?hash=${encodeURIComponent(hash)}`);
    return res.json();
  }

  async setFilePriority(hash: string, ids: number[], priority: FilePriority): Promise<void> {
    await this.postForm('/torrents/filePrio', {
      hash,
      id: ids.join('|'),
      priority,
    });
  }

  async getTorrentTrackers(hash: string): Promise<TorrentTracker[]> {
    const res = await this.request(`/torrents/trackers?hash=${encodeURIComponent(hash)}`);
    return res.json();
  }

  async addTorrentTrackers(hash: string, urls: string[]): Promise<void> {
    await this.postForm('/torrents/addTrackers', { hash, urls: urls.join('\n') });
  }

  async removeTorrentTrackers(hash: string, urls: string[]): Promise<void> {
    await this.postForm('/torrents/removeTrackers', { hash, urls: urls.join('|') });
  }

  async getTorrentPeers(hash: string): Promise<TorrentPeer[]> {
    const res = await this.request(`/sync/torrentPeers?hash=${encodeURIComponent(hash)}&rid=0`);
    const json = (await res.json()) as { peers?: Record<string, TorrentPeer> };
    return Object.values(json.peers ?? {});
  }

  async toggleSpeedLimitsMode(): Promise<void> {
    await this.request('/transfer/toggleSpeedLimitsMode', { method: 'POST' });
  }

  async setGlobalDownloadLimit(limit: number): Promise<void> {
    await this.postForm('/transfer/setDownloadLimit', { limit });
  }

  async setGlobalUploadLimit(limit: number): Promise<void> {
    await this.postForm('/transfer/setUploadLimit', { limit });
  }

  async createCategory(category: string, savePath: string): Promise<void> {
    await this.postForm('/torrents/createCategory', { category, savePath });
  }

  async editCategory(category: string, savePath: string): Promise<void> {
    await this.postForm('/torrents/editCategory', { category, savePath });
  }

  async removeCategories(categories: string[]): Promise<void> {
    await this.postForm('/torrents/removeCategories', { categories: categories.join('\n') });
  }

  async createTags(tags: string[]): Promise<void> {
    await this.postForm('/torrents/createTags', { tags: tags.join(',') });
  }

  async deleteTags(tags: string[]): Promise<void> {
    await this.postForm('/torrents/deleteTags', { tags: tags.join(',') });
  }

  async getPreferences(): Promise<AppPreferences> {
    const res = await this.request('/app/preferences');
    return res.json();
  }

  async setPreferences(prefs: Partial<AppPreferences>): Promise<void> {
    await this.postForm('/app/setPreferences', { json: JSON.stringify(prefs) });
  }

  async getNetworkInterfaces(): Promise<Array<{ name: string; value: string }>> {
    try {
      const res = await this.request('/app/networkInterfaceList');
      return res.json();
    } catch {
      return [];
    }
  }

  async getSearchPlugins(): Promise<SearchPlugin[]> {
    const res = await this.request('/search/plugins');
    return res.json();
  }

  async enableSearchPlugins(names: string[], enable: boolean): Promise<void> {
    await this.postForm('/search/enablePlugin', { names: names.join('|'), enable });
  }

  async installSearchPlugins(sources: string[]): Promise<void> {
    await this.postForm('/search/installPlugin', { sources: sources.join('|') });
  }

  async uninstallSearchPlugins(names: string[]): Promise<void> {
    await this.postForm('/search/uninstallPlugin', { names: names.join('|') });
  }

  async updateSearchPlugins(): Promise<void> {
    await this.request('/search/updatePlugins', { method: 'POST' });
  }

  async startSearch(pattern: string, plugins: string, category: string): Promise<number> {
    const res = await this.postForm('/search/start', { pattern, plugins, category });
    const data = (await res.json()) as { id: number };
    return data.id;
  }

  async getSearchStatus(id: number): Promise<SearchStatus[]> {
    const res = await this.request(`/search/status?id=${id}`);
    return res.json();
  }

  async getSearchResults(
    id: number,
    limit = 200,
    offset = 0
  ): Promise<{ results: SearchResult[]; status: string; total: number }> {
    const res = await this.request(`/search/results?id=${id}&limit=${limit}&offset=${offset}`);
    return res.json();
  }

  async stopSearch(id: number): Promise<void> {
    await this.postForm('/search/stop', { id });
  }

  async deleteSearch(id: number): Promise<void> {
    await this.postForm('/search/delete', { id });
  }
}

export function applyMainDataDelta(
  prev: {
    torrents: Record<string, Torrent>;
    categories: Record<string, Category>;
    tags: string[];
    serverState: ServerState;
  },
  delta: MainData
) {
  if (delta.full_update) {
    const torrents: Record<string, Torrent> = {};
    for (const [hash, t] of Object.entries(delta.torrents ?? {})) {
      torrents[hash] = { ...(t as Torrent), hash };
    }
    return {
      torrents,
      categories: delta.categories ?? {},
      tags: delta.tags ?? [],
      serverState: { ...prev.serverState, ...(delta.server_state ?? {}) },
    };
  }

  const torrents = { ...prev.torrents };
  if (delta.torrents) {
    for (const [hash, partial] of Object.entries(delta.torrents)) {
      torrents[hash] = { ...(torrents[hash] ?? {}), ...partial, hash } as Torrent;
    }
  }
  if (delta.torrents_removed) {
    for (const hash of delta.torrents_removed) {
      delete torrents[hash];
    }
  }

  const categories = { ...prev.categories };
  if (delta.categories) {
    for (const [name, cat] of Object.entries(delta.categories)) {
      categories[name] = { ...(categories[name] ?? {}), ...cat };
    }
  }
  if (delta.categories_removed) {
    for (const name of delta.categories_removed) {
      delete categories[name];
    }
  }

  let tags = [...prev.tags];
  if (delta.tags) {
    for (const t of delta.tags) {
      if (!tags.includes(t)) tags.push(t);
    }
  }
  if (delta.tags_removed) {
    const rm = new Set(delta.tags_removed);
    tags = tags.filter((t) => !rm.has(t));
  }

  const serverState: ServerState = {
    ...prev.serverState,
    ...(delta.server_state ?? {}),
  };

  return { torrents, categories, tags, serverState };
}
