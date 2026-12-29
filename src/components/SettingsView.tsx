import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  Gauge,
  Globe,
  HardDrive,
  Network,
  RotateCcw,
  Save,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { AppPreferences } from '../types/qbit';
import { AdvancedSettings } from './AdvancedSettings';
import { M3Button, M3Switch } from './ui/M3';

const KiB = 1024;
const WRITE_ONLY_KEYS = new Set(['web_ui_password']);

export const SettingsView: React.FC = () => {
  const { api, notify, refreshNow } = useQbit();
  const [mode, setMode] = useState<'basic' | 'advanced'>('basic');
  const [original, setOriginal] = useState<AppPreferences | null>(null);
  const [draft, setDraft] = useState<AppPreferences | null>(null);
  const [netInterfaces, setNetInterfaces] = useState<Array<{ name: string; value: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [prefs, ifaces] = await Promise.all([
          api.getPreferences(),
          api.getNetworkInterfaces(),
        ]);
        if (!active) return;
        const normalized: AppPreferences = { ...prefs, web_ui_password: '' };
        setOriginal(normalized);
        setDraft(structuredClone(normalized));
        setNetInterfaces(ifaces);
      } catch (e) {
        notify(e instanceof Error ? e.message : 'Failed to load preferences', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [api, notify]);

  const modifiedCount = useMemo(() => {
    if (!original || !draft) return 0;
    let count = 0;
    for (const k of Object.keys(draft)) {
      if (WRITE_ONLY_KEYS.has(k)) {
        if (typeof draft[k] === 'string' && (draft[k] as string).length > 0) count++;
        continue;
      }
      if (JSON.stringify(draft[k]) !== JSON.stringify(original[k])) count++;
    }
    return count;
  }, [original, draft]);

  const dirty = modifiedCount > 0;

  const setField = (key: string, value: unknown) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSave = async () => {
    if (!draft || !original) return;
    setSaving(true);
    try {
      const diff: Partial<AppPreferences> = {};
      for (const k of Object.keys(draft)) {
        if (WRITE_ONLY_KEYS.has(k)) {
          if (typeof draft[k] === 'string' && (draft[k] as string).length > 0) {
            (diff as Record<string, unknown>)[k] = draft[k];
          }
          continue;
        }
        if (JSON.stringify(draft[k]) !== JSON.stringify(original[k])) {
          (diff as Record<string, unknown>)[k] = draft[k];
        }
      }
      await api.setPreferences(diff);
      const nextBaseline: AppPreferences = { ...structuredClone(draft), web_ui_password: '' };
      setOriginal(nextBaseline);
      setDraft(structuredClone(nextBaseline));
      await refreshNow();
      notify(`Saved ${Object.keys(diff).length} qBittorrent preference(s)`, 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to save preferences', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !draft || !original) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-on-surface-variant">
        Loading qBittorrent preferences…
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 md:px-5 py-4 pb-24 md:pb-14 relative">
      <div className="max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-on-surface">
              qBittorrent Settings
            </h1>
            <p className="text-xs text-on-surface-variant">
              {mode === 'basic'
                ? 'Essential downloads, transfer speeds, connections, BitTorrent, and WebUI preferences'
                : 'Complete qBittorrent configuration — all Basic & Advanced settings plus every preference exposed by your server'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-surface-container border border-outline-variant">
            <button
              onClick={() => setMode('basic')}
              className={`m3-state px-4 h-8 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'basic'
                  ? 'bg-primary-container text-on-primary-container font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Basic
            </button>
            <button
              onClick={() => setMode('advanced')}
              className={`m3-state px-4 h-8 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'advanced'
                  ? 'bg-primary-container text-on-primary-container font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Advanced (All)
            </button>
          </div>
        </div>

        {mode === 'basic' ? (
          <>
            <SectionCard icon={<HardDrive className="w-4 h-4" />} title="Downloads & Storage">
              <FieldRow label="Default Save Path" desc="Where finished torrents are stored">
                <input
                  value={draft.save_path}
                  onChange={(e) => setField('save_path', e.target.value)}
                  className="w-full sm:w-80 h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                />
              </FieldRow>

              <SwitchRow
                label="Keep incomplete torrents in separate folder"
                desc="Move files to save path only after completion"
                checked={Boolean(draft.temp_path_enabled)}
                onChange={(v) => setField('temp_path_enabled', v)}
              />

              {draft.temp_path_enabled && (
                <FieldRow label="Incomplete Torrents Path" desc="Temporary staging folder">
                  <input
                    value={draft.temp_path}
                    onChange={(e) => setField('temp_path', e.target.value)}
                    className="w-full sm:w-80 h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                  />
                </FieldRow>
              )}

              <SwitchRow
                label="Automatic Torrent Management by default"
                desc="Route new torrents into category folders automatically"
                checked={Boolean(draft.auto_tmm_enabled)}
                onChange={(v) => setField('auto_tmm_enabled', v)}
              />
              <SwitchRow
                label="Append .!qB extension to incomplete files"
                desc="Helps media servers ignore partially downloaded files"
                checked={Boolean(draft.incomplete_files_ext)}
                onChange={(v) => setField('incomplete_files_ext', v)}
              />
              <SwitchRow
                label="Pre-allocate disk space for all files"
                desc="Reduces fragmentation on spinning disks"
                checked={Boolean(draft.preallocate_all)}
                onChange={(v) => setField('preallocate_all', v)}
              />
            </SectionCard>

            <SectionCard icon={<Gauge className="w-4 h-4" />} title="Speed Limits">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
                <NumberInput
                  label="Global Download Limit (KiB/s, 0 = ∞)"
                  value={Math.round((draft.dl_limit ?? 0) / KiB)}
                  onChange={(n) => setField('dl_limit', Math.max(0, n) * KiB)}
                />
                <NumberInput
                  label="Global Upload Limit (KiB/s, 0 = ∞)"
                  value={Math.round((draft.up_limit ?? 0) / KiB)}
                  onChange={(n) => setField('up_limit', Math.max(0, n) * KiB)}
                />
                <NumberInput
                  label="Alternative (Turtle) Download Limit (KiB/s)"
                  value={Math.round((draft.alt_dl_limit ?? 0) / KiB)}
                  onChange={(n) => setField('alt_dl_limit', Math.max(0, n) * KiB)}
                />
                <NumberInput
                  label="Alternative (Turtle) Upload Limit (KiB/s)"
                  value={Math.round((draft.alt_up_limit ?? 0) / KiB)}
                  onChange={(n) => setField('alt_up_limit', Math.max(0, n) * KiB)}
                />
              </div>
              <SwitchRow
                label="Apply rate limit to µTP protocol"
                desc="Enforce global rate limits over UDP/µTP peers"
                checked={Boolean(draft.limit_utp_rate)}
                onChange={(v) => setField('limit_utp_rate', v)}
              />
            </SectionCard>

            <SectionCard icon={<Network className="w-4 h-4" />} title="Connection">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
                <NumberInput
                  label="Listening Port"
                  value={draft.listen_port}
                  onChange={(n) => setField('listen_port', n)}
                />
                <NumberInput
                  label="Global Max Connections"
                  value={draft.max_connec}
                  onChange={(n) => setField('max_connec', n)}
                />
                <NumberInput
                  label="Max Connections / Torrent"
                  value={draft.max_connec_per_torrent}
                  onChange={(n) => setField('max_connec_per_torrent', n)}
                />
                <NumberInput
                  label="Global Max Upload Slots"
                  value={draft.max_uploads}
                  onChange={(n) => setField('max_uploads', n)}
                />
                <NumberInput
                  label="Upload Slots / Torrent"
                  value={draft.max_uploads_per_torrent}
                  onChange={(n) => setField('max_uploads_per_torrent', n)}
                />
              </div>
              <SwitchRow
                label="Use UPnP / NAT-PMP port forwarding"
                desc="Automatically open listening port on compatible routers"
                checked={Boolean(draft.upnp)}
                onChange={(v) => setField('upnp', v)}
              />
            </SectionCard>

            <SectionCard icon={<Shield className="w-4 h-4" />} title="BitTorrent, Privacy & Queueing">
              <SwitchRow
                label="Enable DHT (decentralized network)"
                desc="Find more peers without relying solely on trackers"
                checked={Boolean(draft.dht)}
                onChange={(v) => setField('dht', v)}
              />
              <SwitchRow
                label="Enable Peer Exchange (PeX)"
                desc="Share peer lists directly with connected peers"
                checked={Boolean(draft.pex)}
                onChange={(v) => setField('pex', v)}
              />
              <SwitchRow
                label="Enable Anonymous Mode"
                desc="Avoid sending client fingerprint and user-agent"
                checked={Boolean(draft.anonymous_mode)}
                onChange={(v) => setField('anonymous_mode', v)}
              />
              <SwitchRow
                label="Enable Torrent Queueing"
                desc="Limit active simultaneous downloads and uploads"
                checked={Boolean(draft.queueing_enabled)}
                onChange={(v) => setField('queueing_enabled', v)}
              />
              {draft.queueing_enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
                  <NumberInput
                    label="Max Active Downloads"
                    value={draft.max_active_downloads}
                    onChange={(n) => setField('max_active_downloads', n)}
                  />
                  <NumberInput
                    label="Max Active Uploads"
                    value={draft.max_active_uploads}
                    onChange={(n) => setField('max_active_uploads', n)}
                  />
                  <NumberInput
                    label="Max Active Torrents"
                    value={draft.max_active_torrents}
                    onChange={(n) => setField('max_active_torrents', n)}
                  />
                </div>
              )}
              <SwitchRow
                label="Stop seeding when ratio reaches limit"
                desc="Automatically pause torrents after reaching target ratio"
                checked={Boolean(draft.max_ratio_enabled)}
                onChange={(v) => setField('max_ratio_enabled', v)}
              />
              {draft.max_ratio_enabled && (
                <FieldRow label="Max Share Ratio" desc="e.g. 2.0 or 3.0">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={draft.max_ratio}
                    onChange={(e) => setField('max_ratio', parseFloat(e.target.value) || 0)}
                    className="w-32 h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                  />
                </FieldRow>
              )}
            </SectionCard>

            <SectionCard icon={<Globe className="w-4 h-4" />} title="Web UI">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
                <NumberInput
                  label="WebUI Port"
                  value={draft.web_ui_port}
                  onChange={(n) => setField('web_ui_port', n)}
                />
                <div>
                  <label className="block text-[11px] font-medium text-on-surface-variant mb-1">
                    WebUI Username
                  </label>
                  <input
                    value={draft.web_ui_username}
                    onChange={(e) => setField('web_ui_username', e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-on-surface-variant mb-1">
                    New WebUI Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={typeof draft.web_ui_password === 'string' ? draft.web_ui_password : ''}
                    onChange={(e) => setField('web_ui_password', e.target.value)}
                    placeholder="Leave blank to keep"
                    className="w-full h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <SwitchRow
                label="Use Alternative WebUI"
                desc="Serve Material qBit from the folder below"
                checked={Boolean(draft.alternative_webui_enabled)}
                onChange={(v) => setField('alternative_webui_enabled', v)}
              />
              {draft.alternative_webui_enabled && (
                <FieldRow label="Alternative WebUI Path" desc="Directory containing the public/ folder">
                  <input
                    value={draft.alternative_webui_path}
                    onChange={(e) => setField('alternative_webui_path', e.target.value)}
                    className="w-full sm:w-80 h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                  />
                </FieldRow>
              )}
              <SwitchRow
                label="Bypass authentication for localhost"
                desc="Allow local connections without login"
                checked={Boolean(draft.bypass_local_auth)}
                onChange={(v) => setField('bypass_local_auth', v)}
              />
            </SectionCard>

            <button
              onClick={() => setMode('advanced')}
              className="m3-state w-full rounded-3xl bg-surface-container hover:bg-surface-high border border-outline-variant px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer m3-elev-1"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-on-surface">
                    Show Advanced Settings (All)
                  </div>
                  <div className="text-xs text-on-surface-variant mt-0.5">
                    Includes all Basic settings plus VPN interface binding, proxy, I2P, IP filter, speed scheduler, HTTPS, RSS, logging, disk I/O, libtorrent, and every server preference
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
            </button>
          </>
        ) : (
          <AdvancedSettings
            original={original}
            draft={draft}
            netInterfaces={netInterfaces}
            onChange={setField}
          />
        )}
      </div>

      {dirty && (
        <div className="animate-slide-up fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2.5 rounded-full bg-surface-highest border border-primary/40 m3-elev-3">
          <span className="text-xs font-medium text-on-surface flex items-center gap-1.5 whitespace-nowrap">
            <Download className="w-3.5 h-3.5 text-primary" />
            {modifiedCount} unsaved change{modifiedCount === 1 ? '' : 's'}
          </span>
          <M3Button
            size="sm"
            variant="text"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setDraft(structuredClone(original))}
          >
            Discard
          </M3Button>
          <M3Button
            size="sm"
            variant="filled"
            icon={<Save className="w-3.5 h-3.5" />}
            disabled={saving}
            onClick={handleSave}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </M3Button>
        </div>
      )}
    </div>
  );
};

const SectionCard: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({
  icon,
  title,
  children,
}) => (
  <section className="rounded-3xl bg-surface-container border border-outline-variant overflow-hidden m3-elev-1">
    <div className="px-5 py-3.5 bg-surface-low/80 border-b border-outline-variant flex items-center gap-2 text-sm font-semibold text-on-surface">
      <span className="text-primary">{icon}</span>
      {title}
    </div>
    <div className="divide-y divide-outline-variant/60">{children}</div>
  </section>
);

const FieldRow: React.FC<{ label: string; desc: string; children: React.ReactNode }> = ({
  label,
  desc,
  children,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3.5">
    <div>
      <div className="text-xs font-medium text-on-surface">{label}</div>
      <div className="text-[11px] text-on-surface-variant">{desc}</div>
    </div>
    {children}
  </div>
);

const SwitchRow: React.FC<{
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 px-5 py-3.5">
    <div>
      <div className="text-xs font-medium text-on-surface">{label}</div>
      <div className="text-[11px] text-on-surface-variant">{desc}</div>
    </div>
    <M3Switch checked={checked} onChange={onChange} label={label} />
  </div>
);

const NumberInput: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-[11px] font-medium text-on-surface-variant mb-1">{label}</label>
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value, 10) || 0)}
      className="w-full h-9 px-3 rounded-xl bg-surface-container border border-outline-variant text-xs font-mono tabular-nums text-on-surface focus:outline-none focus:border-primary"
    />
  </div>
);
