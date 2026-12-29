import React, { useEffect, useRef, useState } from 'react';
import { FileUp, Link2, Plus, X } from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import { M3Button, M3Dialog, M3Switch } from './ui/M3';

export const AddTorrentDialog: React.FC = () => {
  const {
    api,
    addDialogOpen,
    setAddDialogOpen,
    pendingDropFiles,
    setPendingDropFiles,
    categories,
    tags,
    refreshNow,
    notify,
  } = useQbit();

  const [tab, setTab] = useState<'links' | 'files'>('links');
  const [urls, setUrls] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [savepath, setSavepath] = useState('');
  const [autoTMM, setAutoTMM] = useState(true);
  const [paused, setPaused] = useState(false);
  const [seqDl, setSeqDl] = useState(false);
  const [flPrio, setFlPrio] = useState(false);
  const [skipCheck, setSkipCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pendingDropFiles.length > 0) {
      setFiles((prev) => [...prev, ...pendingDropFiles]);
      setTab('files');
      setAddDialogOpen(true);
      setPendingDropFiles([]);
    }
  }, [pendingDropFiles, setAddDialogOpen, setPendingDropFiles]);

  const reset = () => {
    setUrls('');
    setFiles([]);
    setCategory('');
    setSelectedTags([]);
    setSavepath('');
    setPaused(false);
    setSeqDl(false);
    setFlPrio(false);
    setSkipCheck(false);
  };

  const handleClose = () => {
    setAddDialogOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urls.trim() && files.length === 0) {
      notify('Enter a magnet/URL or attach a .torrent file', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.addTorrent({
        urls: urls.trim() || undefined,
        files: files.length > 0 ? files : undefined,
        category: category || undefined,
        tags: selectedTags.length > 0 ? selectedTags.join(',') : undefined,
        savepath: savepath.trim() || undefined,
        autoTMM,
        paused,
        sequentialDownload: seqDl,
        firstLastPiecePrio: flPrio,
        skip_checking: skipCheck,
      });
      await refreshNow();
      notify('Torrent added to qBittorrent', 'success');
      reset();
      setAddDialogOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add torrent', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTag = (tg: string) => {
    setSelectedTags((prev) =>
      prev.includes(tg) ? prev.filter((x) => x !== tg) : [...prev, tg]
    );
  };

  return (
    <M3Dialog
      open={addDialogOpen}
      onClose={handleClose}
      title="Add Torrent"
      subtitle="Paste magnet links, HTTP URLs, or drop .torrent files"
      maxWidth="max-w-xl"
      footer={
        <>
          <M3Button variant="text" onClick={handleClose}>
            Cancel
          </M3Button>
          <M3Button
            variant="filled"
            icon={<Plus className="w-4 h-4" />}
            disabled={submitting || (!urls.trim() && files.length === 0)}
            onClick={handleSubmit}
          >
            {submitting ? 'Adding…' : 'Add Torrent'}
          </M3Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 p-1 rounded-full bg-surface-low border border-outline-variant">
          <button
            type="button"
            onClick={() => setTab('links')}
            className={`m3-state h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'links'
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> Magnets & URLs
          </button>
          <button
            type="button"
            onClick={() => setTab('files')}
            className={`m3-state h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'files'
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" /> .torrent Files {files.length > 0 && `(${files.length})`}
          </button>
        </div>

        {tab === 'links' ? (
          <div>
            <textarea
              rows={4}
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              placeholder={'magnet:?xt=urn:btih:...\nhttps://example.org/file.torrent'}
              className="w-full p-3.5 rounded-2xl bg-surface-low border border-outline-variant text-xs font-mono text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary resize-y"
            />
          </div>
        ) : (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".torrent"
              multiple
              className="hidden"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []);
                if (picked.length) setFiles((prev) => [...prev, ...picked]);
              }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = Array.from(e.dataTransfer.files).filter((f) =>
                  f.name.endsWith('.torrent')
                );
                if (dropped.length) setFiles((prev) => [...prev, ...dropped]);
              }}
              className="rounded-2xl border-2 border-dashed border-outline-variant hover:border-primary/60 bg-surface-low/80 p-6 text-center cursor-pointer transition"
            >
              <FileUp className="w-7 h-7 text-primary mx-auto mb-2" />
              <div className="text-sm font-medium text-on-surface">
                Drop .torrent files here or click to browse
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5">
                Supports adding multiple .torrent files at once
              </div>
            </div>
            {files.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-low border border-outline-variant text-xs"
                  >
                    <span className="truncate font-medium text-on-surface">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-on-surface-variant hover:text-error p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => {
                const c = e.target.value;
                setCategory(c);
                if (c && categories[c]?.savePath) setSavepath(categories[c].savePath);
              }}
              className="w-full h-10 px-3 rounded-2xl bg-surface-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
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
            <label className="block text-xs font-medium text-on-surface-variant mb-1">
              Save Path <span className="opacity-60">(optional)</span>
            </label>
            <input
              type="text"
              value={savepath}
              onChange={(e) => setSavepath(e.target.value)}
              placeholder="Default qBittorrent path"
              className="w-full h-10 px-3 rounded-2xl bg-surface-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {tags.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Tags</label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tg) => {
                const active = selectedTags.includes(tg);
                return (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => toggleTag(tg)}
                    className={`m3-state px-2.5 py-1 rounded-full text-xs border cursor-pointer ${
                      active
                        ? 'bg-primary-container text-on-primary-container border-primary/50 font-medium'
                        : 'bg-surface-low text-on-surface-variant border-outline-variant hover:bg-surface-high'
                    }`}
                  >
                    #{tg}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-surface-low border border-outline-variant divide-y divide-outline-variant/60">
          <OptionRow
            label="Automatic Torrent Management (Auto TMM)"
            desc="Use category save path rules"
            checked={autoTMM}
            onChange={setAutoTMM}
          />
          <OptionRow
            label="Add in stopped / paused state"
            desc="Do not start downloading automatically"
            checked={paused}
            onChange={setPaused}
          />
          <OptionRow
            label="Sequential download"
            desc="Download pieces in order (useful for media preview)"
            checked={seqDl}
            onChange={setSeqDl}
          />
          <OptionRow
            label="Download first and last pieces first"
            desc="Prioritize header and footer pieces"
            checked={flPrio}
            onChange={setFlPrio}
          />
          <OptionRow
            label="Skip hash check"
            desc="Seed immediately if files already exist"
            checked={skipCheck}
            onChange={setSkipCheck}
          />
        </div>
      </form>
    </M3Dialog>
  );
};

const OptionRow: React.FC<{
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
    <div>
      <div className="text-xs font-medium text-on-surface">{label}</div>
      <div className="text-[11px] text-on-surface-variant">{desc}</div>
    </div>
    <M3Switch checked={checked} onChange={onChange} label={label} />
  </div>
);
