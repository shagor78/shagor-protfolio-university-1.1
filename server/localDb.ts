import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PORTFOLIO_CONTENT,
  DEFAULT_SITE_SETTINGS,
  type BlogComment,
  type BlogPost,
  type ContactMessageItem,
  type EducationItem,
  type ExperienceItem,
  type HeroStackTile,
  type HeroStat,
  type NavItem,
  type PortfolioContent,
  type ProjectItem,
  type SiteSettings,
  type SkillCategory,
  type TrainingCourseItem,
} from '../src/data/resumeData.ts';
import {
  filterPublicItems,
  isValidDocumentId,
  mergePortfolioContentNonDestructive,
  sanitizeBlogPost,
  sanitizeEducationItem,
  sanitizeExperienceItem,
  sanitizeHeroStackTile,
  sanitizeHeroStat,
  sanitizeNavItem,
  sanitizeProjectItem,
  sanitizeSiteSettings,
  sanitizeSkillCategory,
  sanitizeTrainingCourse,
  sortBlogPostsNewestFirst,
  sortByOrder,
} from '../src/utils/cmsValidation.ts';

export type CmsCollectionName =
  | 'navItems'
  | 'heroStats'
  | 'heroStackTiles'
  | 'educationItems'
  | 'trainingCourses'
  | 'experiences'
  | 'projects'
  | 'skillCategories'
  | 'blogPosts';

export const ALLOWED_CMS_COLLECTIONS: ReadonlySet<string> = new Set<CmsCollectionName>([
  'navItems',
  'heroStats',
  'heroStackTiles',
  'educationItems',
  'trainingCourses',
  'experiences',
  'projects',
  'skillCategories',
  'blogPosts',
]);

export interface AdminCredentialsRecord {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

export interface LocalPortfolioDatabase {
  version: number;
  updatedAt: string;
  content: PortfolioContent;
  blogComments: BlogComment[];
  contactMessages: ContactMessageItem[];
  adminCredentials?: AdminCredentialsRecord | null;
  deletedDocIds?: Partial<Record<CmsCollectionName, string[]>>;
}

const ADMIN_USERNAME_REGEX = /^[a-zA-Z0-9._@+\-]{3,80}$/;

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyAdminPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export class DbValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'DbValidationError';
    this.statusCode = statusCode;
  }
}

function cloneDefaultContent(): PortfolioContent {
  return structuredClone(DEFAULT_PORTFOLIO_CONTENT);
}

function normalizeBlogPostRecord(post: BlogPost, idx: number): BlogPost {
  const sanitized = sanitizeBlogPost(post, idx);
  return {
    ...sanitized,
    id: isValidDocumentId(post.id) ? post.id : `post-${idx + 1}`,
  };
}

function normalizeCollectionArray<T extends { id: string; order?: number }>(
  raw: unknown,
  fallback: T[],
  sanitizer: (item: T, index: number) => Omit<T, 'id'>,
  prefix: string,
): T[] {
  if (!Array.isArray(raw)) {
    return structuredClone(fallback);
  }
  const normalized = raw
    .filter((entry): entry is T => Boolean(entry && typeof entry === 'object'))
    .map((entry, idx) => {
      const id = isValidDocumentId(entry.id) ? entry.id : `${prefix}-${idx + 1}`;
      return {
        ...(sanitizer(entry, idx) as T),
        id,
      };
    });
  return sortByOrder(normalized);
}

