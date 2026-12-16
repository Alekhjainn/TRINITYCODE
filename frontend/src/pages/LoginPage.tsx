import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, HelpCircle, KeyRound, Loader2, Moon, Shield, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getPortalHome, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ApiError, apiRequest } from '../lib/api';
import { captureUtmFromUrl, type UtmAttribution } from '../lib/utm';
import { CookieBanner } from '../components/ui/CookieBanner';
import { CopyButton } from '../components/ui/CopyButton';
import { FloatingSupport } from '../components/ui/FloatingSupport';
import { FormAlert } from '../components/ui/FormAlert';

interface DemoAccount {
  role: string;
  role_name: string;
  name: string;
  email: string;
  password: string;
  identifier?: string | null;
}

const ROLE_NOTES: Record<string, string> = {
  admin: 'Managers present, tower attendance, room changes & FAQs',
  student: 'Personal Attendance QR, Student ID, room changes & sports',
  hostel_manager: 'Towers T1-T5, present/absent list & cleaning approvals',
  sports_staff: 'Courts, bookings & gear rentals',
};

export function LoginPage() {
  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('student@campusgrid.demo');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [utm, setUtm] = useState<UtmAttribution | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    if (user) {
      navigate(getPortalHome(user.role), { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    setUtm(captureUtmFromUrl());
  }, []);

  useEffect(() => {
    const loadDemoAccounts = async () => {
      try {
        const res = await apiRequest<{ enabled: boolean; accounts: DemoAccount[] }>(
          '/auth/demo-accounts'
        );
        if (res.enabled && res.accounts.length > 0) {
          setDemoAccounts(res.accounts);
          const defaultStudent =
            res.accounts.find((a) => a.role === 'student') ?? res.accounts[0];
          setEmail(defaultStudent.email);
          setPassword(defaultStudent.password);
        }
      } catch {
        // Backend offline or demo accounts disabled
      }
    };
    void loadDemoAccounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Enter both an institutional email address and password to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      navigate(getPortalHome(signedInUser.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the CampusGrid API server. Confirm the backend is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas-light text-zinc-900 dark:bg-canvas-dark dark:text-zinc-100">
      <a
        href="#login-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-pine-700 focus:px-4 py-2 text-sm font-semibold text-white"
      >
        Skip to sign in form
      </a>

      <header className="sticky top-0 z-30 border-b border-borderc-light bg-surface-light/95 backdrop-blur-sm dark:border-borderc-dark dark:bg-surface-dark/95">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-700 text-white">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight">CampusGrid</span>
              <span className="ml-2 hidden text-xs text-zinc-500 sm:inline dark:text-zinc-400">
                Campus &amp; Hostel Operations
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/help"
              className="inline-flex items-center gap-1.5 rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Help &amp; FAQ</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex rounded-lg border border-borderc-light bg-white p-2 text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main
        id="login-main"
        className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-16"
      >
        <section className="lg:col-span-6">
          <div className="rounded-2xl border border-borderc-light bg-surface-light p-6 shadow-sm sm:p-8 dark:border-borderc-dark dark:bg-surface-dark">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Portal Sign In
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Sign in with institutional credentials to access the assigned role workspace.
            </p>

            {error && (
              <div className="mt-5">
                <FormAlert
                  type="error"
                  title="Sign-in failed"
                  message={error}
                  nextStep="Verify email formatting, password case, or confirm account activation with an administrator."
                  onDismiss={() => setError(null)}
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
                >
                  Institutional Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3.5 py-2.5 text-sm text-zinc-900 focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-600/20 dark:border-borderc-dark dark:bg-canvas-dark dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter portal password"
                    className="w-full rounded-lg border border-borderc-light bg-canvas-light py-2.5 pl-3.5 pr-10 text-sm text-zinc-900 focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-600/20 dark:border-borderc-dark dark:bg-canvas-dark dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-pine-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Signing in...' : 'Sign In to Portal'}</span>
              </button>
            </form>

            {utm && (utm.utm_source || utm.utm_campaign) && (
              <p className="mt-4 rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 font-mono text-[11px] text-zinc-500 dark:border-borderc-dark dark:bg-canvas-dark dark:text-zinc-400">
                Campaign ref: {utm.utm_source ?? 'direct'} / {utm.utm_medium ?? 'none'} /{' '}
                {utm.utm_campaign ?? 'general'}
              </p>
            )}
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Demo Accounts (Local Development)
              </h2>
              {demoAccounts[0]?.password && (
                <div className="flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-pine-700 dark:text-orchid-300" />
                  <code className="rounded bg-canvas-light px-2 py-0.5 font-mono text-xs text-[#24132B] dark:bg-canvas-dark dark:text-orchid-100">
                    {demoAccounts[0].password}
                  </code>
                  <CopyButton value={demoAccounts[0].password} compact />
                </div>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-orchid-200/80">
              {demoAccounts.length > 0
                ? 'Click any role card below to populate both email and demo password.'
                : 'Start the Laravel backend on port 8000 to load local demo accounts.'}
            </p>

            <div className="mt-4 space-y-2.5">
              {demoAccounts.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword(acct.password);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 ${
                    email === acct.email
                      ? 'border-pine-600 bg-pine-50 dark:border-orchid-400 dark:bg-pine-800/40'
                      : 'border-borderc-light bg-canvas-light hover:border-orchid-300 dark:border-borderc-dark dark:bg-canvas-dark dark:hover:border-orchid-400/50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#24132B] dark:text-white">
                      {acct.role_name} · {acct.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-600 dark:text-orchid-200/75">
                      {ROLE_NOTES[acct.role] ?? 'Portal access'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-xs text-pine-700 dark:text-orchid-300">
                      {acct.email}
                    </span>
                    <span className="block font-mono text-[11px] text-zinc-500">
                      Pass: {acct.password}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-borderc-light bg-surface-light p-5 text-xs leading-relaxed text-zinc-600 dark:border-borderc-dark dark:bg-surface-dark dark:text-zinc-400">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Server-Enforced Access Control
            </p>
            <p className="mt-1">
              Every API endpoint validates role permissions on the backend. Student QR passes
              separate daily attendance tokens from gate entry and exit tokens.
            </p>
          </div>
        </aside>
      </main>

      <FloatingSupport />
      <CookieBanner />
    </div>
  );
}
