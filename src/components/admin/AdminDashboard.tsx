import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Cpu,
  Eye,
  FolderGit2,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCheck,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { fetchContactMessages } from '../../services/portfolioService';
import { computeBlogAnalytics } from '../../utils/cmsValidation';
import { ShagorLogoMark } from '../TechIcons';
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
}

export function AdminDashboard({ onBackToSite }: AdminDashboardProps) {
  const {
    content,
    publicContent,
    authReady,
    user,
    isAdmin,
    authError,
    signInAdmin,
    signOutAdmin,
    refreshContent,
    initializeSeedData,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [unreadInboxCount, setUnreadInboxCount] = useState<number>(0);

  useEffect(() => {
    if (!isAdmin) return;
    fetchContactMessages()
      .then((msgs) => {
        setUnreadInboxCount(msgs.filter((m) => m.status === 'unread').length);
      })
      .catch(() => {});
  }, [isAdmin]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInAdmin();
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedOrReset = async () => {
    setSeeding(true);
    setConfirmReset(false);
    try {
      await initializeSeedData();
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060f2e] p-6">
        <div className="text-sm font-medium text-slate-300">Checking administrator session...</div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060f2e] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b1947]/95 p-7 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShagorLogoMark className="h-8 w-8" />
              <div>
                <h1 className="text-lg font-bold text-white">Portfolio Admin Panel</h1>
                <p className="text-xs text-slate-400">CMS &amp; Database Dashboard</p>
              </div>
            </div>
            <ShieldCheck className="h-6 w-6 text-sky-400" aria-hidden="true" />
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            Sign in with your verified Google administrator account to manage navigation links, upload your resume or certificates, publish social blog posts, and review visitor inquiries.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-xs text-rose-200"
            >
              {authError}
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={signingIn}
              className="cta-primary-glow flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            {user && !isAdmin && (
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out ({user.email})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToSite}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-transparent px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Portfolio</span>
            </button>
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
    <div className="flex min-h-screen bg-[#060f2e] text-slate-100">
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

        {/* Bottom Profile Footer (eliminates sidebar void) */}
        <div className="border-t border-white/10 p-4 space-y-3 bg-[#040a21]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 border border-sky-400/30 text-xs font-bold text-sky-300">
              {(user.email?.[0] || 'A').toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {user.displayName || 'Administrator'}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {user.email}
              </div>
            </div>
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
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4-Column Metric Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

              {/* Blog Post Performance Data Table */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1947]/80">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Blog Post Views &amp; Likes Analytics</h2>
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
                          <th className="px-5 py-3 text-right">Likes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {content.blogPosts.map((post) => (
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
                            <td className="px-5 py-3 text-right font-semibold text-emerald-300 tabular-nums">
                              {(post.likes || 0).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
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

                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#071133]/60 px-5 py-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Restore Default Seed Content</div>
                    <div className="text-[11px] text-slate-400">
                      Re-populates all default portfolio items and navbar links into your local database.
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
                        {seeding ? 'Restoring...' : 'Confirm Restore Defaults'}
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
                      <span>Restore Default Content</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'navbar' && (
            <NavEditor items={content.navItems} onSaved={refreshContent} />
          )}

          {activeTab === 'site' && (
            <ProfileNavbarEditor settings={content.settings} onSaved={refreshContent} />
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
              <TrainingCoursesEditor items={content.trainingCourses} onSaved={refreshContent} />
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
              <ProjectsEditor items={content.projects} onSaved={refreshContent} />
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
              <BlogPostsEditor items={content.blogPosts} onSaved={refreshContent} />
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
