import type {
  BlogPost,
  EducationItem,
  ExperienceItem,
  HeroStackTile,
  HeroStat,
  NavItem,
  ProjectItem,
  SiteSettings,
  SkillCategory,
  TrainingCourseItem,
  VisibilityStatus,
} from '../data/resumeData.ts';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'infopersonal.wrok@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'infopersonal.wrok@gmail.com',
  'shagor.cst@gmail.com',
] as const;

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return BOOTSTRAPPED_ADMIN_EMAILS.some((allowed) => allowed.toLowerCase() === normalized);
}

export function isValidAdminLoginIdentifier(
  identifier: string,
  backend: 'express' | 'vercel' | 'firebase',
): boolean {
  const trimmed = identifier.trim();
  if (backend === 'firebase') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  }
  return trimmed.length >= 3;
}

export function formatFirebaseAuthError(
  code: string,
  fallbackMessage: string,
  hostname?: string,
  projectId?: string,
): string {
  if (code === 'auth/unauthorized-domain') {
    const host = (hostname || 'this domain').trim();
    const consoleHint = projectId
      ? `Firebase Console (${projectId}) → Authentication → Settings → Authorized domains`
      : 'Firebase Console → Authentication → Settings → Authorized domains';
    return `Domain "${host}" is not authorized for Google Sign-In yet. Add "${host}" in ${consoleHint}, then try again.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site and click "Sign in with Google Admin" again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google Sign-In popup was closed before completing sign-in. Click "Sign in with Google Admin" to try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is disabled in Firebase Console. Click "Sign in with Google Admin" above, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid email or password. If you have not linked a Firebase password yet, sign in with Google Admin first.';
  }
  if (code === 'auth/invalid-email') {
    return 'On Vercel / static hosting, enter your administrator email address (e.g. shagor.cst@gmail.com) or click "Sign in with Google Admin".';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed sign-in attempts. Please wait a moment or click "Sign in with Google Admin".';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Please sign out and sign in again to verify your session before changing credentials.';
  }
  return fallbackMessage;
}

export function isValidDocumentId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

export function slugifyId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (cleaned.length >= 2) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export const MAX_DATA_URL_LENGTH = 750_000;
export const MAX_REMOTE_URL_LENGTH = 2_048;

export function isSafeDataUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length > MAX_DATA_URL_LENGTH) return false;
  return /^data:(image\/(png|jpeg|jpg|webp|gif|svg\+xml)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i.test(
    trimmed,
  );
}

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.toLowerCase().startsWith('data:')) {
    return isSafeDataUrl(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function isSafeNavTarget(target: string): boolean {
  const trimmed = target.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#')) return trimmed.length >= 2 && trimmed.length <= 80;
  return isSafeUrl(trimmed);
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizeStringList(items: string[], maxItems: number, maxItemLen: number): string[] {
  return items
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function splitCommaOrLineList(raw: string): string[] {
  return raw
    .split(/[\r\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function joinLines(items: string[]): string {
  return items.join('\n');
}

export function normalizeVisibility(val?: string): VisibilityStatus {
  return val === 'draft' ? 'draft' : 'public';
}

export function sanitizeSiteSettings(input: SiteSettings): {
  valid: boolean;
  error?: string;
  payload?: SiteSettings;
} {
  if (!isSafeUrl(input.resumePdfUrl) || !isSafeUrl(input.heroPortraitUrl) || !isSafeUrl(input.linkedin) || !isSafeUrl(input.github)) {
    return { valid: false, error: 'URLs must start with /, http://, or https://' };
  }
  if (!input.fullName.trim() || !input.brandName.trim() || !input.role.trim() || !input.email.trim()) {
    return { valid: false, error: 'Brand name, full name, role, and email are required.' };
  }

  if (!input.resumePdfUrl.trim()) {
    return { valid: false, error: 'Resume PDF URL is required.' };
  }

  const payload: SiteSettings = {
    brandName: clampString(input.brandName, 60),
    fullName: clampString(input.fullName, 120),
    role: clampString(input.role, 120),
    availability: clampString(input.availability, 120),
    location: clampString(input.location || 'Dhaka, Bangladesh', 160),
    phone: clampString(input.phone || '+880', 60),
    email: clampString(input.email, 160),
    linkedin: clampString(input.linkedin, 300),
    linkedinHandle: clampString(input.linkedinHandle, 160),
    github: clampString(input.github, 300),
    githubHandle: clampString(input.githubHandle, 160),
    resumePdfUrl: clampString(
      input.resumePdfUrl,
      input.resumePdfUrl.trim().toLowerCase().startsWith('data:')
        ? MAX_DATA_URL_LENGTH
        : MAX_REMOTE_URL_LENGTH,
    ),
    resumeFileName: clampString(input.resumeFileName || 'MD_Shagor_Islam_DevOps_Resume_2026.pdf', 200),
    heroPortraitUrl: clampString(
      input.heroPortraitUrl,
      input.heroPortraitUrl.trim().toLowerCase().startsWith('data:')
        ? MAX_DATA_URL_LENGTH
        : MAX_REMOTE_URL_LENGTH,
    ),
    heroGreeting: clampString(input.heroGreeting || "Hi, I'm", 80),
    heroBio: clampString(input.heroBio || 'DevOps & Cloud Engineer', 1000),
    heroPrimaryCta: clampString(input.heroPrimaryCta || 'View My Projects', 60),
    heroSecondaryCta: clampString(input.heroSecondaryCta || 'Contact Me', 60),
    heroResumeCta: clampString(input.heroResumeCta || 'View Resume', 60),
    aboutEyebrow: clampString(input.aboutEyebrow || 'About Me', 80),
    aboutTitle: clampString(input.aboutTitle || 'About', 240),
    aboutParagraphs: normalizeStringList(input.aboutParagraphs, 15, 2500),
    aboutGoalTitle: clampString(input.aboutGoalTitle || 'My Goal', 80),
    aboutGoalText: clampString(input.aboutGoalText || '-', 800),
    aboutEducationTitle: clampString(input.aboutEducationTitle || 'Education', 80),
    aboutTrainingTitle: clampString(input.aboutTrainingTitle || 'Training Courses', 80),
    showEducationSection: input.showEducationSection !== false,
    showTrainingSection: input.showTrainingSection !== false,
    experienceEyebrow: clampString(input.experienceEyebrow || 'Work Experience', 80),
    experienceTitle: clampString(input.experienceTitle || 'Experience', 240),
    projectsEyebrow: clampString(input.projectsEyebrow || 'Projects', 80),
    projectsTitle: clampString(input.projectsTitle || 'Projects', 240),
    projectsAllLabel: clampString(input.projectsAllLabel || 'All', 40),
    skillsEyebrow: clampString(input.skillsEyebrow || 'Skills', 80),
    skillsTitle: clampString(input.skillsTitle || 'Skills', 240),
    skillsSearchPlaceholder: clampString(input.skillsSearchPlaceholder || 'Filter skills...', 120),
    skillsAllLabel: clampString(input.skillsAllLabel || 'All', 40),
    blogEyebrow: clampString(input.blogEyebrow || 'Blog Post', 80),
    blogTitle: clampString(input.blogTitle || 'Engineering Notes', 240),
    blogSubtitle: clampString(input.blogSubtitle || 'Articles', 600),
    blogBackLabel: clampString(input.blogBackLabel || 'Back to Portfolio', 60),
    blogAllLabel: clampString(input.blogAllLabel || 'All', 40),
    blogReadMoreLabel: clampString(input.blogReadMoreLabel || 'Read Full Article', 60),
    contactEyebrow: clampString(input.contactEyebrow || 'Get In Touch', 80),
    contactTitle: clampString(input.contactTitle || 'Contact', 240),
    contactSubtitle: clampString(input.contactSubtitle || 'Send a message.', 400),
    contactSubmitLabel: clampString(input.contactSubmitLabel || 'Send Message', 60),
    footerResumeLabel: clampString(input.footerResumeLabel || 'Download Resume (PDF)', 80),
    navHomeLabel: clampString(input.navHomeLabel || 'Home', 40),
    navAboutLabel: clampString(input.navAboutLabel || 'About', 40),
    navExperienceLabel: clampString(input.navExperienceLabel || 'Experience', 40),
    navProjectsLabel: clampString(input.navProjectsLabel || 'Projects', 40),
    navSkillsLabel: clampString(input.navSkillsLabel || 'Skills', 40),
    navBlogLabel: clampString(input.navBlogLabel || 'Blog Post', 40),
    navContactLabel: clampString(input.navContactLabel || 'Contact', 40),
  };

  return { valid: true, payload };
}

export function sanitizeNavItem(item: NavItem, fallbackOrder = 0) {
  const safeTarget = isSafeNavTarget(item.target) ? item.target.trim() : '#home';
  return {
    label: clampString(item.label || 'Link', 40),
    target: clampString(safeTarget, 300),
    variant: item.variant === 'cta' ? ('cta' as const) : ('link' as const),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeHeroStat(item: HeroStat, fallbackOrder = 0) {
  return {
    value: clampString(item.value || '-', 60),
    label: clampString(item.label || '-', 120),
    icon: item.icon,
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeHeroStackTile(item: HeroStackTile, fallbackOrder = 0) {
  return {
    label: clampString(item.label || item.iconKey, 60),
    iconKey: item.iconKey,
    targetSkillCategory: clampString(item.targetSkillCategory || 'Cloud & Infrastructure', 120),
    showLabel: Boolean(item.showLabel),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeEducationItem(item: EducationItem, fallbackOrder = 0) {
  return {
    degree: clampString(item.degree || 'Degree', 200),
    institution: clampString(item.institution || 'Institution', 200),
    period: clampString(item.period || 'Period', 120),
    detail: clampString(item.detail || '', 600),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeTrainingCourse(item: TrainingCourseItem, fallbackOrder = 0) {
  const rawImg = (item.certificateImage || '').trim();
  const maxUrlLen = rawImg.toLowerCase().startsWith('data:')
    ? MAX_DATA_URL_LENGTH
    : MAX_REMOTE_URL_LENGTH;
  const safeImg = isSafeUrl(rawImg) ? clampString(rawImg, maxUrlLen) : '/certificates/devops-cloud-bongodev.svg';
  const fallbackName = !safeImg
    ? ''
    : safeImg.toLowerCase().startsWith('data:application/pdf') || safeImg.toLowerCase().split('?')[0].endsWith('.pdf')
      ? 'certificate.pdf'
      : 'certificate.png';
  return {
    title: clampString(item.title || 'Course', 160),
    provider: clampString(item.provider || 'Provider', 160),
    certificateImage: safeImg,
    certificateFileName: clampString(item.certificateFileName || fallbackName, 200),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeExperienceItem(item: ExperienceItem, fallbackOrder = 0) {
  return {
    role: clampString(item.role || 'Role', 160),
    company: clampString(item.company || 'Company', 160),
    location: clampString(item.location || 'Location', 160),
    period: clampString(item.period || 'Period', 120),
    badgeText: clampString(item.badgeText || '', 60),
    badgeTone: item.badgeTone === 'emerald' ? ('emerald' as const) : ('sky' as const),
    tags: normalizeStringList(item.tags, 25, 100),
    highlights: normalizeStringList(item.highlights, 30, 800),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeProjectItem(item: ProjectItem, fallbackOrder = 0) {
  const rawImg = (item.image || '').trim();
  const maxImgLen = rawImg.toLowerCase().startsWith('data:')
    ? MAX_DATA_URL_LENGTH
    : MAX_REMOTE_URL_LENGTH;
  return {
    title: clampString(item.title || 'Project', 200),
    category: clampString(item.category || 'Cloud & IaC', 80),
    summary: clampString(item.summary || 'Summary', 1200),
    impact: clampString(item.impact || 'Impact', 500),
    image: isSafeUrl(rawImg) ? clampString(rawImg, maxImgLen) : '',
    repoUrl: clampString(isSafeUrl(item.repoUrl || '') ? item.repoUrl || '' : '', 400),
    stack: normalizeStringList(item.stack, 25, 100),
    architectureHighlights: normalizeStringList(item.architectureHighlights, 20, 600),
    deliverables: normalizeStringList(item.deliverables, 20, 400),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeSkillCategory(item: SkillCategory, fallbackOrder = 0) {
  return {
    title: clampString(item.title || 'Skills', 160),
    group: clampString(item.group || 'Cloud & IaC', 80),
    skills: normalizeStringList(item.skills, 40, 120),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sanitizeBlogPost(item: BlogPost, fallbackOrder = 0) {
  const rawMedia = (item.mediaUrl || '').trim();
  const maxMediaLen = rawMedia.toLowerCase().startsWith('data:')
    ? MAX_DATA_URL_LENGTH
    : MAX_REMOTE_URL_LENGTH;
  const safeMediaUrl = isSafeUrl(rawMedia) ? clampString(rawMedia, maxMediaLen) : '';
  const mediaType =
    !safeMediaUrl || item.mediaType === 'none'
      ? ('none' as const)
      : item.mediaType === 'video'
        ? ('video' as const)
        : ('image' as const);

  return {
    title: clampString(item.title || 'Untitled Note', 240),
    category: clampString(item.category || 'Cloud & IaC', 80),
    date: clampString(item.date || '2026', 60),
    readTime: clampString(item.readTime || '3 min read', 40),
    excerpt: clampString(item.excerpt || 'Summary', 1500),
    mediaUrl: safeMediaUrl,
    mediaType,
    views: typeof item.views === 'number' && Number.isFinite(item.views) ? Math.max(0, Math.floor(item.views)) : 0,
    likes: typeof item.likes === 'number' && Number.isFinite(item.likes) ? Math.max(0, Math.floor(item.likes)) : 0,
    keyTakeaways: normalizeStringList(item.keyTakeaways || [], 20, 500),
    content: normalizeStringList(item.content || [], 40, 3000),
    order: typeof item.order === 'number' ? item.order : fallbackOrder,
    visibility: normalizeVisibility(item.visibility),
  };
}

export function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

function extractPostTimestamp(id: string): number {
  const match = /^post-(\d{10,})/.exec(id.trim());
  return match ? Number(match[1]) : 0;
}

export function sortBlogPostsNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const orderDiff = (a.order ?? 999) - (b.order ?? 999);
    if (orderDiff !== 0) return orderDiff;
    return extractPostTimestamp(b.id) - extractPostTimestamp(a.id);
  });
}

export function filterPublicItems<T extends { visibility?: VisibilityStatus }>(items: T[]): T[] {
  return items.filter((item) => item.visibility !== 'draft');
}

export function mergeCollectionItems<T extends { id: string; order?: number }>(
  primary: T[],
  secondary: T[],
  deletedIds: string[] = [],
  isBlog = false,
): T[] {
  const deletedSet = new Set(deletedIds);
  const byId = new Map<string, T>();

  for (const item of primary) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }

  for (const item of secondary) {
    if (!item || !item.id || deletedSet.has(item.id)) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else if (isBlog) {
      const a = existing as unknown as BlogPost;
      const b = item as unknown as BlogPost;
      byId.set(item.id, {
        ...existing,
        views: Math.max(a.views || 0, b.views || 0),
        likes: Math.max(a.likes || 0, b.likes || 0),
      } as unknown as T);
    }
  }

  const merged = Array.from(byId.values());
  return isBlog
    ? (sortBlogPostsNewestFirst(merged as unknown as BlogPost[]) as unknown as T[])
    : sortByOrder(merged);
}

export interface MergeablePortfolioContent {
  settings: SiteSettings;
  navItems: NavItem[];
  heroStats: HeroStat[];
  heroStackTiles: HeroStackTile[];
  educationItems: EducationItem[];
  trainingCourses: TrainingCourseItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skillCategories: SkillCategory[];
  blogPosts: BlogPost[];
}

export function mergePortfolioContentNonDestructive<
  TContent extends MergeablePortfolioContent,
>(
  primary: TContent,
  secondary: TContent,
  deletedDocIds: Record<string, string[]> = {},
): TContent {
  return {
    ...primary,
    settings: primary.settings,
    navItems: mergeCollectionItems(primary.navItems, secondary.navItems, deletedDocIds.navItems),
    heroStats: mergeCollectionItems(primary.heroStats, secondary.heroStats, deletedDocIds.heroStats),
    heroStackTiles: mergeCollectionItems(
      primary.heroStackTiles,
      secondary.heroStackTiles,
      deletedDocIds.heroStackTiles,
    ),
    educationItems: mergeCollectionItems(
      primary.educationItems,
      secondary.educationItems,
      deletedDocIds.educationItems,
    ),
    trainingCourses: mergeCollectionItems(
      primary.trainingCourses,
      secondary.trainingCourses,
      deletedDocIds.trainingCourses,
    ),
    experiences: mergeCollectionItems(
      primary.experiences,
      secondary.experiences,
      deletedDocIds.experiences,
    ),
    projects: mergeCollectionItems(primary.projects, secondary.projects, deletedDocIds.projects),
    skillCategories: mergeCollectionItems(
      primary.skillCategories,
      secondary.skillCategories,
      deletedDocIds.skillCategories,
    ),
    blogPosts: mergeCollectionItems(
      primary.blogPosts,
      secondary.blogPosts,
      deletedDocIds.blogPosts,
      true,
    ),
  };
}

export function restoreMissingDefaultsPreservingCustom<T extends { id: string; order?: number }>(
  existing: T[],
  defaults: T[],
  isBlog = false,
): T[] {
  return mergeCollectionItems(existing, defaults, [], isBlog);
}

export type CmsCollectionKey =
  | 'navItems'
  | 'heroStats'
  | 'heroStackTiles'
  | 'educationItems'
  | 'trainingCourses'
  | 'experiences'
  | 'projects'
  | 'skillCategories'
  | 'blogPosts';

export const ALL_CMS_COLLECTION_KEYS: CmsCollectionKey[] = [
  'navItems',
  'heroStats',
  'heroStackTiles',
  'educationItems',
  'trainingCourses',
  'experiences',
  'projects',
  'skillCategories',
  'blogPosts',
];

export interface PersistentVaultData {
  settings?: SiteSettings;
  collections: Partial<Record<CmsCollectionKey, Array<{ id: string; order?: number }>>>;
  deletedDocIds: Partial<Record<CmsCollectionKey, string[]>>;
}

export function combineDeletedDocIdsMap(
  a: Record<string, string[]> = {},
  b: Record<string, string[]> = {},
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const col of ALL_CMS_COLLECTION_KEYS) {
    const set = new Set<string>([...(a[col] || []), ...(b[col] || [])]);
    if (set.size > 0) {
      out[col] = Array.from(set);
    }
  }
  return out;
}

export function mergePortfolioContentWithVault<TContent extends MergeablePortfolioContent>(
  baseContent: TContent,
  vault: PersistentVaultData | null | undefined,
  serverDeletedIds: Record<string, string[]> = {},
): { merged: TContent; hasVaultOverrides: boolean } {
  if (!vault) {
    return { merged: baseContent, hasVaultOverrides: false };
  }

  const hasVaultItems =
    Boolean(vault.settings) ||
    ALL_CMS_COLLECTION_KEYS.some((col) => (vault.collections[col]?.length || 0) > 0) ||
    ALL_CMS_COLLECTION_KEYS.some((col) => (vault.deletedDocIds[col]?.length || 0) > 0);

  if (!hasVaultItems) {
    return { merged: baseContent, hasVaultOverrides: false };
  }

  const combinedDeleted = combineDeletedDocIdsMap(
    serverDeletedIds,
    vault.deletedDocIds as Record<string, string[]>,
  );

  const vaultAsContent: TContent = {
    ...baseContent,
    settings: vault.settings ? { ...baseContent.settings, ...vault.settings } : baseContent.settings,
    navItems: ((vault.collections.navItems as NavItem[] | undefined) || []),
    heroStats: ((vault.collections.heroStats as HeroStat[] | undefined) || []),
    heroStackTiles: ((vault.collections.heroStackTiles as HeroStackTile[] | undefined) || []),
    educationItems: ((vault.collections.educationItems as EducationItem[] | undefined) || []),
    trainingCourses: ((vault.collections.trainingCourses as TrainingCourseItem[] | undefined) || []),
    experiences: ((vault.collections.experiences as ExperienceItem[] | undefined) || []),
    projects: ((vault.collections.projects as ProjectItem[] | undefined) || []),
    skillCategories: ((vault.collections.skillCategories as SkillCategory[] | undefined) || []),
    blogPosts: ((vault.collections.blogPosts as BlogPost[] | undefined) || []),
  };

  const merged = mergePortfolioContentNonDestructive(vaultAsContent, baseContent, combinedDeleted);

  const vaultAddedMissing = ALL_CMS_COLLECTION_KEYS.some((col) => {
    const baseIds = new Set((baseContent[col] as Array<{ id: string }>).map((x) => x.id));
    return (vault.collections[col] || []).some((x) => !baseIds.has(x.id));
  });

  return { merged, hasVaultOverrides: vaultAddedMissing };
}

export interface BlogAnalyticsSummary {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalViews: number;
  totalLikes: number;
  mediaPosts: number;
}

export function computeBlogAnalytics(posts: BlogPost[]): BlogAnalyticsSummary {
  return posts.reduce<BlogAnalyticsSummary>(
    (acc, post) => {
      acc.totalPosts += 1;
      if (post.visibility === 'draft') {
        acc.draftPosts += 1;
      } else {
        acc.publishedPosts += 1;
      }
      acc.totalViews += Math.max(0, post.views || 0);
      acc.totalLikes += Math.max(0, post.likes || 0);
      if (post.mediaType !== 'none' && post.mediaUrl) {
        acc.mediaPosts += 1;
      }
      return acc;
    },
    {
      totalPosts: 0,
      publishedPosts: 0,
      draftPosts: 0,
      totalViews: 0,
      totalLikes: 0,
      mediaPosts: 0,
    },
  );
}

export type UploadKind = 'resume' | 'certificate' | 'blog' | 'project';

const ALLOWED_UPLOAD_MIMES: Record<UploadKind, string[]> = {
  resume: ['application/pdf'],
  certificate: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml', 'application/pdf'],
  blog: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
  project: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'],
};

const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

const MIME_ALIASES: Record<string, string> = {
  'application/x-pdf': 'application/pdf',
  'application/acrobat': 'application/pdf',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
};

export function resolveUploadMimeType(rawType: string, fileName: string): string {
  const cleanedType = rawType.split(';')[0].trim().toLowerCase();
  const aliased = MIME_ALIASES[cleanedType] || cleanedType;
  if (aliased && aliased !== 'application/octet-stream' && aliased !== 'binary/octet-stream') {
    return aliased;
  }
  const lowerName = fileName.trim().toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  if (dotIdx >= 0) {
    const ext = lowerName.slice(dotIdx);
    if (EXT_TO_MIME[ext]) {
      return EXT_TO_MIME[ext];
    }
  }
  return aliased;
}

export function validateUploadFile(
  file: { name: string; type: string; size: number },
  kind: UploadKind,
): { valid: boolean; error?: string; resolvedMime?: string } {
  if (!file || file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  const maxBytes = kind === 'blog' ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds the ${kind === 'blog' ? '30 MB' : '15 MB'} upload limit.`,
    };
  }
  const resolvedMime = resolveUploadMimeType(file.type || '', file.name || '');
  if (!ALLOWED_UPLOAD_MIMES[kind].includes(resolvedMime)) {
    return {
      valid: false,
      error: `Unsupported file type (${resolvedMime || 'unknown'}).`,
    };
  }
  const lowerName = (file.name || '').trim().toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  if (dotIdx >= 0) {
    const ext = lowerName.slice(dotIdx);
    const extMime = EXT_TO_MIME[ext];
    if (extMime) {
      if (!ALLOWED_UPLOAD_MIMES[kind].includes(extMime)) {
        return {
          valid: false,
          error: `Unsupported file extension (${ext}) for ${kind}.`,
        };
      }
      const normExt = extMime === 'image/jpg' ? 'image/jpeg' : extMime;
      const normResolved = resolvedMime === 'image/jpg' ? 'image/jpeg' : resolvedMime;
      if (normExt !== normResolved) {
        return {
          valid: false,
          error: `File extension (${ext}) does not match file type (${resolvedMime}).`,
        };
      }
    }
  }
  return { valid: true, resolvedMime };
}
