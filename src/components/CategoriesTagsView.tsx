import React, { useMemo, useState } from 'react';
import { Check, Edit3, Folder, Plus, Tag, Trash2, X } from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import { formatBytes, parseTags } from '../utils/format';
import { M3Button, M3IconButton } from './ui/M3';

export const CategoriesTagsView: React.FC = () => {
  const {
    api,
    torrents,
    categories,
    tags,
    refreshNow,
    notify,
    setActivePage,
    setCategoryFilter,
    setTagFilter,
  } = useQbit();

  const [newCatName, setNewCatName] = useState('');
  const [newCatPath, setNewCatPath] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editCatPath, setEditCatPath] = useState('');

  const [newTagsInput, setNewTagsInput] = useState('');

  const catStats = useMemo(() => {
    const stats = new Map<string, { count: number; size: number }>();
    for (const t of torrents) {
      if (!t.category) continue;
      const prev = stats.get(t.category) ?? { count: 0, size: 0 };
      stats.set(t.category, { count: prev.count + 1, size: prev.size + t.size });
    }
    return stats;
  }, [torrents]);

  const tagStats = useMemo(() => {
    const stats = new Map<string, { count: number; size: number }>();
    for (const t of torrents) {
      for (const tg of parseTags(t.tags)) {
        const prev = stats.get(tg) ?? { count: 0, size: 0 };
        stats.set(tg, { count: prev.count + 1, size: prev.size + t.size });
      }
    }
    return stats;
  }, [torrents]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.createCategory(newCatName.trim(), newCatPath.trim());
      setNewCatName('');
      setNewCatPath('');
      await refreshNow();
      notify('Category created', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create category', 'error');
    }
  };

  const handleCreateTags = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = newTagsInput
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    if (list.length === 0) return;
    try {
      await api.createTags(list);
      setNewTagsInput('');
      await refreshNow();
      notify(`Created ${list.length} tag(s)`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create tags', 'error');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 md:px-5 py-4 pb-20 md:pb-6">
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-on-surface">Categories & Tags</h1>
          <p className="text-xs text-on-surface-variant">
            Organize downloads with automatic save paths and multi-label tags
          </p>
        </div>

        <section className="rounded-3xl bg-surface-container border border-outline-variant p-5 m3-elev-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface flex items-center gap-2">
              <Folder className="w-4 h-4 text-primary" />
              Categories ({Object.keys(categories).length})
            </h2>
          </div>

          <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2.5">
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category name (e.g. Games)"
              className="h-10 px-4 rounded-full bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            <input
              value={newCatPath}
              onChange={(e) => setNewCatPath(e.target.value)}
              placeholder="Save path (e.g. /data/downloads/games)"
              className="h-10 px-4 rounded-full bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
            <M3Button type="submit" variant="filled" icon={<Plus className="w-4 h-4" />} disabled={!newCatName.trim()}>
              Create
            </M3Button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.values(categories)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((cat) => {
                const st = catStats.get(cat.name) ?? { count: 0, size: 0 };
                const isEditing = editingCat === cat.name;
                return (
                  <div
                    key={cat.name}
                    className="rounded-2xl bg-surface-low border border-outline-variant p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => {
                          setCategoryFilter(cat.name);
                          setActivePage('torrents');
                        }}
                        className="text-left group cursor-pointer min-w-0"
                      >
                        <div className="text-sm font-semibold text-on-surface group-hover:text-primary transition truncate">
                          {cat.name}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-on-surface-variant">
                          {st.count} torrent{st.count === 1 ? '' : 's'} · {formatBytes(st.size, 1)}
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <M3IconButton
                          size="sm"
                          title="Edit save path"
                          onClick={() => {
                            setEditingCat(cat.name);
                            setEditCatPath(cat.savePath);
                          }}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </M3IconButton>
                        <M3IconButton
                          size="sm"
                          variant="danger"
                          title="Delete category"
                          onClick={async () => {
                            await api.removeCategories([cat.name]);
                            await refreshNow();
                            notify(`Removed category "${cat.name}"`);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </M3IconButton>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          value={editCatPath}
                          onChange={(e) => setEditCatPath(e.target.value)}
                          className="flex-1 h-8 px-2.5 rounded-xl bg-surface-container border border-primary text-xs font-mono text-on-surface focus:outline-none"
                        />
                        <M3IconButton
                          size="sm"
                          variant="filled"
                          onClick={async () => {
                            await api.editCategory(cat.name, editCatPath.trim());
                            setEditingCat(null);
                            await refreshNow();
                            notify('Category save path updated', 'success');
                          }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </M3IconButton>
                        <M3IconButton size="sm" onClick={() => setEditingCat(null)}>
                          <X className="w-3.5 h-3.5" />
                        </M3IconButton>
                      </div>
                    ) : (
                      <div className="text-[11px] font-mono text-on-surface-variant bg-surface-container px-2.5 py-1.5 rounded-xl truncate">
                        {cat.savePath || '(default save path)'}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </section>

        <section className="rounded-3xl bg-surface-container border border-outline-variant p-5 m3-elev-1 space-y-4">
          <h2 className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" />
            Tags ({tags.length})
          </h2>

          <form onSubmit={handleCreateTags} className="flex gap-2.5 max-w-lg">
            <input
              value={newTagsInput}
              onChange={(e) => setNewTagsInput(e.target.value)}
              placeholder="Create tags (comma-separated, e.g. 4k, remux, seed)"
              className="flex-1 h-10 px-4 rounded-full bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            <M3Button type="submit" variant="filled" icon={<Plus className="w-4 h-4" />} disabled={!newTagsInput.trim()}>
              Add
            </M3Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((tg) => {
              const st = tagStats.get(tg) ?? { count: 0, size: 0 };
              return (
                <div
                  key={tg}
                  className="inline-flex items-center gap-2 pl-3.5 pr-1.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs"
                >
                  <button
                    onClick={() => {
                      setTagFilter(tg);
                      setActivePage('torrents');
                    }}
                    className="inline-flex items-center gap-1.5 text-on-surface hover:text-primary font-medium cursor-pointer"
                  >
                    <span>#{tg}</span>
                    <span className="font-mono tabular-nums text-[11px] text-on-surface-variant">
                      ({st.count} · {formatBytes(st.size, 0)})
                    </span>
                  </button>
                  <button
                    onClick={async () => {
                      await api.deleteTags([tg]);
                      await refreshNow();
                      notify(`Deleted tag #${tg}`);
                    }}
                    className="h-6 w-6 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container cursor-pointer"
                    title={`Delete tag #${tg}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
