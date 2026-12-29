import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronUp,
  HardDrive,
  Network,
  Radio,
  ShieldCheck,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import { formatBytes, formatSpeed } from '../utils/format';

export const SpeedGraph: React.FC = () => {
  const { speedHistory, serverState, showGraph, setShowGraph } = useQbit();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 108;
  const padY = 10;

  const { dlPath, ulPath, dlArea, ulArea, maxSpeed, points } = useMemo(() => {
    const pts = speedHistory.length >= 2 ? speedHistory : [
      { ts: Date.now() - 1500, dl: serverState.dl_info_speed, ul: serverState.up_info_speed },
      { ts: Date.now(), dl: serverState.dl_info_speed, ul: serverState.up_info_speed },
    ];
    const maxVal = Math.max(
      1024 * 100,
      ...pts.map((p) => Math.max(p.dl, p.ul))
    ) * 1.15;

    const toXY = (val: number, i: number) => {
      const x = (i / Math.max(1, pts.length - 1)) * width;
      const y = height - padY - (val / maxVal) * (height - padY * 2);
      return [x, y] as const;
    };

    const buildLine = (key: 'dl' | 'ul') => {
      const coords = pts.map((p, i) => toXY(p[key], i));
      let d = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
      for (let i = 1; i < coords.length; i++) {
        const prev = coords[i - 1];
        const curr = coords[i];
        const cx = ((prev[0] + curr[0]) / 2).toFixed(1);
        d += ` C ${cx} ${prev[1].toFixed(1)}, ${cx} ${curr[1].toFixed(1)}, ${curr[0].toFixed(1)} ${curr[1].toFixed(1)}`;
      }
      const area = `${d} L ${width} ${height} L 0 ${height} Z`;
      return { line: d, area };
    };

    const dl = buildLine('dl');
    const ul = buildLine('ul');

    return {
      dlPath: dl.line,
      ulPath: ul.line,
      dlArea: dl.area,
      ulArea: ul.area,
      maxSpeed: maxVal,
      points: pts,
    };
  }, [speedHistory, serverState.dl_info_speed, serverState.up_info_speed]);

  if (!showGraph) return null;

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
  const connIcon =
    serverState.connection_status === 'connected' ? (
      <ShieldCheck className="w-3.5 h-3.5 text-dl" />
    ) : serverState.connection_status === 'firewalled' ? (
      <ShieldAlert className="w-3.5 h-3.5 text-warn" />
    ) : (
      <WifiOff className="w-3.5 h-3.5 text-error" />
    );

  return (
    <div className="mx-3 md:mx-5 mt-2.5 md:mt-3 mb-1 shrink-0 rounded-2xl md:rounded-3xl bg-surface-container border border-outline-variant p-2.5 md:p-4 m3-elev-1">
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 md:gap-2.5 lg:w-[300px] shrink-0">
          <div className="rounded-xl md:rounded-2xl bg-surface-low px-2.5 py-1.5 md:px-3 md:py-2.5 border border-outline-variant/60">
            <div className="flex items-center justify-between gap-1 text-[10px] md:text-[11px] font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 md:h-4 md:w-4 rounded-full bg-dl-container text-dl flex items-center justify-center">
                  <ArrowDown className="w-2.5 h-2.5" />
                </span>
                Download
              </span>
              <span className="sm:hidden font-mono tabular-nums text-[10px] opacity-80">
                {formatBytes(serverState.dl_info_data, 1)}
              </span>
            </div>
            <div className="mt-0.5 md:mt-1 text-sm md:text-base font-semibold font-mono tabular-nums text-dl tracking-tight">
              {formatSpeed(activePoint ? activePoint.dl : serverState.dl_info_speed)}
            </div>
            <div className="hidden sm:block text-[11px] text-on-surface-variant tabular-nums">
              Session {formatBytes(serverState.dl_info_data, 1)}
            </div>
          </div>

          <div className="rounded-xl md:rounded-2xl bg-surface-low px-2.5 py-1.5 md:px-3 md:py-2.5 border border-outline-variant/60">
            <div className="flex items-center justify-between gap-1 text-[10px] md:text-[11px] font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 md:h-4 md:w-4 rounded-full bg-ul-container text-ul flex items-center justify-center">
                  <ArrowUp className="w-2.5 h-2.5" />
                </span>
                Upload
              </span>
              <span className="sm:hidden font-mono tabular-nums text-[10px] opacity-80">
                {formatBytes(serverState.up_info_data, 1)}
              </span>
            </div>
            <div className="mt-0.5 md:mt-1 text-sm md:text-base font-semibold font-mono tabular-nums text-ul tracking-tight">
              {formatSpeed(activePoint ? activePoint.ul : serverState.up_info_speed)}
            </div>
            <div className="hidden sm:block text-[11px] text-on-surface-variant tabular-nums">
              Session {formatBytes(serverState.up_info_data, 1)}
            </div>
          </div>

          <div className="hidden sm:flex rounded-2xl bg-surface-low px-3 py-2 border border-outline-variant/60 items-center justify-between gap-2">
            <div>
              <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
                <HardDrive className="w-3 h-3" /> Free Disk
              </div>
              <div className="text-xs font-semibold font-mono tabular-nums text-on-surface mt-0.5">
                {formatBytes(serverState.free_space_on_disk, 2)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-on-surface-variant">Ratio</div>
              <div className="text-xs font-semibold font-mono tabular-nums text-on-surface mt-0.5">
                {serverState.global_ratio}
              </div>
            </div>
          </div>

          <div className="hidden sm:flex rounded-2xl bg-surface-low px-3 py-2 border border-outline-variant/60 items-center justify-between gap-2">
            <div>
              <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
                {connIcon}
                <span className="capitalize">{serverState.connection_status}</span>
              </div>
              <div className="text-xs font-mono tabular-nums text-on-surface mt-0.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1" title="DHT Nodes">
                  <Radio className="w-3 h-3 text-on-surface-variant" />
                  {serverState.dht_nodes}
                </span>
                <span className="inline-flex items-center gap-1" title="Peer connections">
                  <Network className="w-3 h-3 text-on-surface-variant" />
                  {serverState.total_peer_connections}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0 relative rounded-xl md:rounded-2xl bg-surface-low border border-outline-variant/60 px-2.5 py-1.5 md:px-3 md:py-2">
          <div className="flex items-center justify-between text-[10px] md:text-[11px] text-on-surface-variant mb-1 gap-2">
            <div className="flex items-center gap-2 md:gap-3 min-w-0">
              <span className="font-medium text-on-surface truncate">Live Throughput</span>
              <span className="sm:hidden inline-flex items-center gap-1.5 font-mono tabular-nums text-[10px] text-on-surface-variant">
                {connIcon}
                {formatBytes(serverState.free_space_on_disk, 1)} · R {serverState.global_ratio}
              </span>
              <span className="hidden sm:inline font-mono tabular-nums text-on-surface-variant">
                Peak {formatSpeed(maxSpeed / 1.15)}
              </span>
            </div>
            <div className="flex items-center gap-2 md:gap-3 shrink-0">
              {activePoint && (
                <span className="font-mono tabular-nums text-on-surface bg-surface-high px-2 py-0.5 rounded-full text-[10px]">
                  ↓ {formatSpeed(activePoint.dl)} · ↑ {formatSpeed(activePoint.ul)}
                </span>
              )}
              <button
                onClick={() => setShowGraph(false)}
                className="inline-flex items-center gap-0.5 text-[11px] text-on-surface-variant hover:text-on-surface cursor-pointer"
                title="Collapse stats banner"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Hide</span>
              </button>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="w-full h-[56px] md:h-[94px] select-none cursor-crosshair overflow-visible"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const idx = Math.round(ratio * (points.length - 1));
              setHoverIdx(idx);
            }}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--md-dl)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--md-dl)" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="ulGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--md-ul)" stopOpacity="0.24" />
                <stop offset="100%" stopColor="var(--md-ul)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={r}
                x1={0}
                x2={width}
                y1={height * r}
                y2={height * r}
                stroke="var(--md-outline-variant)"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            ))}

            <path d={ulArea} fill="url(#ulGrad)" />
            <path d={dlArea} fill="url(#dlGrad)" />
            <path d={ulPath} fill="none" stroke="var(--md-ul)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <path d={dlPath} fill="none" stroke="var(--md-dl)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />

            {hoverIdx !== null && points[hoverIdx] && (
              <line
                x1={(hoverIdx / Math.max(1, points.length - 1)) * width}
                x2={(hoverIdx / Math.max(1, points.length - 1)) * width}
                y1={0}
                y2={height}
                stroke="var(--md-outline)"
                strokeWidth="1"
                strokeDasharray="2 2"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
