import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { formatCmsError } from '../../services/portfolioService';

export function AccountSecurityEditor() {
  const {
    user,
    expressUsername,
    authMethod,
    authStatus,
    changeAdminCredentials,
  } = usePortfolio();

  const currentIdentifier =
    expressUsername || user?.displayName || user?.email || 'shagor.cst@gmail.com';

  const hasLinkedFirebasePassword = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password'),
  );

  const requiresCurrentPassword =
    (authMethod === 'password' && authStatus.hasCustomCredentials) ||
    (authStatus.backend === 'firebase' && hasLinkedFirebasePassword);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(currentIdentifier);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setNewUsername(currentIdentifier);
  }, [currentIdentifier]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const trimmedUser = newUsername.trim();
    if (trimmedUser.length < 3) {
      setStatus({ type: 'err', text: 'Username must be at least 3 characters.' });
      return;
    }
    if (newPassword.length < 8) {
      setStatus({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    if (requiresCurrentPassword && !currentPassword) {
      setStatus({ type: 'err', text: 'Please enter your current password.' });
      return;
    }

    setSaving(true);
    try {
      const result = await changeAdminCredentials({
        currentPassword,
        newUsername: trimmedUser,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatus({ type: 'ok', text: result.note });
    } catch (err) {
      setStatus({
        type: 'err',
        text: formatCmsError(err, 'Failed to update admin username and password.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const passwordStrong = newPassword.length >= 10 && /[A-Za-z]/.test(newPassword) && /[0-9]/.test(newPassword);

  return (
    <div className="space-y-6">
      {/* Current Session Summary */}
      <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 text-sky-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Admin Login Credentials &amp; Security</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Change the username and password used to sign in to the portfolio Admin Panel.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {authMethod === 'password'
                ? 'Signed in via Username & Password'
                : authMethod === 'firebase-password'
                  ? 'Signed in via Email & Password'
                  : 'Signed in via Google Admin'}
            </span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#071133]/70 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Username / Email
            </div>
            <div className="mt-1 truncate text-sm font-bold text-white">{currentIdentifier}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#071133]/70 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Storage Mode
            </div>
            <div className="mt-1 text-sm font-bold text-sky-300">
              {authStatus.backend === 'express'
                ? 'Local Node Server (scrypt)'
                : authStatus.backend === 'vercel'
                  ? 'Vercel Env Auth (ADMIN_USERNAME)'
                  : 'Firebase Cloud Auth'}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#071133]/70 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Custom Login Status
            </div>
            <div className="mt-1 text-sm font-bold text-emerald-300">
              {authStatus.hasCustomCredentials || hasLinkedFirebasePassword
                ? 'Configured'
                : 'Ready to configure'}
            </div>
          </div>
        </div>
      </div>

      {/* Change Username & Password Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h3 className="text-sm font-bold text-white">Change Username &amp; Password</h3>
        </div>

        {!requiresCurrentPassword && authStatus.backend !== 'vercel' && (
          <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            You are currently authenticated via Google Administrator sign-in. Set your custom username and password below so you can sign in directly with them next time.
          </div>
        )}

        {authStatus.backend === 'vercel' && (
          <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            You are signed in using Vercel Environment Variables (<strong>ADMIN_USERNAME</strong> and <strong>ADMIN_PASSWORD</strong>). To change your Vercel admin username or password, update those variables in Vercel Project Settings and redeploy.
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="acc-new-username" className="block text-xs font-semibold text-slate-300">
              New Username or Email
            </label>
            <input
              id="acc-new-username"
              type="text"
              required
              autoComplete="username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. shagor_admin or shagor.cst@gmail.com"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              {authStatus.backend === 'firebase'
                ? 'On Firebase static hosting, enter your administrator email (or a display username).'
                : '3–80 characters (letters, numbers, ., _, -, +, or @).'}
            </p>
          </div>

          {requiresCurrentPassword && (
            <div>
              <label htmlFor="acc-current-password" className="block text-xs font-semibold text-slate-300">
                Current Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="acc-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-300 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="acc-new-password" className="block text-xs font-semibold text-slate-300">
              New Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="acc-new-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-300 cursor-pointer"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {newPassword.length > 0 && (
              <p
                className={`mt-1 text-[11px] font-medium ${
                  passwordStrong
                    ? 'text-emerald-300'
                    : newPassword.length >= 8
                      ? 'text-sky-300'
                      : 'text-amber-200'
                }`}
              >
                {passwordStrong
                  ? 'Your password is strong.'
                  : newPassword.length >= 8
                    ? 'Good length — add numbers or mixed case for extra strength.'
                    : 'Must be at least 8 characters.'}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="acc-confirm-password" className="block text-xs font-semibold text-slate-300">
              Confirm New Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="acc-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-300 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {confirmPassword.length > 0 && (
              <p
                className={`mt-1 text-[11px] font-medium ${
                  confirmPassword === newPassword ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {confirmPassword === newPassword ? 'Passwords match.' : 'Passwords do not match.'}
              </p>
            )}
          </div>
        </div>

        {status && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
              status.type === 'ok'
                ? 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200'
                : 'border-rose-400/30 bg-rose-950/40 text-rose-200'
            }`}
          >
            {status.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Updating...' : 'Save Username & Password'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
