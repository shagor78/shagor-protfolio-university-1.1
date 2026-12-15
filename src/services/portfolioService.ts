import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BlogComment,
  BlogPost,
  ContactMessageItem,
  DEFAULT_PORTFOLIO_CONTENT,
  EducationItem,
  ExperienceItem,
  HeroStackTile,
  HeroStat,
  NavItem,
  PortfolioContent,
  ProjectItem,
  SiteSettings,
  SkillCategory,
  TrainingCourseItem,
} from '../data/resumeData';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  isAuthorizedAdminEmail,
  isValidDocumentId,
  MAX_DATA_URL_LENGTH,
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
  sortByOrder,
  UploadKind,
  validateUploadFile,
} from '../utils/cmsValidation';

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

const ALL_CMS_COLLECTIONS: CmsCollectionName[] = [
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

let expressProbePromise: Promise<boolean> | null = null;
let expressKnownAvailable: boolean | null = null;

function isJsonResponse(response: Response): boolean {
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json');
}

async function isExpressBackendAvailable(): Promise<boolean> {
  if (expressKnownAvailable !== null) {
    return expressKnownAvailable;
  }
  if (!expressProbePromise) {
    expressProbePromise = (async () => {
      try {
        const res = await fetch('/api/portfolio', {
          method: 'GET',
          cache: 'no-store',
        });
        const available = res.ok && isJsonResponse(res);
        expressKnownAvailable = available;
        return available;
      } catch {
        expressKnownAvailable = false;
        return false;
      }
    })();
  }
  return expressProbePromise;
}

export function formatCmsError(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const raw = err.message.trim();
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string; path?: string };
      const inner = parsed.error || fallback;
      if (inner.toLowerCase().includes('permission')) {
        return `Permission denied on ${parsed.path || 'database'}. Verify you are signed in with an authorized admin account and Firestore security rules are deployed.`;
      }
      return inner;
    } catch {
      return raw;
    }
  }
  return raw;
}

function timestampToIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isAuthorizedAdminEmail(user.email)) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

async function getAdminAuthHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Administrator sign-in is required.');
  }
  const idToken = await user.getIdToken();
  return { Authorization: `Bearer ${idToken}` };
}

