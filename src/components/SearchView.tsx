import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  ExternalLink,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { SearchPlugin, SearchResult } from '../types/qbit';
import { formatBytes, formatRelativeTime } from '../utils/format';
import { M3Button, M3IconButton, M3Switch } from './ui/M3';

type SearchSort = 'nbSeeders' | 'fileSize' | 'fileName' | 'nbLeechers';

export const SearchView: React.FC = () => {
  const { api, refreshNow, notify } = useQbit();
  const [subTab, setSubTab] = useState<'search' | 'plugins'>('search');

  const [plugins, setPlugins] = useState<SearchPlugin[]>([]);
  const [query, setQuery] = useState('');
  const [selectedPlugin, setSelectedPlugin] = useState('enabled');
  const [selectedCat, setSelectedCat] = useState('all');

  const [searchId, setSearchId] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [sortBy, setSortBy] = useState<SearchSort>('nbSeeders');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [addedUrls, setAddedUrls] = useState<Set<string>>(new Set());

  const [pluginUrlInput, setPluginUrlInput] = useState('');
  const pollRef = useRef<number | null>(null);

  const loadPlugins = useCallback(async () => {
    try {
      const list = await api.getSearchPlugins();
      setPlugins(list);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load search plugins', 'error');
    }
  }, [api, notify]);

  useEffect(() => {
    loadPlugins();
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [loadPlugins]);

  const stopActiveSearch = useCallback(async () => {
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (searchId !== null) {
      try {
        await api.stopSearch(searchId);
      } catch {
        // ignore
      }
    }
    setSearching(false);
  }, [api, searchId]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    await stopActiveSearch();

    setSearching(true);
    setResults([]);
    try {
      const id = await api.startSearch(query.trim(), selectedPlugin, selectedCat);
      setSearchId(id);

      const poll = async () => {
        try {
          const data = await api.getSearchResults(id, 300, 0);
          setResults(data.results ?? []);
          if (data.status === 'Stopped') {
            if (pollRef.current) {
              window.clearInterval(pollRef.current);
              pollRef.current = null;
            }
            setSearching(false);
          }
        } catch {
          if (pollRef.current) {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
          }
          setSearching(false);
        }
      };

      await poll();
      pollRef.current = window.setInterval(poll, 800);
    } catch (err) {
      setSearching(false);
      notify(err instanceof Error ? err.message : 'Search failed (is Python installed for qBittorrent plugins?)', 'error');
    }
  };

  const sortedResults = useMemo(() => {
    const arr = [...results];
    const dir = sortDir === 'asc' ? 1 : -1;
    arr.sort((a, b) => {
      if (sortBy === 'fileName') return a.fileName.localeCompare(b.fileName) * dir;
      return ((a[sortBy] ?? 0) - (b[sortBy] ?? 0)) * dir;
    });
    return arr;
  }, [results, sortBy, sortDir]);

  const toggleSort = (col: SearchSort) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir(col === 'fileName' ? 'asc' : 'desc');
    }
  };

  const handleDownloadResult = async (res: SearchResult) => {
    try {
      await api.addTorrent({ urls: res.fileUrl });
      setAddedUrls((prev) => new Set(prev).add(res.fileUrl));
      await refreshNow();
      notify(`Added "${res.fileName}"`, 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to add torrent', 'error');
    }
  };

  const enabledCount = plugins.filter((p) => p.enabled).length;

  return (
    <div className="flex-1 flex flex-col min-h-0 px-3 md:px-5 py-4 pb-20 md:pb-5 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-on-surface">Search Torrents</h1>
          <p className="text-xs text-on-surface-variant">
            Query qBittorrent search plugins ({enabledCount} of {plugins.length} enabled)
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-surface-container border border-outline-variant">
          <button
            onClick={() => setSubTab('search')}
            className={`m3-state px-4 h-8 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'search'
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Search
          </button>
          <button
            onClick={() => setSubTab('plugins')}
            className={`m3-state px-4 h-8 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'plugins'
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Plug className="w-3.5 h-3.5" /> Plugins ({plugins.length})
          </button>
        </div>
      </div>

      {subTab === 'search' ? (
        <div className="flex-1 flex flex-col min-h-0 space-y-3">
          <form
            onSubmit={handleSearch}
            className="rounded-3xl bg-surface-container border border-outline-variant p-3.5 flex flex-col md:flex-row gap-2.5 m3-elev-1"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search across enabled plugins (e.g. Ubuntu 26.04, Blender, FLAC)…"
                className="w-full h-10 pl-10 pr-4 rounded-full bg-surface-low border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedPlugin}
                onChange={(e) => setSelectedPlugin(e.target.value)}
                className="h-10 px-3 rounded-full bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="enabled">All enabled plugins</option>
                <option value="all">All plugins</option>
                {plugins.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.fullName}
                  </option>
                ))}
              </select>

              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                className="h-10 px-3 rounded-full bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="all">All categories</option>
                <option value="movies">Movies</option>
                <option value="tv">TV</option>
                <option value="music">Music</option>
                <option value="software">Software</option>
                <option value="books">Books</option>
                <option value="games">Games</option>
              </select>

              {searching ? (
                <M3Button
                  type="button"
                  variant="danger"
                  icon={<Square className="w-3.5 h-3.5" />}
                  onClick={stopActiveSearch}
                >
                  Stop
                </M3Button>
              ) : (
                <M3Button
                  type="submit"
                  variant="filled"
                  icon={<Search className="w-4 h-4" />}
                  disabled={!query.trim()}
                >
                  Search
                </M3Button>
              )}
            </div>
          </form>

          <div className="flex-1 min-h-0 rounded-3xl bg-surface-container border border-outline-variant overflow-auto m3-elev-1">
            {sortedResults.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
                <div className="h-12 w-12 rounded-2xl bg-surface-high text-on-surface-variant flex items-center justify-center mb-3">
                  <Search className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-on-surface">
                  {searching ? 'Searching across plugins…' : 'Ready to search'}
                </p>
                <p className="text-xs text-on-surface-variant mt-1 max-w-sm">
                  {searching
                    ? 'Results will appear automatically as plugins respond.'
                    : 'Enter a query above to search your installed qBittorrent search engines.'}
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-surface-low/95 backdrop-blur-sm border-b border-outline-variant text-[11px] uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th onClick={() => toggleSort('fileName')} className="px-4 py-3 cursor-pointer hover:text-on-surface">
                      <span className="inline-flex items-center gap-1">
                        Name <ArrowUpDown className="w-3 h-3 opacity-50" />
                      </span>
                    </th>
                    <th onClick={() => toggleSort('fileSize')} className="px-3 py-3 text-right cursor-pointer hover:text-on-surface">
                      Size
                    </th>
                    <th onClick={() => toggleSort('nbSeeders')} className="px-3 py-3 text-right cursor-pointer hover:text-on-surface">
                      Seeders
                    </th>
                    <th onClick={() => toggleSort('nbLeechers')} className="px-3 py-3 text-right cursor-pointer hover:text-on-surface hidden sm:table-cell">
                      Leechers
                    </th>
                    <th className="px-3 py-3 hidden md:table-cell">Engine</th>
                    <th className="px-4 py-3 text-right">Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60 text-xs">
                  {sortedResults.map((r, idx) => {
                    const added = addedUrls.has(r.fileUrl);
                    return (
                      <tr key={`${r.fileUrl}-${idx}`} className="hover:bg-surface-high/60">
                        <td className="px-4 py-2.5 max-w-[380px]">
                          <div className="font-medium text-on-surface truncate" title={r.fileName}>
                            {r.fileName}
                          </div>
                          {r.pubDate && (
                            <div className="text-[10px] text-on-surface-variant mt-0.5">
                              {formatRelativeTime(r.pubDate)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-on-surface-variant whitespace-nowrap">
                          {formatBytes(r.fileSize, 1)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-dl font-semibold">
                          {r.nbSeeders}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-on-surface-variant hidden sm:table-cell">
                          {r.nbLeechers}
                        </td>
                        <td className="px-3 py-2.5 text-on-surface-variant hidden md:table-cell">
                          <span className="px-2 py-0.5 rounded-full bg-surface-high text-[11px]">
                            {r.engineName || r.siteUrl}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {r.descrLink && (
                              <a
                                href={r.descrLink}
                                target="_blank"
                                rel="noreferrer"
                                className="h-8 w-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-high"
                                title="Open details page"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <M3Button
                              size="sm"
                              variant={added ? 'tonal' : 'filled'}
                              icon={<Download className="w-3.5 h-3.5" />}
                              onClick={() => handleDownloadResult(r)}
                            >
                              {added ? 'Added' : 'Get'}
                            </M3Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 max-w-4xl">
          <div className="rounded-3xl bg-surface-container border border-outline-variant p-4 flex flex-col sm:flex-row gap-2.5 m3-elev-1">
            <input
              value={pluginUrlInput}
              onChange={(e) => setPluginUrlInput(e.target.value)}
              placeholder="Install search plugin by URL (https://.../plugin.py)…"
              className="flex-1 h-10 px-4 rounded-full bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
            <div className="flex items-center gap-2">
              <M3Button
                variant="filled"
                icon={<Plus className="w-4 h-4" />}
                disabled={!pluginUrlInput.trim()}
                onClick={async () => {
                  try {
                    await api.installSearchPlugins([pluginUrlInput.trim()]);
                    setPluginUrlInput('');
                    await loadPlugins();
                    notify('Search plugin installed', 'success');
                  } catch (e) {
                    notify(e instanceof Error ? e.message : 'Install failed', 'error');
                  }
                }}
              >
                Install
              </M3Button>
              <M3Button
                variant="tonal"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={async () => {
                  try {
                    await api.updateSearchPlugins();
                    await loadPlugins();
                    notify('Checked for plugin updates', 'success');
                  } catch (e) {
                    notify(e instanceof Error ? e.message : 'Update failed', 'error');
                  }
                }}
              >
                Update All
              </M3Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {plugins.map((p) => (
              <div
                key={p.name}
                className="rounded-3xl bg-surface-container border border-outline-variant p-4 flex items-center justify-between gap-3 m3-elev-1"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-on-surface truncate">{p.fullName}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-high text-on-surface-variant">
                      v{p.version}
                    </span>
                  </div>
                  <div className="text-xs text-on-surface-variant truncate mt-0.5">{p.url}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <M3Switch
                    checked={p.enabled}
                    label={`Toggle ${p.fullName}`}
                    onChange={async (val) => {
                      await api.enableSearchPlugins([p.name], val);
                      await loadPlugins();
                      notify(`${p.fullName} ${val ? 'enabled' : 'disabled'}`);
                    }}
                  />
                  <M3IconButton
                    size="sm"
                    variant="danger"
                    title="Uninstall plugin"
                    onClick={async () => {
                      await api.uninstallSearchPlugins([p.name]);
                      await loadPlugins();
                      notify(`Uninstalled ${p.fullName}`);
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </M3IconButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
