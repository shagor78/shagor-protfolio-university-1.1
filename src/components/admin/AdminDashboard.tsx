import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Cloud,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FolderGit2,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  ThumbsUp,
  Upload,
  UserCheck,
} from 'lucide-react';
import { BlogComment } from '../../data/resumeData';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  exportPortfolioBackup,
  fetchBlogComments,
  fetchContactMessages,
  formatCmsError,
  importPortfolioBackup,
  isFirebaseAdminSessionActive,
  PortfolioBackupBundle,
  syncLocalAndCloudPortfolio,
} from '../../services/portfolioService';
import {
  computeBlogAnalytics,
  isValidAdminLoginIdentifier,
} from '../../utils/cmsValidation';
import { ThemeMode } from '../../utils/portfolioLogic';
import { ShagorLogoMark } from '../TechIcons';
import { AccountSecurityEditor } from './AccountSecurityEditor';
import { AdminAnalyticsCharts } from './AdminAnalyticsCharts';
import {
  BlogPostsEditor,
  EducationEditor,
  ExperienceEditor,
  HeroStackTilesEditor,
  HeroStatsEditor,
  ProjectsEditor,
  SkillsEditor,
  TrainingCoursesEditor,
} from './CollectionEditors';
import { InboxEditor } from './InboxEditor';
import { NavEditor } from './NavEditor';
import {
  AboutCopyEditor,
  HeroCopyEditor,
  ProfileNavbarEditor,
  SectionHeadingEditor,
} from './SiteSettingsEditors';

type AdminTabId =
  | 'overview'
  | 'account'
  | 'navbar'
  | 'site'
  | 'hero'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'blog'
  | 'inbox';