async function parseJsonResponse<T>(response: Response, fallbackError: string): Promise<T> {
  let payload: (T & { error?: string }) | null = null;
  if (isJsonResponse(response)) {
    try {
      payload = (await response.json()) as T & { error?: string };
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    throw new Error(payload?.error || fallbackError);
  }
  if (!payload) {
    throw new Error(fallbackError);
  }
  return payload;
}

function sanitizeCmsPayload(colName: CmsCollectionName, raw: unknown): Record<string, unknown> {
  switch (colName) {
    case 'navItems':
      return sanitizeNavItem(raw as NavItem);
    case 'heroStats':
      return sanitizeHeroStat(raw as HeroStat);
    case 'heroStackTiles':
      return sanitizeHeroStackTile(raw as HeroStackTile);
    case 'educationItems':
      return sanitizeEducationItem(raw as EducationItem);
    case 'trainingCourses':
      return sanitizeTrainingCourse(raw as TrainingCourseItem);
    case 'experiences':
      return sanitizeExperienceItem(raw as ExperienceItem);
    case 'projects':
      return sanitizeProjectItem(raw as ProjectItem);
    case 'skillCategories':
      return sanitizeSkillCategory(raw as SkillCategory);
    case 'blogPosts':
      return sanitizeBlogPost(raw as BlogPost);
  }
}

async function fetchCollectionFromFirestore<T extends { id: string; order?: number }>(
  colName: CmsCollectionName,
  includeDrafts: boolean,
): Promise<T[]> {
  try {
    const colRef = collection(db, colName);
    const q = includeDrafts
      ? query(colRef, limit(100))
      : query(colRef, where('visibility', '==', 'public'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      ...(d.data() as Omit<T, 'id'>),
      id: d.id,
    })) as T[];
    return sortByOrder(items);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

async function fetchPortfolioContentFromFirestore(includeDrafts: boolean): Promise<{
  content: PortfolioContent;
  isSeeded: boolean;
  needsNavSeed: boolean;
}> {
  await testFirestoreConnection();

  let settingsSnap;
  try {
    settingsSnap = await getDoc(doc(db, 'siteSettings', 'main'));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'siteSettings/main');
  }

  if (!settingsSnap.exists()) {
    return {
      content: DEFAULT_PORTFOLIO_CONTENT,
      isSeeded: false,
      needsNavSeed: true,
    };
  }

  const rawSettings = settingsSnap.data() as Partial<SiteSettings>;
  const settings: SiteSettings = {
    ...DEFAULT_PORTFOLIO_CONTENT.settings,
    ...rawSettings,
  };

  const [
    navItems,
    heroStats,
    heroStackTiles,
    educationItems,
    trainingCourses,
    experiences,
    projects,
    skillCategories,
    blogPosts,
  ] = await Promise.all([
    fetchCollectionFromFirestore<NavItem>('navItems', includeDrafts),
    fetchCollectionFromFirestore<HeroStat>('heroStats', includeDrafts),
    fetchCollectionFromFirestore<HeroStackTile>('heroStackTiles', includeDrafts),
    fetchCollectionFromFirestore<EducationItem>('educationItems', includeDrafts),
    fetchCollectionFromFirestore<TrainingCourseItem>('trainingCourses', includeDrafts),
    fetchCollectionFromFirestore<ExperienceItem>('experiences', includeDrafts),
    fetchCollectionFromFirestore<ProjectItem>('projects', includeDrafts),
    fetchCollectionFromFirestore<SkillCategory>('skillCategories', includeDrafts),
    fetchCollectionFromFirestore<BlogPost>('blogPosts', includeDrafts),
  ]);

  const needsNavSeed = navItems.length === 0;

  return {
    content: {
      settings,
      navItems: needsNavSeed ? DEFAULT_PORTFOLIO_CONTENT.navItems : navItems,
      heroStats,
      heroStackTiles,
      educationItems,
      trainingCourses,
      experiences,
      projects,
      skillCategories,
      blogPosts,
    },
    isSeeded: true,
    needsNavSeed,
  };
}

async function ensureFirestoreSeededBeforeWrite(): Promise<void> {
  const settingsRef = doc(db, 'siteSettings', 'main');
  let snap;
  try {
    snap = await getDoc(settingsRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'siteSettings/main');
  }
  if (!snap.exists()) {
    await seedDefaultPortfolioToFirestoreInternal();
  }
}

async function seedDefaultPortfolioToFirestoreInternal(): Promise<void> {
  const batch = writeBatch(db);
  const checkedSettings = sanitizeSiteSettings(DEFAULT_PORTFOLIO_CONTENT.settings);
  if (checkedSettings.valid && checkedSettings.payload) {
    batch.set(doc(db, 'siteSettings', 'main'), {
      ...checkedSettings.payload,
      updatedAt: serverTimestamp(),
    });
  }

  const collectionsMap: Record<CmsCollectionName, Array<{ id: string }>> = {
    navItems: DEFAULT_PORTFOLIO_CONTENT.navItems,
    heroStats: DEFAULT_PORTFOLIO_CONTENT.heroStats,
    heroStackTiles: DEFAULT_PORTFOLIO_CONTENT.heroStackTiles,
    educationItems: DEFAULT_PORTFOLIO_CONTENT.educationItems,
    trainingCourses: DEFAULT_PORTFOLIO_CONTENT.trainingCourses,
    experiences: DEFAULT_PORTFOLIO_CONTENT.experiences,
    projects: DEFAULT_PORTFOLIO_CONTENT.projects,
    skillCategories: DEFAULT_PORTFOLIO_CONTENT.skillCategories,
    blogPosts: DEFAULT_PORTFOLIO_CONTENT.blogPosts,
  };

  for (const colName of ALL_CMS_COLLECTIONS) {
    for (const item of collectionsMap[colName]) {
      const sanitized = sanitizeCmsPayload(colName, item);
      batch.set(doc(db, colName, item.id), {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function fetchPortfolioContent(includeDrafts: boolean): Promise<{
  content: PortfolioContent;
  isSeeded: boolean;
  needsNavSeed: boolean;
}> {
  if (expressKnownAvailable !== false) {
    const headers: Record<string, string> = {};
    if (includeDrafts && auth.currentUser) {
      try {
        const idToken = await auth.currentUser.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      } catch {
        // Fall back to public fetch if token retrieval fails
      }
    }

    try {
      const response = await fetch('/api/portfolio', {
        method: 'GET',
        headers,
        cache: 'no-store',
      });

      if (response.ok && isJsonResponse(response)) {
        expressKnownAvailable = true;
        return parseJsonResponse<{
          content: PortfolioContent;
          isSeeded: boolean;
          needsNavSeed: boolean;
        }>(response, 'Failed to load portfolio data.');
      }
      expressKnownAvailable = false;
    } catch {
      expressKnownAvailable = false;
    }
  }

  try {
    return await fetchPortfolioContentFromFirestore(includeDrafts);
  } catch (err) {
    console.error('Firestore read fallback to default content:', err);
    return {
      content: DEFAULT_PORTFOLIO_CONTENT,
      isSeeded: false,
      needsNavSeed: false,
    };
  }
}

export async function seedDefaultPortfolioToFirestore(): Promise<void> {
  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/portfolio/seed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to restore default content.');
    return;
  }

  await seedDefaultPortfolioToFirestoreInternal();
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const checked = sanitizeSiteSettings(settings);
  if (!checked.valid || !checked.payload) {
    throw new Error(checked.error || 'Invalid site settings.');
  }

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(checked.payload),
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to save site settings.');
    return;
  }

  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      ...checked.payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/main');
  }
}

async function saveCmsDocument<T extends { id: string }>(
  colName: CmsCollectionName,
  item: T,
  errorLabel: string,
): Promise<void> {
  if (!isValidDocumentId(item.id)) {
    throw new Error(`Invalid ${errorLabel} ID`);
  }

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(
      `/api/cms/${encodeURIComponent(colName)}/${encodeURIComponent(item.id)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(item),
      },
    );
    await parseJsonResponse<{ ok: boolean }>(response, `Failed to save ${errorLabel}.`);
    return;
  }

  await ensureFirestoreSeededBeforeWrite();
  const sanitized = sanitizeCmsPayload(colName, item);
  const path = `${colName}/${item.id}`;
  try {
    await setDoc(doc(db, colName, item.id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveNavItem(item: NavItem): Promise<void> {
  return saveCmsDocument('navItems', item, 'navigation item');
}

export async function saveNavItemsOrder(items: NavItem[]): Promise<void> {
  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/cms/navItems/order', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify({ items }),
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to update navigation order.');
    return;
  }

  await ensureFirestoreSeededBeforeWrite();
  const batch = writeBatch(db);
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!isValidDocumentId(item.id)) continue;
    const sanitized = sanitizeNavItem({ ...item, order: i }, i);
    batch.set(doc(db, 'navItems', item.id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'navItems');
  }
}

export async function saveHeroStat(item: HeroStat): Promise<void> {
  return saveCmsDocument('heroStats', item, 'hero stat');
}

export async function saveHeroStackTile(item: HeroStackTile): Promise<void> {
  return saveCmsDocument('heroStackTiles', item, 'stack tile');
}

export async function saveEducationItem(item: EducationItem): Promise<void> {
  return saveCmsDocument('educationItems', item, 'education item');
}

export async function saveTrainingCourse(item: TrainingCourseItem): Promise<void> {
  return saveCmsDocument('trainingCourses', item, 'training course');
}

export async function saveExperienceItem(item: ExperienceItem): Promise<void> {
  return saveCmsDocument('experiences', item, 'experience');
}

export async function saveProjectItem(item: ProjectItem): Promise<void> {
  return saveCmsDocument('projects', item, 'project');
}

export async function saveSkillCategory(item: SkillCategory): Promise<void> {
  return saveCmsDocument('skillCategories', item, 'skill category');
}

export async function saveBlogPost(item: BlogPost): Promise<void> {
  return saveCmsDocument('blogPosts', item, 'blog post');
}

export async function incrementBlogPostView(id: string): Promise<void> {
  if (!isValidDocumentId(id)) return;
  if (await isExpressBackendAvailable()) {
    try {
      await fetch(`/api/blog/${encodeURIComponent(id)}/view`, {
        method: 'POST',
      });
    } catch {
      // Ignore transient analytics failures
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'blogPosts', id), {
      views: increment(1),
    });
  } catch {
    // Ignore transient analytics failures
  }
}

export async function toggleBlogPostLike(id: string, delta: 1 | -1): Promise<boolean> {
  if (!isValidDocumentId(id)) return false;
  if (await isExpressBackendAvailable()) {
    try {
      const response = await fetch(`/api/blog/${encodeURIComponent(id)}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  try {
    await updateDoc(doc(db, 'blogPosts', id), {
      likes: increment(delta),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchBlogComments(postIds?: string[]): Promise<BlogComment[]> {
  if (await isExpressBackendAvailable()) {
    try {
      const url =
        postIds && postIds.length === 1
          ? `/api/blog/${encodeURIComponent(postIds[0])}/comments`
          : '/api/blog/comments';
      const response = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (!response.ok || !isJsonResponse(response)) return [];
      const data = (await response.json()) as { comments?: BlogComment[] };
      return Array.isArray(data.comments) ? data.comments : [];
    } catch {
      return [];
    }
  }

  const ids = (postIds && postIds.length > 0 ? postIds : []).filter(isValidDocumentId);
  if (ids.length === 0) return [];

  const results = await Promise.all(
    ids.map(async (postId) => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'blogPosts', postId, 'comments'),
            orderBy('createdAt', 'asc'),
            limit(50),
          ),
        );
        return snap.docs.map((d) => {
          const data = d.data() as {
            postId?: string;
            authorName?: string;
            text?: string;
            createdAt?: unknown;
          };
          return {
            id: d.id,
            postId: data.postId || postId,
            authorName: data.authorName || 'Reader',
            text: data.text || '',
            createdAt: timestampToIso(data.createdAt),
          } satisfies BlogComment;
        });
      } catch {
        return [];
      }
    }),
  );

  return results
    .flat()
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export async function addBlogComment(
  postId: string,
  input: { authorName: string; text: string },
): Promise<BlogComment> {
  if (!isValidDocumentId(postId)) {
    throw new Error('Invalid blog post ID.');
  }
  const authorName = input.authorName.trim().slice(0, 80);
  const text = input.text.trim().slice(0, 1000);
  if (authorName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (text.length < 2) {
    throw new Error('Please write a comment (at least 2 characters).');
  }

  if (await isExpressBackendAvailable()) {
    const response = await fetch(`/api/blog/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName, text }),
    });
    const data = await parseJsonResponse<{ comment: BlogComment }>(
      response,
      'Failed to post comment.',
    );
    return data.comment;
  }

  const commentId = `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `blogPosts/${postId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'blogPosts', postId, 'comments', commentId), {
      postId,
      authorName,
      text,
      createdAt: serverTimestamp(),
    });
    return {
      id: commentId,
      postId,
      authorName,
      text,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteBlogComment(postId: string, commentId: string): Promise<void> {
  if (!isValidDocumentId(postId) || !isValidDocumentId(commentId)) {
    throw new Error('Invalid comment ID.');
  }

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(
      `/api/blog/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
      {
        method: 'DELETE',
        headers: authHeader,
      },
    );
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to delete comment.');
    return;
  }

  const path = `blogPosts/${postId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'blogPosts', postId, 'comments', commentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteCmsDocument(colName: CmsCollectionName, id: string): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid document ID');

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(
      `/api/cms/${encodeURIComponent(colName)}/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeader,
      },
    );
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to delete item.');
    return;
  }

  const path = `${colName}/${id}`;
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToDataUrl(file: File, resolvedMime: string): Promise<string> {
  if (resolvedMime === 'image/svg+xml' || resolvedMime === 'image/gif') {
    const raw = await readFileAsDataUrl(file);
    if (raw.length > MAX_DATA_URL_LENGTH) {
      throw new Error(
        `Image is too large (${Math.round(file.size / 1024)} KB) for inline storage. Please use a file under 520 KB or paste an HTTPS image link.`,
      );
    }
    return raw;
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  if (rawDataUrl.length <= 450_000) {
    return rawDataUrl;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = rawDataUrl;
  });

  const maxSide = 1400;
  let width = img.naturalWidth || 1200;
  let height = img.naturalHeight || 900;
  if (width > maxSide || height > maxSide) {
    const ratio = Math.min(maxSide / width, maxSide / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process image in browser.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = resolvedMime === 'image/png' ? 'image/webp' : 'image/jpeg';
  for (const quality of [0.82, 0.68, 0.52]) {
    const encoded = canvas.toDataURL(outputMime, quality);
    if (encoded.length <= MAX_DATA_URL_LENGTH) {
      return encoded;
    }
  }

  throw new Error(
    'Image remains too large after compression. Please choose a smaller image or paste an HTTPS URL.',
  );
}

export async function uploadPortfolioFile(
  file: File,
  kind: UploadKind,
): Promise<{ url: string; fileName: string; mimeType: string; size: number }> {
  const check = validateUploadFile(file, kind);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid file selected.');
  }
  const resolvedContentType = check.resolvedMime || file.type || 'application/octet-stream';

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(`/api/upload?kind=${encodeURIComponent(kind)}`, {
      method: 'POST',
      headers: {
        ...authHeader,
        'Content-Type': resolvedContentType,
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    });
    const data = await parseJsonResponse<{
      url?: string;
      fileName?: string;
      mimeType?: string;
      size?: number;
    }>(response, 'Upload failed.');
    if (!data.url) {
      throw new Error('Upload failed.');
    }
    return {
      url: data.url,
      fileName: data.fileName || file.name,
      mimeType: data.mimeType || resolvedContentType,
      size: data.size || file.size,
    };
  }

  // Static SPA hosting (e.g. Vercel): encode supported images/PDFs into bounded data URLs for Firestore
  if (resolvedContentType.startsWith('video/')) {
    throw new Error(
      'Direct video file upload requires the Node server. On static hosting, paste a hosted MP4/WebM HTTPS URL instead.',
    );
  }

  if (resolvedContentType === 'application/pdf') {
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error(
        `PDF is ${Math.round(file.size / 1024)} KB, which exceeds the 540 KB limit for direct database storage on static hosting. Please compress the PDF or paste a public Google Drive / HTTPS link below.`,
      );
    }
    return {
      url: dataUrl,
      fileName: file.name,
      mimeType: resolvedContentType,
      size: file.size,
    };
  }

  const compressedUrl = await compressImageToDataUrl(file, resolvedContentType);
  return {
    url: compressedUrl,
    fileName: file.name,
    mimeType: resolvedContentType,
    size: file.size,
  };
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  if (await isExpressBackendAvailable()) {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to send inquiry.');
    return;
  }

  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `contactMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'contactMessages', msgId), {
      name: input.name.trim().slice(0, 120),
      email: input.email.trim().slice(0, 160),
      subject: input.subject.trim().slice(0, 200),
      message: input.message.trim().slice(0, 4000),
      status: 'unread',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchContactMessages(): Promise<ContactMessageItem[]> {
  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/contact', {
      method: 'GET',
      headers: authHeader,
      cache: 'no-store',
    });
    const data = await parseJsonResponse<{ messages: ContactMessageItem[] }>(
      response,
      'Failed to load inquiries.',
    );
    return Array.isArray(data.messages) ? data.messages : [];
  }

  try {
    const snap = await getDocs(
      query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => {
      const data = d.data() as {
        name?: string;
        email?: string;
        subject?: string;
        message?: string;
        status?: 'unread' | 'read' | 'archived';
        createdAt?: unknown;
      };
      return {
        id: d.id,
        name: data.name || '',
        email: data.email || '',
        subject: data.subject || '',
        message: data.message || '',
        status: data.status || 'unread',
        createdAt: timestampToIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: 'unread' | 'read' | 'archived',
): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid message ID');

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(`/api/contact/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify({ status }),
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to update inquiry status.');
    return;
  }

  const path = `contactMessages/${id}`;
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid message ID');

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch(`/api/contact/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeader,
    });
    await parseJsonResponse<{ ok: boolean }>(response, 'Failed to delete inquiry.');
    return;
  }

  const path = `contactMessages/${id}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
