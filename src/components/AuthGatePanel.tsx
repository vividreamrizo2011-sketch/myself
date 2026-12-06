import { FormEvent, useEffect, useState } from 'react';
import { Lock, LogOut, ShieldCheck, UserCheck } from 'lucide-react';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

interface AuthGatePanelProps {
  mode: 'account' | 'admin';
  currentUser: SessionUser | null;
  onAuthenticated: (token: string, user: SessionUser) => void;
  onSignOut: () => void;
  onGoToControlPanel: () => void;
  onGoToAdmin: () => void;
}

export function AuthGatePanel({
  mode,
  currentUser,
  onAuthenticated,
  onSignOut,
  onGoToControlPanel,
  onGoToAdmin,
}: AuthGatePanelProps) {
  const [accountTab, setAccountTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [requiresAdminClaim, setRequiresAdminClaim] = useState<boolean | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'admin') return;
    let cancelled = false;
    setErrorMessage(null);
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setRequiresAdminClaim(Boolean(data.requiresAdminClaim));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRequiresAdminClaim(false);
          setErrorMessage('Unable to verify server authentication status.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const handleAccountSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const endpoint = accountTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        accountTab === 'register'
          ? { name, email, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMessage('Network error while contacting authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (requiresAdminClaim && adminPassword !== adminConfirmPassword) {
      setErrorMessage('Admin passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = requiresAdminClaim ? '/api/auth/admin-claim' : '/api/auth/admin-login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Admin authentication failed.');
        return;
      }
      setAdminPassword('');
      setAdminConfirmPassword('');
      setRequiresAdminClaim(false);
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMessage('Network error while verifying admin credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  // Account View when already signed in
  if (mode === 'account' && currentUser) {
    return (
      <section className="min-h-[calc(100vh-140px)] bg-[#0B0D10] py-16">
        <div className="mx-auto max-w-lg px-6">
          <div className="rounded-xl border border-white/10 bg-[#13171D] p-7 space-y-6">
            <div className="flex items-start gap-3">
              <UserCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-emerald-400 font-medium">Signed In</p>
                <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                  {currentUser.name}
                </h1>
                <p className="font-mono text-xs text-slate-400 mt-1">
                  {currentUser.email} <span aria-hidden="true">·</span>{' '}
                  <span className="capitalize">{currentUser.role}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onGoToControlPanel}
                className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Open Control Panel
              </button>
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={onGoToAdmin}
                  className="rounded-lg border border-white/15 bg-[#1B212B] px-4 py-2.5 text-xs font-semibold text-white hover:border-emerald-500 transition-colors"
                >
                  Open Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Admin Access Gate View
  if (mode === 'admin') {
    return (
      <section className="min-h-[calc(100vh-140px)] bg-[#0B0D10] py-16">
        <div className="mx-auto max-w-md px-6">
          <div className="rounded-xl border border-white/10 bg-[#13171D] p-7">
            <div className="flex items-center gap-2.5 mb-2">
              {requiresAdminClaim ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              ) : (
                <Lock className="w-5 h-5 text-emerald-400" />
              )}
              <p className="text-xs font-medium text-emerald-400">
                {requiresAdminClaim ? 'First-Run Admin Setup' : 'Restricted Access'}
              </p>
            </div>

            <h1 className="font-display text-2xl font-bold text-white mb-2">
              {requiresAdminClaim ? 'Claim Administrator Password' : 'Administrator Sign In'}
            </h1>
            <p className="text-xs leading-relaxed text-slate-400 mb-6">
              {requiresAdminClaim
                ? 'Set the initial administrator password for this instance. Once claimed, this setup locks automatically unless overridden by your server environment secret.'
                : 'Enter the server administrator password to unlock fleet container controls, bare-metal nodes, and promo coupon management.'}
            </p>

            {requiresAdminClaim === null ? (
              <p className="text-xs text-slate-400 py-4">Checking server authorization state...</p>
            ) : (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-gate-password"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Admin Password
                  </label>
                  <input
                    id="admin-gate-password"
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {requiresAdminClaim && (
                  <div>
                    <label
                      htmlFor="admin-gate-confirm"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Confirm Admin Password
                    </label>
                    <input
                      id="admin-gate-confirm"
                      type="password"
                      required
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder="Re-enter administrator password"
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}

                {errorMessage && (
                  <p role="alert" className="text-xs text-rose-400">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors"
                >
                  {submitting
                    ? 'Verifying...'
                    : requiresAdminClaim
                      ? 'Save Password & Enter Admin'
                      : 'Unlock Admin Panel'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Standard Login / Register View
  return (
    <section className="min-h-[calc(100vh-140px)] bg-[#0B0D10] py-16">
      <div className="mx-auto max-w-md px-6">
        <div className="rounded-xl border border-white/10 bg-[#13171D] p-7">
          <div
            role="tablist"
            aria-label="Account authentication mode"
            className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B0D10] p-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={accountTab === 'login'}
              onClick={() => {
                setAccountTab('login');
                setErrorMessage(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                accountTab === 'login'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={accountTab === 'register'}
              onClick={() => {
                setAccountTab('register');
                setErrorMessage(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                accountTab === 'register'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <h1 className="font-display text-2xl font-bold text-white mb-1.5">
            {accountTab === 'login' ? 'Sign in to BasaltHost' : 'Create a BasaltHost account'}
          </h1>
          <p className="text-xs text-slate-400 mb-6">
            {accountTab === 'login'
              ? 'Access your provisioned Minecraft containers, backups, and billing details.'
              : 'Register a customer account to manage deployed servers and console permissions.'}
          </p>

          <form onSubmit={handleAccountSubmit} className="space-y-4">
            {accountTab === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={accountTab === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-rose-400">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : accountTab === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