function normalizeDatabase(raw: Partial<LocalPortfolioDatabase> | null | undefined): LocalPortfolioDatabase {
  const defaults = cloneDefaultContent();
  const rawContent = (raw?.content || {}) as Partial<PortfolioContent>;

  const mergedSettingsInput: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...(rawContent.settings || {}),
    showEducationSection: rawContent.settings?.showEducationSection !== false,
    showTrainingSection: rawContent.settings?.showTrainingSection !== false,
    resumeFileName:
      rawContent.settings?.resumeFileName || DEFAULT_SITE_SETTINGS.resumeFileName,
    aboutParagraphs: Array.isArray(rawContent.settings?.aboutParagraphs)
      ? rawContent.settings.aboutParagraphs
      : [...DEFAULT_SITE_SETTINGS.aboutParagraphs],
  };

  const settingsChecked = sanitizeSiteSettings(mergedSettingsInput);
  const settings =
    settingsChecked.valid && settingsChecked.payload
      ? settingsChecked.payload
      : defaults.settings;

  const content: PortfolioContent = {
    settings,
    navItems: normalizeCollectionArray<NavItem>(
      rawContent.navItems,
      defaults.navItems,
      sanitizeNavItem,
      'nav',
    ),
    heroStats: normalizeCollectionArray<HeroStat>(
      rawContent.heroStats,
      defaults.heroStats,
      sanitizeHeroStat,
      'stat',
    ),
    heroStackTiles: normalizeCollectionArray<HeroStackTile>(
      rawContent.heroStackTiles,
      defaults.heroStackTiles,
      sanitizeHeroStackTile,
      'tile',
    ),
    educationItems: normalizeCollectionArray<EducationItem>(
      rawContent.educationItems,
      defaults.educationItems,
      sanitizeEducationItem,
      'edu',
    ),
    trainingCourses: normalizeCollectionArray<TrainingCourseItem>(
      rawContent.trainingCourses,
      defaults.trainingCourses,
      sanitizeTrainingCourse,
      'course',
    ),
    experiences: normalizeCollectionArray<ExperienceItem>(
      rawContent.experiences,
      defaults.experiences,
      sanitizeExperienceItem,
      'exp',
    ),
    projects: normalizeCollectionArray<ProjectItem>(
      rawContent.projects,
      defaults.projects,
      sanitizeProjectItem,
      'proj',
    ),
    skillCategories: normalizeCollectionArray<SkillCategory>(
      rawContent.skillCategories,
      defaults.skillCategories,
      sanitizeSkillCategory,
      'skill',
    ),
    blogPosts: Array.isArray(rawContent.blogPosts)
      ? sortBlogPostsNewestFirst(
          rawContent.blogPosts
            .filter((entry): entry is BlogPost => Boolean(entry && typeof entry === 'object'))
            .map((entry, idx) => normalizeBlogPostRecord(entry, idx)),
        )
      : sortBlogPostsNewestFirst(defaults.blogPosts),
  };

  const contactMessages: ContactMessageItem[] = Array.isArray(raw?.contactMessages)
    ? raw.contactMessages
        .filter((m): m is ContactMessageItem => Boolean(m && typeof m === 'object' && m.id))
        .map((m) => ({
          id: String(m.id),
          name: String(m.name || '').slice(0, 120),
          email: String(m.email || '').slice(0, 160),
          subject: String(m.subject || '').slice(0, 200),
          message: String(m.message || '').slice(0, 4000),
          status:
            m.status === 'read' || m.status === 'archived' ? m.status : ('unread' as const),
          createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
        }))
    : [];

  const blogComments: BlogComment[] = Array.isArray(raw?.blogComments)
    ? raw.blogComments
        .filter((c): c is BlogComment => Boolean(c && typeof c === 'object' && c.id && c.postId))
        .map((c) => ({
          id: String(c.id),
          postId: String(c.postId),
          authorName: String(c.authorName || 'Reader').slice(0, 80),
          text: String(c.text || '').slice(0, 1000),
          createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
        }))
    : [];

  const adminCredentials: AdminCredentialsRecord | null =
    raw?.adminCredentials &&
    typeof raw.adminCredentials === 'object' &&
    typeof raw.adminCredentials.username === 'string' &&
    typeof raw.adminCredentials.passwordHash === 'string' &&
    ADMIN_USERNAME_REGEX.test(raw.adminCredentials.username.trim()) &&
    raw.adminCredentials.passwordHash.includes(':')
      ? {
          username: raw.adminCredentials.username.trim(),
          passwordHash: raw.adminCredentials.passwordHash,
          updatedAt:
            typeof raw.adminCredentials.updatedAt === 'string'
              ? raw.adminCredentials.updatedAt
              : new Date().toISOString(),
        }
      : null;

  const deletedDocIds: Partial<Record<CmsCollectionName, string[]>> = {};
  if (raw?.deletedDocIds && typeof raw.deletedDocIds === 'object') {
    for (const col of ALLOWED_CMS_COLLECTIONS) {
      const list = (raw.deletedDocIds as Record<string, unknown>)[col];
      if (Array.isArray(list)) {
        deletedDocIds[col as CmsCollectionName] = list
          .filter((id): id is string => typeof id === 'string' && isValidDocumentId(id))
          .slice(-1000);
      }
    }
  }

  return {
    version: 1,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    content,
    blogComments,
    contactMessages,
    adminCredentials,
    deletedDocIds,
  };
}

