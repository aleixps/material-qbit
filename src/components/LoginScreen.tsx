import React, { useState } from 'react';
import { ArrowDownToLine, Lock, Sparkles, User, Sun, Moon } from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import { M3Button, M3IconButton } from './ui/M3';

export const LoginScreen: React.FC = () => {
  const { login, loginError, enterDemoMode, theme, toggleTheme } = useQbit();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await login(username, password);
    setSubmitting(false);
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center p-6 bg-surface relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[620px] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--md-primary) 0%, transparent 70%)' }}
      />

      <div className="absolute top-4 right-4">
        <M3IconButton variant="tonal" onClick={toggleTheme} title="Toggle dark/light theme">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </M3IconButton>
      </div>

      <div className="relative z-10 w-full max-w-[400px] rounded-[28px] bg-surface-container border border-outline-variant p-8 m3-elev-3 animate-dialog-in">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-14 w-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mb-4 m3-elev-1">
            <ArrowDownToLine className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-on-surface">Material qBit</h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Sign in to your qBittorrent WebUI server
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className="w-full h-11 pl-10 pr-3.5 rounded-2xl bg-surface-low border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                placeholder="admin"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full h-11 pl-10 pr-3.5 rounded-2xl bg-surface-low border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                placeholder="••••••••"
              />
            </div>
          </div>

          {loginError && (
            <div className="rounded-2xl bg-error-container px-3.5 py-2.5 text-xs text-error">
              {loginError}
            </div>
          )}

          <M3Button
            type="submit"
            variant="filled"
            size="lg"
            disabled={submitting}
            className="w-full mt-2"
          >
            {submitting ? 'Connecting…' : 'Sign in'}
          </M3Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-outline-variant" />
          <span className="text-[11px] uppercase tracking-wider text-on-surface-variant">or</span>
          <div className="h-px flex-1 bg-outline-variant" />
        </div>

        <M3Button
          type="button"
          variant="tonal"
          size="lg"
          onClick={enterDemoMode}
          icon={<Sparkles className="w-4 h-4" />}
          className="w-full"
        >
          Launch Interactive Demo Mode
        </M3Button>

        <p className="mt-4 text-center text-[11px] text-on-surface-variant leading-relaxed">
          Drop-in Alternative WebUI for qBittorrent 4.x & 5.x.<br />
          Demo mode simulates live torrents locally without touching your server.
        </p>
      </div>
    </div>
  );
};
