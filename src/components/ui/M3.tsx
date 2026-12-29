import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { TorrentState } from '../../types/qbit';
import { getStateMeta } from '../../utils/format';

export interface M3ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'filled' | 'tonal' | 'outlined' | 'text' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const M3Button: React.FC<M3ButtonProps> = ({
  variant = 'tonal',
  size = 'md',
  icon,
  children,
  className = '',
  ...rest
}) => {
  const sizeCls =
    size === 'sm'
      ? 'h-8 px-3 text-xs gap-1.5 rounded-full'
      : size === 'lg'
        ? 'h-11 px-5 text-sm gap-2 rounded-full'
        : 'h-9 px-4 text-[13px] gap-1.5 rounded-full';

  const variantCls = {
    filled:
      'bg-primary text-on-primary hover:brightness-108 m3-elev-1 font-medium',
    tonal:
      'bg-secondary-container text-on-secondary-container hover:bg-surface-highest font-medium',
    outlined:
      'border border-outline-variant bg-transparent text-on-surface hover:bg-surface-high font-medium',
    text:
      'bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-high font-medium',
    danger:
      'bg-error-container text-error hover:brightness-110 font-medium',
  }[variant];

  return (
    <button
      className={`m3-state inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${sizeCls} ${variantCls} ${className}`}
      {...rest}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      {children}
    </button>
  );
};

export interface M3IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'standard' | 'tonal' | 'filled' | 'danger';
  size?: 'sm' | 'md';
  active?: boolean;
}

export const M3IconButton: React.FC<M3IconButtonProps> = ({
  variant = 'standard',
  size = 'md',
  active = false,
  className = '',
  children,
  ...rest
}) => {
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const style = active
    ? 'bg-primary-container text-on-primary-container'
    : {
        standard: 'text-on-surface-variant hover:text-on-surface hover:bg-surface-high',
        tonal: 'bg-surface-high text-on-surface hover:bg-surface-highest',
        filled: 'bg-primary text-on-primary hover:brightness-110 m3-elev-1',
        danger: 'text-error hover:bg-error-container',
      }[variant];

  return (
    <button
      className={`m3-state inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${dim} ${style} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const M3Switch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}> = ({ checked, onChange, disabled, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer disabled:opacity-40 ${
      checked
        ? 'bg-primary border-primary'
        : 'bg-surface-highest border-outline/40'
    }`}
  >
    <span
      className={`inline-block rounded-full transition-all duration-200 ${
        checked
          ? 'translate-x-[23px] h-5 w-5 bg-on-primary shadow-sm'
          : 'translate-x-[4px] h-4 w-4 bg-on-surface-variant'
      }`}
    />
  </button>
);

export const M3Progress: React.FC<{
  value: number; // 0..1
  tone?: 'dl' | 'ul' | 'primary' | 'warn' | 'error' | 'neutral';
  height?: 'xs' | 'sm' | 'md';
}> = ({ value, tone = 'primary', height = 'sm' }) => {
  const pct = Math.max(0, Math.min(100, value * 100));
  const hCls = height === 'xs' ? 'h-1' : height === 'md' ? 'h-2' : 'h-1.5';
  const barCls = {
    dl: 'bg-dl',
    ul: 'bg-ul',
    primary: 'bg-primary',
    warn: 'bg-warn',
    error: 'bg-error',
    neutral: 'bg-on-surface-variant/60',
  }[tone];

  return (
    <div className={`w-full overflow-hidden rounded-full bg-surface-highest ${hCls}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-out ${barCls}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const StateBadge: React.FC<{ state: TorrentState; compact?: boolean }> = ({ state, compact }) => {
  const meta = getStateMeta(state);
  const styles = {
    dl: 'bg-dl-container text-dl',
    ul: 'bg-ul-container text-ul',
    primary: 'bg-primary-container text-on-primary-container',
    warn: 'bg-warn-container text-warn',
    error: 'bg-error-container text-error',
    neutral: 'bg-surface-high text-on-surface-variant',
  }[meta.tone];

  const dot = {
    dl: 'bg-dl',
    ul: 'bg-ul',
    primary: 'bg-primary',
    warn: 'bg-warn',
    error: 'bg-error',
    neutral: 'bg-on-surface-variant',
  }[meta.tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${styles}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full shrink-0 ${dot} ${
          meta.isActive ? 'animate-pulse' : ''
        }`}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
};

export const M3Dialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children, footer }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-dialog-in w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-[28px] bg-surface-container border border-outline-variant m3-elev-3 overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-on-surface">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-on-surface-variant">{subtitle}</p>}
          </div>
          <M3IconButton size="sm" onClick={onClose} aria-label="Close">
            <X className="w-4 h-4" />
          </M3IconButton>
        </div>
        <div className="px-6 pb-5 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-outline-variant bg-surface-low/60">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