export function createLocalPortfolioDb(
  dbFilePath = path.resolve(process.cwd(), 'data', 'portfolio-db.json'),
) {
  const dir = path.dirname(dbFilePath);

  function writeAtomic(data: LocalPortfolioDatabase): void {
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${dbFilePath}.${process.pid}.${crypto.randomUUID().slice(0, 6)}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, dbFilePath);
  }

  function readOrInitialize(): LocalPortfolioDatabase {
    if (fs.existsSync(dbFilePath)) {
      try {
        const rawText = fs.readFileSync(dbFilePath, 'utf8');
        const parsed = JSON.parse(rawText) as Partial<LocalPortfolioDatabase>;
        return normalizeDatabase(parsed);
      } catch (err) {
        console.warn('Recovering local portfolio database from default seed:', err);
      }
    }
    const fresh: LocalPortfolioDatabase = {
      version: 1,
      updatedAt: new Date().toISOString(),
      content: cloneDefaultContent(),
      blogComments: [],
      contactMessages: [],
      adminCredentials: null,
    };
    writeAtomic(fresh);
    return fresh;
  }

  function sanitizeByCollection(
    colName: CmsCollectionName,
    id: string,
    rawItem: Record<string, unknown>,
    fallbackOrder: number,
  ): Record<string, unknown> {
    switch (colName) {
      case 'navItems':
        return { ...sanitizeNavItem(rawItem as unknown as NavItem, fallbackOrder), id };
      case 'heroStats':
        return { ...sanitizeHeroStat(rawItem as unknown as HeroStat, fallbackOrder), id };
      case 'heroStackTiles':
        return { ...sanitizeHeroStackTile(rawItem as unknown as HeroStackTile, fallbackOrder), id };
      case 'educationItems':
        return { ...sanitizeEducationItem(rawItem as unknown as EducationItem, fallbackOrder), id };
      case 'trainingCourses':
        return { ...sanitizeTrainingCourse(rawItem as unknown as TrainingCourseItem, fallbackOrder), id };
      case 'experiences':
        return { ...sanitizeExperienceItem(rawItem as unknown as ExperienceItem, fallbackOrder), id };
      case 'projects':
        return { ...sanitizeProjectItem(rawItem as unknown as ProjectItem, fallbackOrder), id };
      case 'skillCategories':
        return { ...sanitizeSkillCategory(rawItem as unknown as SkillCategory, fallbackOrder), id };
      case 'blogPosts':
        return { ...sanitizeBlogPost(rawItem as unknown as BlogPost, fallbackOrder), id };
    }
  }

  return {
    dbFilePath,

    ensureReady(): LocalPortfolioDatabase {
      return readOrInitialize();
    },

    getPortfolioContent(includeDrafts: boolean): {
      content: PortfolioContent;
      isSeeded: boolean;
      needsNavSeed: boolean;
      deletedDocIds?: Partial<Record<CmsCollectionName, string[]>>;
    } {
      const db = readOrInitialize();
      if (includeDrafts) {
        return {
          content: db.content,
          isSeeded: true,
          needsNavSeed: false,
          deletedDocIds: db.deletedDocIds || {},
        };
      }
      return {
        content: {
          settings: db.content.settings,
          navItems: sortByOrder(filterPublicItems(db.content.navItems)),
          heroStats: sortByOrder(filterPublicItems(db.content.heroStats)),
          heroStackTiles: sortByOrder(filterPublicItems(db.content.heroStackTiles)),
          educationItems: sortByOrder(filterPublicItems(db.content.educationItems)),
          trainingCourses: sortByOrder(filterPublicItems(db.content.trainingCourses)),
          experiences: sortByOrder(filterPublicItems(db.content.experiences)),
          projects: sortByOrder(filterPublicItems(db.content.projects)),
          skillCategories: sortByOrder(filterPublicItems(db.content.skillCategories)),
          blogPosts: sortBlogPostsNewestFirst(filterPublicItems(db.content.blogPosts)),
        },
        isSeeded: true,
        needsNavSeed: false,
        deletedDocIds: db.deletedDocIds || {},
      };
    },

    resetToDefaultPortfolio(): LocalPortfolioDatabase {
      const current = readOrInitialize();
      const defaults = cloneDefaultContent();
      // Non-destructive restore: re-adds any missing default items while preserving ALL custom blog posts, projects, certs & content
      const restoredContent = mergePortfolioContentNonDestructive(current.content, defaults, {});
      const next: LocalPortfolioDatabase = {
        version: 1,
        updatedAt: new Date().toISOString(),
        content: restoredContent,
        blogComments: current.blogComments,
        contactMessages: current.contactMessages,
        adminCredentials: current.adminCredentials ?? null,
        deletedDocIds: {},
      };
      writeAtomic(next);
      return next;
    },

    syncFromRemoteContent(input: {
      content?: Partial<PortfolioContent>;
      blogComments?: BlogComment[];
      mode?: 'merge' | 'replace';
    }): LocalPortfolioDatabase {
      const current = readOrInitialize();
      const normalizedRemote = normalizeDatabase({
        content: input.content as PortfolioContent | undefined,
        blogComments: input.blogComments,
      });

      const mode = input.mode === 'replace' ? 'replace' : 'merge';
      const nextContent =
        mode === 'replace'
          ? normalizedRemote.content
          : mergePortfolioContentNonDestructive(
              current.content,
              normalizedRemote.content,
              current.deletedDocIds || {},
            );

      const commentMap = new Map<string, BlogComment>();
      if (mode === 'merge') {
        for (const c of current.blogComments) {
          commentMap.set(c.id, c);
        }
      }
      for (const c of normalizedRemote.blogComments) {
        if (!commentMap.has(c.id)) {
          commentMap.set(c.id, c);
        }
      }
      const mergedComments = Array.from(commentMap.values())
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 25000);

      const next: LocalPortfolioDatabase = {
        ...current,
        updatedAt: new Date().toISOString(),
        content: nextContent,
        blogComments: mergedComments,
        deletedDocIds: mode === 'replace' ? {} : current.deletedDocIds || {},
      };
      writeAtomic(next);
      return next;
    },

    updateSettings(input: SiteSettings): SiteSettings {
      const current = readOrInitialize();
      const merged: SiteSettings = {
        ...current.content.settings,
        ...input,
      };
      const checked = sanitizeSiteSettings(merged);
      if (!checked.valid || !checked.payload) {
        throw new DbValidationError(checked.error || 'Invalid site settings.', 400);
      }
      current.content.settings = checked.payload;
      current.updatedAt = new Date().toISOString();
      writeAtomic(current);
      return checked.payload;
    },

    upsertCollectionItem(
      colName: CmsCollectionName,
      id: string,
      rawItem: Record<string, unknown>,
    ): Record<string, unknown> {
      if (!ALLOWED_CMS_COLLECTIONS.has(colName)) {
        throw new DbValidationError(`Unsupported collection: ${colName}`, 400);
      }
      if (!isValidDocumentId(id)) {
        throw new DbValidationError('Invalid document ID.', 400);
      }
      const db = readOrInitialize();
      const contentMap = db.content as unknown as Record<
        CmsCollectionName,
        Array<Record<string, unknown> & { id: string; order?: number }>
      >;
      const list = contentMap[colName];
      const existingIndex = list.findIndex((entry) => entry.id === id);
      const fallbackOrder = existingIndex >= 0 ? existingIndex : list.length;
      const sanitized = sanitizeByCollection(colName, id, rawItem, fallbackOrder) as Record<string, unknown> & {
        id: string;
        order?: number;
      };

      const updatedList =
        existingIndex >= 0
          ? list.map((entry, idx) => (idx === existingIndex ? sanitized : entry))
          : [...list, sanitized];

      contentMap[colName] =
        colName === 'blogPosts'
          ? (sortBlogPostsNewestFirst(updatedList as unknown as BlogPost[]) as unknown as Array<
              Record<string, unknown> & { id: string; order?: number }
            >)
          : sortByOrder(updatedList);
      if (db.deletedDocIds?.[colName]) {
        db.deletedDocIds[colName] = db.deletedDocIds[colName]!.filter((deletedId) => deletedId !== id);
      }
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return sanitized;
    },

    reorderNavItems(items: NavItem[]): NavItem[] {
      if (!Array.isArray(items)) {
        throw new DbValidationError('Expected an array of navigation items.', 400);
      }
      const db = readOrInitialize();
      const nextNav: NavItem[] = [];
      items.forEach((item, index) => {
        if (!item || typeof item !== 'object' || !isValidDocumentId(item.id)) {
          throw new DbValidationError('Invalid navigation item in reorder payload.', 400);
        }
        nextNav.push({
          ...sanitizeNavItem({ ...item, order: index }, index),
          id: item.id,
        });
      });
      db.content.navItems = sortByOrder(nextNav);
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return db.content.navItems;
    },

    deleteCollectionItem(colName: CmsCollectionName, id: string): boolean {
      if (!ALLOWED_CMS_COLLECTIONS.has(colName)) {
        throw new DbValidationError(`Unsupported collection: ${colName}`, 400);
      }
      if (!isValidDocumentId(id)) {
        throw new DbValidationError('Invalid document ID.', 400);
      }
      const db = readOrInitialize();
      const list = db.content[colName] as Array<{ id: string }>;
      const filtered = list.filter((entry) => entry.id !== id);
      if (filtered.length === list.length) {
        return false;
      }
      (db.content[colName] as Array<{ id: string }>) = filtered;
      db.deletedDocIds = db.deletedDocIds || {};
      const existingDeleted = db.deletedDocIds[colName] || [];
      if (!existingDeleted.includes(id)) {
        db.deletedDocIds[colName] = [...existingDeleted, id].slice(-1000);
      }
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return true;
    },

    incrementBlogView(id: string): number | null {
      if (!isValidDocumentId(id)) return null;
      const db = readOrInitialize();
      const post = db.content.blogPosts.find((p) => p.id === id && p.visibility !== 'draft');
      if (!post) return null;
      post.views = Math.max(0, Number(post.views || 0)) + 1;
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return post.views;
    },

    toggleBlogLike(id: string, delta: number): { ok: boolean; likes: number } {
      if (!isValidDocumentId(id)) {
        return { ok: false, likes: 0 };
      }
      if (delta !== 1 && delta !== -1) {
        throw new DbValidationError('Like delta must be 1 or -1.', 400);
      }
      const db = readOrInitialize();
      const post = db.content.blogPosts.find((p) => p.id === id && p.visibility !== 'draft');
      if (!post) {
        return { ok: false, likes: 0 };
      }
      post.likes = Math.max(0, Number(post.likes || 0) + delta);
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return { ok: true, likes: post.likes };
    },

    listBlogComments(postId?: string, includeDrafts = false): BlogComment[] {
      const db = readOrInitialize();
      const visiblePostIds = new Set(
        db.content.blogPosts
          .filter((p) => includeDrafts || p.visibility !== 'draft')
          .map((p) => p.id),
      );
      return db.blogComments
        .filter((c) => {
          if (!visiblePostIds.has(c.postId)) return false;
          if (postId && c.postId !== postId) return false;
          return true;
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    },

    addBlogComment(
      postId: string,
      input: { authorName: string; text: string },
    ): BlogComment {
      if (!isValidDocumentId(postId)) {
        throw new DbValidationError('Invalid post ID.', 400);
      }
      const authorName = String(input.authorName || '').trim().slice(0, 80);
      const text = String(input.text || '').trim().slice(0, 1000);
      if (authorName.length < 2) {
        throw new DbValidationError('Please enter your name (at least 2 characters).', 400);
      }
      if (text.length < 2) {
        throw new DbValidationError('Please write a comment (at least 2 characters).', 400);
      }
      const db = readOrInitialize();
      const post = db.content.blogPosts.find((p) => p.id === postId && p.visibility !== 'draft');
      if (!post) {
        throw new DbValidationError('Blog post not found.', 404);
      }
      const created: BlogComment = {
        id: `cmt-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        postId,
        authorName,
        text,
        createdAt: new Date().toISOString(),
      };
      db.blogComments = [created, ...db.blogComments].slice(0, 25000);
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return created;
    },

    deleteBlogComment(postId: string, commentId: string): boolean {
      if (!isValidDocumentId(postId) || !isValidDocumentId(commentId)) {
        throw new DbValidationError('Invalid comment ID.', 400);
      }
      const db = readOrInitialize();
      const next = db.blogComments.filter(
        (c) => !(c.id === commentId && c.postId === postId),
      );
      if (next.length === db.blogComments.length) {
        return false;
      }
      db.blogComments = next;
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return true;
    },

    createContactMessage(input: {
      name: string;
      email: string;
      subject: string;
      message: string;
    }): ContactMessageItem {
      const name = String(input.name || '').trim().slice(0, 120);
      const email = String(input.email || '').trim().slice(0, 160);
      const subject = String(input.subject || '').trim().slice(0, 200);
      const message = String(input.message || '').trim().slice(0, 4000);

      if (!name || !email || !subject || !message) {
        throw new DbValidationError('Name, email, subject, and message are required.', 400);
      }
      if (!email.includes('@') || email.length < 5) {
        throw new DbValidationError('Please enter a valid email address.', 400);
      }

      const db = readOrInitialize();
      const created: ContactMessageItem = {
        id: `msg-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        name,
        email,
        subject,
        message,
        status: 'unread',
        createdAt: new Date().toISOString(),
      };
      db.contactMessages = [created, ...db.contactMessages].slice(0, 500);
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return created;
    },

    listContactMessages(): ContactMessageItem[] {
      const db = readOrInitialize();
      return [...db.contactMessages].sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || ''),
      );
    },

    updateContactMessageStatus(
      id: string,
      status: 'unread' | 'read' | 'archived',
    ): ContactMessageItem | null {
      if (!isValidDocumentId(id)) {
        throw new DbValidationError('Invalid message ID.', 400);
      }
      if (status !== 'unread' && status !== 'read' && status !== 'archived') {
        throw new DbValidationError('Invalid message status.', 400);
      }
      const db = readOrInitialize();
      const msg = db.contactMessages.find((m) => m.id === id);
      if (!msg) return null;
      msg.status = status;
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return msg;
    },

    deleteContactMessage(id: string): boolean {
      if (!isValidDocumentId(id)) {
        throw new DbValidationError('Invalid message ID.', 400);
      }
      const db = readOrInitialize();
      const next = db.contactMessages.filter((m) => m.id !== id);
      if (next.length === db.contactMessages.length) {
        return false;
      }
      db.contactMessages = next;
      db.updatedAt = new Date().toISOString();
      writeAtomic(db);
      return true;
    },

    hasAdminCredentials(): boolean {
      const db = readOrInitialize();
      return Boolean(db.adminCredentials?.username && db.adminCredentials?.passwordHash);
    },

    getAdminUsername(): string | null {
      const db = readOrInitialize();
      return db.adminCredentials?.username || null;
    },

    setAdminCredentials(usernameInput: string, passwordInput: string): { username: string; updatedAt: string } {
      const username = String(usernameInput || '').trim();
      const password = String(passwordInput || '');
      if (!ADMIN_USERNAME_REGEX.test(username)) {
        throw new DbValidationError(
          'Username must be 3–80 characters (letters, numbers, ., _, -, +, or @).',
          400,
        );
      }
      if (password.length < 8 || password.length > 128) {
        throw new DbValidationError('Password must be 8–128 characters long.', 400);
      }
      const db = readOrInitialize();
      const updatedAt = new Date().toISOString();
      db.adminCredentials = {
        username,
        passwordHash: hashAdminPassword(password),
        updatedAt,
      };
      db.updatedAt = updatedAt;
      writeAtomic(db);
      return { username, updatedAt };
    },

    verifyAdminCredentials(usernameInput: string, passwordInput: string): { valid: boolean; username: string | null } {
      const db = readOrInitialize();
      const stored = db.adminCredentials;
      if (!stored) {
        return { valid: false, username: null };
      }
      const normalizedInput = String(usernameInput || '').trim().toLowerCase();
      const normalizedStored = stored.username.trim().toLowerCase();
      if (!normalizedInput || normalizedInput !== normalizedStored) {
        return { valid: false, username: null };
      }
      const valid = verifyAdminPasswordHash(String(passwordInput || ''), stored.passwordHash);
      return { valid, username: valid ? stored.username : null };
    },
  };
}