interface AdminDashboardProps {
  onBackToSite: () => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

export function AdminDashboard({
  onBackToSite,
  theme,
  onThemeChange,
}: AdminDashboardProps) {
  const {
    content,
    publicContent,
    authReady,
    user,
    expressUsername,
    isAdmin,
    authStatus,
    authError,
    loadWarning,
    signInAdmin,
    signInWithCredentials,
    setupFirstAdminCredentials,
    signOutAdmin,
    refreshContent,
    initializeSeedData,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [signingIn, setSigningIn] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginConfirmPassword, setLoginConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [localLoginError, setLocalLoginError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [unreadInboxCount, setUnreadInboxCount] = useState<number>(0);
  const [blogComments, setBlogComments] = useState<BlogComment[]>([]);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [firebaseAdminReady, setFirebaseAdminReady] = useState<boolean>(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setFirebaseAdminReady(false);
      return;
    }
    isFirebaseAdminSessionActive()
      .then((ok) => {
        if (active) setFirebaseAdminReady(ok);
      })
      .catch(() => {
        if (active) setFirebaseAdminReady(false);
      });
    return () => {
      active = false;
    };
  }, [user, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchContactMessages()
      .then((msgs) => {
        setUnreadInboxCount(msgs.filter((m) => m.status === 'unread').length);
      })
      .catch(() => {});
  }, [isAdmin, firebaseAdminReady]);

  useEffect(() => {
    if (!isAdmin) return;
    const ids = content.blogPosts.slice(0, 40).map((p) => p.id);
    if (ids.length === 0) {
      setBlogComments([]);
      return;
    }
    fetchBlogComments(ids)
      .then((list) => setBlogComments(list))
      .catch(() => {});
  }, [isAdmin, content.blogPosts]);

  const commentCountByPost = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of blogComments) {
      map[c.postId] = (map[c.postId] || 0) + 1;
    }
    return map;
  }, [blogComments]);

  const handleGoogleSignIn = async () => {
    setLocalLoginError(null);
    setSigningIn(true);
    try {
      await signInAdmin();
    } catch {
      // authError populated by context
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalLoginError(null);

    if (setupMode) {
      if (loginUsername.trim().length < 3) {
        setLocalLoginError('Username must be at least 3 characters.');
        return;
      }
      if (loginPassword.length < 8) {
        setLocalLoginError('Password must be at least 8 characters.');
        return;
      }
      if (loginPassword !== loginConfirmPassword) {
        setLocalLoginError('Passwords do not match.');
        return;
      }
      setSigningIn(true);
      try {
        await setupFirstAdminCredentials(loginUsername, loginPassword);
        setLoginPassword('');
        setLoginConfirmPassword('');
      } catch (err) {
        setLocalLoginError(err instanceof Error ? err.message : 'Failed to create login.');
      } finally {
        setSigningIn(false);
      }
      return;
    }

    setSigningIn(true);
    try {
      await signInWithCredentials(loginUsername, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setLocalLoginError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedOrReset = async () => {
    setSeeding(true);
    setSeedError(null);
    setConfirmReset(false);
    try {
      await initializeSeedData();
    } catch (err) {
      setSeedError(formatCmsError(err, 'Failed to restore missing default items.'));
    } finally {
      setSeeding(false);
    }
  };

  const handleSyncWithCloud = async () => {
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const result = await syncLocalAndCloudPortfolio();
      await refreshContent();
      setSyncMessage({ type: 'ok', text: result.note });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: formatCmsError(err, 'Cloud sync requires Google Admin sign-in.'),
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleDownloadBackup = async () => {
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const bundle = await exportPortfolioBackup();
      const json = JSON.stringify(bundle, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `shagor-portfolio-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSyncMessage({
        type: 'ok',
        text: `Downloaded full backup (${bundle.content.blogPosts.length} blog posts, ${bundle.content.projects.length} projects, ${bundle.content.trainingCourses.length} certificates).`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: formatCmsError(err, 'Failed to export backup.'),
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleRestoreBackupFile = async (file: File | undefined) => {
    if (!file) return;
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Partial<PortfolioBackupBundle>;
      await importPortfolioBackup(parsed, 'merge');
      await refreshContent();
      const count = Array.isArray(parsed.content?.blogPosts) ? parsed.content.blogPosts.length : 0;
      setSyncMessage({
        type: 'ok',
        text: `Backup restored and merged cleanly (${count} blog posts included; existing posts preserved).`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: formatCmsError(err, 'Invalid backup file or restore failed.'),
      });
    } finally {
      setSyncBusy(false);
      if (backupInputRef.current) {
        backupInputRef.current.value = '';
      }
    }
  };

  const isLight = theme === 'light';

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#34374a] p-6 text-slate-200">
        <div className="text-sm font-medium">Checking administrator session...</div>
      </div>
    );
  }

  if (!isAdmin) {
    const isFirebaseStatic = authStatus.backend === 'firebase';
    const canOfferFirstSetup = authStatus.backend === 'express' && !authStatus.hasCustomCredentials;
    const isUsernameValid = isValidAdminLoginIdentifier(loginUsername, authStatus.backend);
    const isPasswordStrong = loginPassword.length >= 8;
    const displayedLoginError = localLoginError || authError;

    return (
      <div
        data-admin-login="true"
        className="flex min-h-screen items-center justify-center bg-[#34374a] px-4 py-10 text-white"
      >
        <div
          data-testid="admin-login-card"
          className="relative w-full max-w-[820px] overflow-hidden rounded-2xl bg-[#45485f] px-6 py-11 shadow-[0_32px_80px_rgba(12,14,28,0.58)] sm:px-14 sm:py-14"
        >
          {/* Top-Left Overlapping Organic Curves Artwork */}
          <svg
            aria-hidden="true"
            viewBox="0 0 280 280"
            className="pointer-events-none absolute left-0 top-0 h-44 w-44 select-none sm:h-60 sm:w-60"
          >
            <path
              d="M0 0 H210 C190 120, 120 175, 0 185 Z"
              fill="#3558a5"
              fillOpacity="0.65"
            />
            <path
              d="M0 0 H145 C140 135, 95 210, 0 235 Z"
              fill="#197897"
              fillOpacity="0.72"
            />
            <path
              d="M0 0 H85 C105 90, 102 185, 70 250 C35 245, 10 218, 0 175 Z"
              fill="#2a8697"
              fillOpacity="0.82"
            />
          </svg>

          {/* Top-Right Compact Controls */}
          <div className="relative z-10 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Portfolio</span>
            </button>
          </div>

          {/* Centered Brand Header */}
          <div className="relative z-10 mt-1 flex flex-col items-center text-center">
            <div className="flex items-center gap-2.5">
              <ShagorLogoMark className="h-8 w-8" />
              <span className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                {content.settings.brandName}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-slate-300/90">
              Fast &amp; Easy Portfolio Management
            </p>
            <h1 className="mt-7 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {setupMode ? 'Create Admin Login' : 'Welcome Back!'}
            </h1>
          </div>

          <div className="relative z-10 mx-auto mt-7 w-full max-w-[330px] space-y-5">
            {isFirebaseStatic && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={signingIn}
                  className="flex w-full items-center justify-center gap-2 rounded-[5px] bg-[#2be0dc] py-2.5 text-sm font-semibold text-[#152436] shadow-lg shadow-[#2be0dc]/20 transition-all hover:bg-[#41ece8] disabled:opacity-60 cursor-pointer"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google Admin'}</span>
                </button>
                <p className="text-center text-[11px] text-slate-300/85">
                  Recommended for Vercel / live site (<span className="text-[#2be0dc]">shagor.cst@gmail.com</span>)
                </p>

                {displayedLoginError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-300/35 bg-rose-950/50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
                  >
                    {displayedLoginError}
                  </div>
                )}

                {user && !isAdmin && (
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-rose-300/25 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign out ({user.email})</span>
                  </button>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <span className="h-px flex-1 bg-white/15" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300/70">
                    or email &amp; password
                  </span>
                  <span className="h-px flex-1 bg-white/15" />
                </div>
              </div>
            )}

            {/* Centered Underline Form */}
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-login-username"
                  className="block text-[11px] font-medium text-slate-300"
                >
                  {isFirebaseStatic ? 'Admin Email' : 'Username or Email'}
                </label>
                <div className="relative mt-1 border-b border-white/45 pb-1.5 transition-colors focus-within:border-[#2be0dc]">
                  <input
                    id="admin-login-username"
                    type={isFirebaseStatic ? 'email' : 'text'}
                    required
                    autoComplete="username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder={isFirebaseStatic ? 'shagor.cst@gmail.com' : 'Enter admin username'}
                    className="w-full bg-transparent pr-7 text-sm text-white placeholder:text-slate-300/45 focus:outline-none"
                  />
                  {isUsernameValid && (
                    <Check
                      className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2be0dc]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div
                  className={`mt-1 min-h-[16px] text-[11px] font-medium ${
                    isUsernameValid
                      ? 'text-[#2be0dc]'
                      : isFirebaseStatic && loginUsername.trim().length > 0
                        ? 'text-amber-200'
                        : 'text-[#2be0dc]'
                  }`}
                >
                  {isUsernameValid
                    ? 'Perfect!'
                    : isFirebaseStatic && loginUsername.trim().length > 0
                      ? 'Enter full admin email (e.g. shagor.cst@gmail.com)'
                      : ''}
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-[11px] font-medium text-slate-300"
                >
                  Password
                </label>
                <div className="relative mt-1 border-b border-white/45 pb-1.5 transition-colors focus-within:border-[#2be0dc]">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={setupMode ? 'new-password' : 'current-password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-transparent pr-8 text-sm text-white placeholder:text-slate-300/45 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#2be0dc] transition-opacity hover:opacity-80 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <div className="mt-1 min-h-[16px] text-[11px] font-medium text-[#2be0dc]">
                  {isPasswordStrong
                    ? 'Your password is strong.'
                    : loginPassword.length > 0
                      ? 'Enter at least 8 characters.'
                      : ''}
                </div>
              </div>

              {setupMode && (
                <div>
                  <label
                    htmlFor="admin-login-confirm-password"
                    className="block text-[11px] font-medium text-slate-300"
                  >
                    Confirm Password
                  </label>
                  <div className="relative mt-1 border-b border-white/45 pb-1.5 transition-colors focus-within:border-[#2be0dc]">
                    <input
                      id="admin-login-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={loginConfirmPassword}
                      onChange={(e) => setLoginConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full bg-transparent pr-7 text-sm text-white placeholder:text-slate-300/45 focus:outline-none"
                    />
                    {loginConfirmPassword.length >= 8 &&
                      loginConfirmPassword === loginPassword && (
                        <Check
                          className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2be0dc]"
                          aria-hidden="true"
                        />
                      )}
                  </div>
                </div>
              )}

              {!isFirebaseStatic && displayedLoginError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300/35 bg-rose-950/50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
                >
                  {displayedLoginError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className={
                  isFirebaseStatic
                    ? 'mt-2 flex w-full items-center justify-center rounded-[5px] border border-white/25 bg-white/10 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/15 disabled:opacity-60 cursor-pointer'
                    : 'mt-2 w-full rounded-[5px] bg-[#2be0dc] py-2.5 text-sm font-semibold text-[#152436] shadow-lg shadow-[#2be0dc]/20 transition-all hover:bg-[#41ece8] disabled:opacity-60 cursor-pointer'
                }
              >
                {signingIn
                  ? 'Please wait...'
                  : setupMode
                    ? 'Save & Sign in'
                    : isFirebaseStatic
                      ? 'Sign in with Email & Password'
                      : 'Sign in'}
              </button>

              <div className="flex flex-col items-center gap-2.5 pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((prev) => !prev)}
                  className="text-xs font-medium text-slate-200 transition-colors hover:text-[#2be0dc] cursor-pointer"
                >
                  Forget My Password
                </button>

                {canOfferFirstSetup && (
                  <button
                    type="button"
                    onClick={() => {
                      setSetupMode((prev) => !prev);
                      setLocalLoginError(null);
                    }}
                    className="text-xs font-semibold text-[#2be0dc] underline-offset-4 hover:underline cursor-pointer"
                  >
                    {setupMode
                      ? 'Already have credentials? Sign in'
                      : 'First time? Set Username & Password'}
                  </button>
                )}

                {showForgotHelp && (
                  <div className="w-full rounded-lg border border-white/15 bg-[#383b50] px-3.5 py-2.5 text-left text-[11px] leading-relaxed text-slate-200">
                    {authStatus.backend === 'vercel' ? (
                      <>
                        Set or update <strong>ADMIN_USERNAME</strong> and <strong>ADMIN_PASSWORD</strong> in your <strong>Vercel Project Settings → Environment Variables</strong> and redeploy.
                      </>
                    ) : (
                      <>
                        Sign in using your verified <strong>Google Administrator</strong> account (<strong>shagor.cst@gmail.com</strong>), then open <strong>Username &amp; Password</strong> inside the Admin Panel to set or update a password anytime.
                      </>
                    )}
                  </div>
                )}
              </div>

              {!isFirebaseStatic && (
                <div className="pt-2">
                  <div className="flex items-center gap-3 pb-3">
                    <span className="h-px flex-1 bg-white/15" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300/70">
                      or
                    </span>
                    <span className="h-px flex-1 bg-white/15" />
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={signingIn}
                    className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10 disabled:opacity-60 cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-[#2be0dc]" aria-hidden="true" />
                    <span>Sign in with Google Admin</span>
                  </button>

                  {user && !isAdmin && (
                    <button
                      type="button"
                      onClick={() => void signOutAdmin()}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-[5px] border border-rose-300/25 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out ({user.email})</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>

          {/* Bottom Centered Footer Links */}
          <div className="relative z-10 mt-10 flex items-center justify-center gap-3 text-[11px] text-slate-300/80">
            <button
              type="button"
              onClick={onBackToSite}
              className="hover:text-white cursor-pointer"
            >
              Back to Portfolio
            </button>
            <span aria-hidden="true">|</span>
            <span>Admin Security</span>
          </div>
        </div>
      </div>
    );
  }

  const blogAnalytics = computeBlogAnalytics(content.blogPosts);

  const navGroups: {
    heading: string;
    items: { id: AdminTabId; label: string; icon: React.ReactNode; badge?: number; badgeTone?: 'rose' | 'sky' }[];
  }[] = [
    {
      heading: 'Workspace',
      items: [
        { id: 'overview', label: 'Dashboard Overview', icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
        { id: 'account', label: 'Username & Password', icon: <KeyRound className="h-4 w-4" aria-hidden="true" /> },
      ],
    },
    {
      heading: 'Site Structure',
      items: [
        { id: 'navbar', label: 'Navigation Bar', icon: <Menu className="h-4 w-4" aria-hidden="true" />, badge: content.navItems.length, badgeTone: 'sky' },
        { id: 'site', label: 'Brand & Resume PDF', icon: <Globe className="h-4 w-4" aria-hidden="true" /> },
        { id: 'hero', label: 'Hero & Tech Grid', icon: <Sparkles className="h-4 w-4" aria-hidden="true" /> },
        { id: 'about', label: 'About, Edu & Certs', icon: <Award className="h-4 w-4" aria-hidden="true" /> },
      ],
    },
    {
      heading: 'Portfolio Content',
      items: [
        { id: 'experience', label: 'Experience Tabs', icon: <Briefcase className="h-4 w-4" aria-hidden="true" /> },
        { id: 'projects', label: 'Projects', icon: <FolderGit2 className="h-4 w-4" aria-hidden="true" /> },
        { id: 'skills', label: 'Technical Skills', icon: <Cpu className="h-4 w-4" aria-hidden="true" /> },
      ],
    },
    {
      heading: 'Social & Inbox',
      items: [
        { id: 'blog', label: 'Blog Posts', icon: <BookOpen className="h-4 w-4" aria-hidden="true" />, badge: content.blogPosts.length, badgeTone: 'sky' },
        { id: 'inbox', label: 'Contact & Inbox', icon: <Inbox className="h-4 w-4" aria-hidden="true" />, badge: unreadInboxCount, badgeTone: 'rose' },
      ],
    },
  ];

  const allTabs = navGroups.flatMap((g) => g.items);
  const currentTabMeta = allTabs.find((t) => t.id === activeTab) || allTabs[0];
  const totalSkillsCount = content.skillCategories.reduce((sum, c) => sum + c.skills.length, 0);

  return (
    <div
      data-theme={theme}
      className={`portfolio-theme-root flex min-h-screen ${
        isLight ? 'bg-[#fdf6f0] text-[#1f1d24]' : 'bg-[#060f2e] text-slate-100'
      }`}
    >
      {/* Full-Height SaaS Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col lg:justify-between border-r border-white/10 bg-[#050c26] lg:sticky lg:top-0 lg:h-screen">
        <div className="flex flex-col overflow-y-auto px-3.5 py-5">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2.5 pb-5 border-b border-white/10">
            <ShagorLogoMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-white">
                {content.settings.brandName} Studio
              </div>
              <div className="text-[11px] font-medium text-sky-400">
                Portfolio CMS
              </div>
            </div>
          </div>

          {/* Grouped Navigation */}
          <nav aria-label="Admin dashboard sections" className="mt-5 space-y-5">
            {navGroups.map((group) => (
              <div key={group.heading}>
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {group.heading}
                </div>
                <div className="mt-1.5 space-y-1">
                  {group.items.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 text-white border border-sky-400/35'
                            : 'text-slate-300 border border-transparent hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className={active ? 'text-sky-300' : 'text-slate-400'}>
                            {tab.icon}
                          </span>
                          <span className="truncate">{tab.label}</span>
                        </span>
                        {typeof tab.badge === 'number' && tab.badge > 0 && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              tab.badgeTone === 'rose'
                                ? 'bg-rose-500 text-white'
                                : 'bg-white/10 text-slate-200'
                            }`}
                          >
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Profile Footer */}
        <div className="border-t border-white/10 p-4 space-y-3 bg-[#040a21]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 border border-sky-400/30 text-xs font-bold text-sky-300">
              {((expressUsername || user?.email || 'A')[0] || 'A').toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">
                {expressUsername || user?.displayName || 'Administrator'}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {expressUsername ? 'Username & Password' : user?.email || 'Admin Session'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('account')}
              title="Change Username & Password"
              aria-label="Change Username & Password"
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-sky-300 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <span>Live Site</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main SaaS Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#081540]/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-400">Admin Console</span>
              <span className="text-slate-600">/</span>
              <span className="font-bold text-white">{currentTabMeta.label}</span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Theme Switcher */}
              <div
                role="group"
                aria-label="Color theme"
                className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border p-1 ${
                  isLight
                    ? 'border-[#e6d1d4] bg-white shadow-xs'
                    : 'border-white/15 bg-[#071133]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onThemeChange('light')}
                  aria-label="Switch to light mode"
                  aria-pressed={isLight}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isLight ? 'text-[#c84266]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onThemeChange('dark')}
                  aria-label="Switch to dark mode"
                  aria-pressed={!isLight}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    !isLight ? 'text-[#e86b8a]' : 'text-[#7c717a] hover:text-[#1f1d24]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={onBackToSite}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Live Website</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Nav */}
          <nav
            aria-label="Mobile admin navigation"
            className="flex gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-2 lg:hidden"
          >
            {allTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-white'
                      : 'border border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active Section Workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-7 sm:px-6 lg:px-8">
          {loadWarning && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
              {loadWarning}
            </div>
          )}
          {authStatus.backend !== 'express' && !firebaseAdminReady && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/45 bg-amber-950/40 px-4 py-3 text-xs leading-relaxed text-amber-100"
            >
              <div className="min-w-0 flex-1">
                <strong className="font-bold text-amber-200">Read-Only Cloud Session:</strong>{' '}
                You are signed in with a password session without verified Google Admin access. Saving posts, settings, or uploading PDFs/images to the live Firebase database requires signing in with your verified Google Admin account.
              </div>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleGoogleSignIn()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Google Admin</span>
              </button>
            </div>
          )}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 5-Column Metric Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('blog')}
                  className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 text-left transition-colors hover:border-sky-400/45 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span>Blog Posts</span>
                    <BookOpen className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-white tabular-nums">
                    {blogAnalytics.publishedPosts}
                    <span className="ml-1.5 text-xs font-medium text-slate-400">
                      / {blogAnalytics.totalPosts} total
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-sky-300 tabular-nums">
                    {blogAnalytics.mediaPosts} with photo or video
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blog')}
                  className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 text-left transition-colors hover:border-sky-400/45 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span>Total Post Views</span>
                    <Eye className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-white tabular-nums">
                    {blogAnalytics.totalViews.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Across all published posts
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blog')}
                  className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 text-left transition-colors hover:border-sky-400/45 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span>Total Post Likes</span>
                    <ThumbsUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-white tabular-nums">
                    {blogAnalytics.totalLikes.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Reader reactions
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blog')}
                  className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 text-left transition-colors hover:border-sky-400/45 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span>Post Comments</span>
                    <MessageSquare className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-white tabular-nums">
                    {blogComments.length.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Visitor discussions
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('inbox')}
                  className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 text-left transition-colors hover:border-sky-400/45 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span>Unread Inquiries</span>
                    <Inbox className="h-4 w-4 text-rose-400" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-white tabular-nums">
                    {unreadInboxCount}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Contact form inbox
                  </div>
                </button>
              </div>

              {/* 2x2 Visual Analytics Dashboard Grid */}
              <AdminAnalyticsCharts
                content={content}
                comments={blogComments}
                theme={theme}
              />

              {/* Blog Post Performance Data Table */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1947]/80">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Blog Post Views, Likes &amp; Comments Analytics</h2>
                    <p className="text-xs text-slate-400">
                      Live engagement metrics for every post on your Blog Post page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('blog')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer"
                  >
                    <span>Manage Blog Posts</span>
                  </button>
                </div>

                {content.blogPosts.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    No blog posts yet. Click &ldquo;Manage Blog Posts&rdquo; to publish your first post.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-[#071133]/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Post Title</th>
                          <th className="px-4 py-3">Media</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Views</th>
                          <th className="px-4 py-3 text-right">Likes</th>
                          <th className="px-5 py-3 text-right">Comments</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {content.blogPosts.slice(0, 25).map((post) => (
                          <tr key={post.id} className="hover:bg-white/[0.03]">
                            <td className="px-5 py-3">
                              <div className="font-semibold text-white">{post.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {post.category} · {post.date}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-300 capitalize">
                              {post.mediaType === 'video'
                                ? 'Video'
                                : post.mediaType === 'image' && post.mediaUrl
                                  ? 'Photo'
                                  : 'Text only'}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  post.visibility === 'draft'
                                    ? 'bg-amber-500/15 text-amber-200'
                                    : 'bg-emerald-500/15 text-emerald-200'
                                }`}
                              >
                                {post.visibility === 'draft' ? 'Hidden' : 'Published'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-sky-300 tabular-nums">
                              {(post.views || 0).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-emerald-300 tabular-nums">
                              {(post.likes || 0).toLocaleString()}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold text-sky-300 tabular-nums">
                              {(commentCountByPost[post.id] || 0).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {content.blogPosts.length > 25 && (
                      <div className="border-t border-white/10 bg-[#071133]/50 px-5 py-2.5 text-xs text-slate-400">
                        Showing latest 25 of {content.blogPosts.length} posts. Open <button type="button" onClick={() => setActiveTab('blog')} className="font-semibold text-sky-300 hover:underline cursor-pointer">Blog Posts</button> to browse and edit all posts.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cloud Sync & Data Protection Panel */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1947]/80">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Cloud className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      <span>Cloud Sync &amp; Data Protection</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      {authStatus.backend === 'express'
                        ? firebaseAdminReady
                          ? 'Local Express database active and mirroring to Cloud Firestore & Firebase Storage.'
                          : 'Local Express database active. Connect Google Admin to enable Firebase Cloud Storage & Firestore sync.'
                        : firebaseAdminReady
                          ? 'Connected directly to Cloud Firestore & Firebase Storage — all changes persist across every browser and device.'
                          : 'Sign in with your verified Google Admin account to save changes and upload media to Cloud Firestore & Firebase Storage.'}
                    </p>
                  </div>
                </div>

                {syncMessage && (
                  <div
                    role="status"
                    className={`mx-5 mt-4 rounded-lg border px-4 py-2.5 text-xs ${
                      syncMessage.type === 'ok'
                        ? 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
                        : 'border-rose-400/35 bg-rose-950/40 text-rose-200'
                    }`}
                  >
                    {syncMessage.text}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 px-5 py-4">
                  {(authStatus.backend === 'express' || authStatus.backend === 'vercel') && !firebaseAdminReady && (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={() => void handleGoogleSignIn()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Connect Google Admin for Auto Cloud Sync</span>
                    </button>
                  )}

                  {user && (
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => void handleSyncWithCloud()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>{syncBusy ? 'Syncing...' : 'Sync Local & Cloud Now'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleDownloadBackup()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Download Backup (.json)</span>
                  </button>

                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleRestoreBackupFile(e.target.files?.[0])}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white disabled:opacity-60 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Merge / Restore Backup (.json)</span>
                  </button>
                </div>
              </div>

              {/* Portfolio Inventory Matrix */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1947]/80">
                <div className="border-b border-white/10 px-5 py-4">
                  <h2 className="text-sm font-bold text-white">Portfolio Sections Inventory</h2>
                  <p className="text-xs text-slate-400">
                    Jump straight into any section to add, edit, reorder, or hide content.
                  </p>
                </div>

                <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                  {[
                    { label: 'Navbar Links', count: `${publicContent.navItems.length} / ${content.navItems.length}`, detail: 'Order, labels, CTAs', tab: 'navbar' as const },
                    { label: 'Projects', count: `${publicContent.projects.length} / ${content.projects.length}`, detail: 'Case studies & stack', tab: 'projects' as const },
                    { label: 'Experience Roles', count: `${publicContent.experiences.length} / ${content.experiences.length}`, detail: 'Career & training tabs', tab: 'experience' as const },
                    { label: 'Technical Skills', count: `${totalSkillsCount} skills`, detail: `${content.skillCategories.length} categories`, tab: 'skills' as const },
                    { label: 'Education Degrees', count: `${publicContent.educationItems.length} / ${content.educationItems.length}`, detail: content.settings.showEducationSection !== false ? 'Section Visible' : 'Section Hidden', tab: 'about' as const },
                    { label: 'Training Certs', count: `${publicContent.trainingCourses.length} / ${content.trainingCourses.length}`, detail: content.settings.showTrainingSection !== false ? 'Section Visible' : 'Section Hidden', tab: 'about' as const },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveTab(item.tab)}
                      className="flex items-center justify-between gap-3 border-b border-r border-white/10 p-4 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-300">{item.label}</div>
                        <div className="mt-1 text-base font-bold text-white tabular-nums">{item.count}</div>
                        <div className="text-[11px] text-slate-400">{item.detail}</div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>

                {seedError && (
                  <div
                    role="alert"
                    className="mx-5 mt-3 rounded-lg border border-rose-400/35 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200"
                  >
                    {seedError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#071133]/60 px-5 py-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Restore Missing Default Items</div>
                    <div className="text-[11px] text-slate-400">
                      Safely restores any missing starter sections without deleting your blog posts, projects, or uploaded certificates.
                    </div>
                  </div>
                  {confirmReset ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSeedOrReset()}
                        disabled={seeding}
                        className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        {seeding ? 'Restoring...' : 'Confirm Restore Missing'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore Missing Defaults</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'account' && <AccountSecurityEditor />}

          {activeTab === 'navbar' && (
            <NavEditor items={content.navItems} onSaved={refreshContent} />
          )}

          {activeTab === 'site' && (
            <ProfileNavbarEditor
              settings={content.settings}
              portfolioContent={content}
              onSaved={refreshContent}
            />
          )}

          {activeTab === 'hero' && (
            <div className="space-y-6">
              <HeroCopyEditor settings={content.settings} onSaved={refreshContent} />
              <HeroStatsEditor items={content.heroStats} onSaved={refreshContent} />
              <HeroStackTilesEditor
                items={content.heroStackTiles}
                skillCategories={content.skillCategories}
                onSaved={refreshContent}
              />
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-6">
              <AboutCopyEditor settings={content.settings} onSaved={refreshContent} />
              <EducationEditor items={content.educationItems} onSaved={refreshContent} />
              <TrainingCoursesEditor
                items={content.trainingCourses}
                portfolioContent={content}
                onSaved={refreshContent}
              />
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="space-y-6">
              <SectionHeadingEditor
                title="Experience Section Heading"
                settings={content.settings}
                onSaved={refreshContent}
                fields={[
                  { key: 'experienceEyebrow', label: 'Section Eyebrow' },
                  { key: 'experienceTitle', label: 'Section Headline', multiline: true },
                ]}
              />
              <ExperienceEditor items={content.experiences} onSaved={refreshContent} />
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="space-y-6">
              <SectionHeadingEditor
                title="Projects Section Headings & Filter Label"
                settings={content.settings}
                onSaved={refreshContent}
                fields={[
                  { key: 'projectsEyebrow', label: 'Section Eyebrow' },
                  { key: 'projectsAllLabel', label: 'All Filter Button Label' },
                  { key: 'projectsTitle', label: 'Section Headline', multiline: true },
                ]}
              />
              <ProjectsEditor
                items={content.projects}
                portfolioContent={content}
                onSaved={refreshContent}
              />
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="space-y-6">
              <SectionHeadingEditor
                title="Skills Section Headings & Search"
                settings={content.settings}
                onSaved={refreshContent}
                fields={[
                  { key: 'skillsEyebrow', label: 'Section Eyebrow' },
                  { key: 'skillsAllLabel', label: 'All Filter Button Label' },
                  { key: 'skillsSearchPlaceholder', label: 'Search Input Placeholder' },
                  { key: 'skillsTitle', label: 'Section Headline', multiline: true },
                ]}
              />
              <SkillsEditor items={content.skillCategories} onSaved={refreshContent} />
            </div>
          )}

          {activeTab === 'blog' && (
            <div className="space-y-6">
              {authStatus.backend === 'express' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b1947]/80 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <Cloud className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                      <span>
                        {firebaseAdminReady
                          ? 'Local Database + Cloud Firestore Sync Active'
                          : 'Local Express Database Active'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {firebaseAdminReady
                        ? 'Every blog post and uploaded asset is saved persistently to the backend database and mirrored to Cloud Firestore.'
                        : 'Blog posts are saved to the local Express database. Sign in with Google Admin once to sync with Cloud Firestore & Firebase Storage.'}
                    </p>
                  </div>
                  {!firebaseAdminReady ? (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={() => void handleGoogleSignIn()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Connect Google Admin &amp; Sync</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => void handleSyncWithCloud()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>{syncBusy ? 'Syncing...' : 'Sync Now'}</span>
                    </button>
                  )}
                </div>
              )}

              <SectionHeadingEditor
                title="Blog Page Headings & Labels"
                settings={content.settings}
                onSaved={refreshContent}
                fields={[
                  { key: 'blogEyebrow', label: 'Page Eyebrow' },
                  { key: 'blogBackLabel', label: 'Back Button Label' },
                  { key: 'blogAllLabel', label: 'All Filter Label' },
                  { key: 'blogReadMoreLabel', label: 'Read More Button Label' },
                  { key: 'blogTitle', label: 'Page Headline', multiline: true },
                  { key: 'blogSubtitle', label: 'Page Subtitle', multiline: true },
                ]}
              />
              <BlogPostsEditor
                items={content.blogPosts}
                portfolioContent={content}
                onSaved={refreshContent}
              />
            </div>
          )}

          {activeTab === 'inbox' && (
            <InboxEditor
              settings={content.settings}
              onSavedSettings={refreshContent}
              onMessagesChanged={setUnreadInboxCount}
            />
          )}
        </main>
      </div>
    </div>
  );
}
