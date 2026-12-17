import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  updatePassword,
  updateProfile,
  User,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type DocumentData,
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
  firebaseProjectId,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  ALL_CMS_COLLECTION_KEYS,
  combineDeletedDocIdsMap,
  formatFirebaseAuthError,
  isAuthorizedAdminEmail,
  isValidDocumentId,
  MAX_DATA_URL_LENGTH,
  mergePortfolioContentNonDestructive,
  mergePortfolioContentWithVault,
  type PersistentVaultData,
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
        if (parsed.path === 'siteSettings/main') {
          return `Firestore rules on project "${firebaseProjectId}" are not deployed yet (public read blocked on siteSettings/main). Publish firestore.rules in Firebase Console → Firestore Database → Rules or run: npx firebase-tools deploy --only firestore:rules --project ${firebaseProjectId}`;
        }
        return `Permission denied on ${parsed.path || 'database'}. Verify you are signed in with an authorized admin account and firestore.rules is deployed to "${firebaseProjectId}".`;
      }
      if (inner.toLowerCase().includes('offline') || inner.toLowerCase().includes('not found')) {
        return `Firestore database "(default)" on project "${firebaseProjectId}" is not created yet or is offline. Open Firebase Console → Firestore Database → Create database, then publish firestore.rules.`;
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

export interface AdminAuthStatus {
  backend: 'express' | 'vercel' | 'firebase';
  hasCustomCredentials: boolean;
  envConfigured: boolean;
}

let memoryAdminToken: string | null = null;
let memoryAdminUsername: string | null = null;

export function getMemoryAdminSession(): { username: string; token: string } | null {
  if (!memoryAdminToken || !memoryAdminUsername) return null;
  return { username: memoryAdminUsername, token: memoryAdminToken };
}

export function clearMemoryAdminSession(): void {
  memoryAdminToken = null;
  memoryAdminUsername = null;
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
  if (memoryAdminToken) {
    return { Authorization: `Bearer ${memoryAdminToken}` };
  }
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

const FIRESTORE_PAGE_SIZE = 100;
const MAX_FIRESTORE_PAGES = 50; // Supports up to 5,000 documents per collection cleanly via bounded cursor pagination

async function fetchCollectionFromFirestore<T extends { id: string; order?: number }>(
  colName: CmsCollectionName,
  includeDrafts: boolean,
): Promise<T[]> {
  try {
    const colRef = collection(db, colName);
    const items: T[] = [];
    let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
    let useExplicitDocIdOrder = true;

    for (let page = 0; page < MAX_FIRESTORE_PAGES; page += 1) {
      const constraints: QueryConstraint[] = [];
      if (!includeDrafts) {
        constraints.push(where('visibility', '==', 'public'));
      }
      if (useExplicitDocIdOrder) {
        constraints.push(orderBy(documentId()));
      }
      if (lastDoc) {
        constraints.push(startAfter(lastDoc));
      }
      constraints.push(limit(FIRESTORE_PAGE_SIZE));

      let snap;
      try {
        snap = await getDocs(query(colRef, ...constraints));
      } catch (queryErr) {
        const msg = queryErr instanceof Error ? queryErr.message.toLowerCase() : '';
        if (useExplicitDocIdOrder && !includeDrafts && (msg.includes('index') || msg.includes('precondition'))) {
          useExplicitDocIdOrder = false;
          const fallbackConstraints: QueryConstraint[] = [where('visibility', '==', 'public')];
          if (lastDoc) fallbackConstraints.push(startAfter(lastDoc));
          fallbackConstraints.push(limit(FIRESTORE_PAGE_SIZE));
          snap = await getDocs(query(colRef, ...fallbackConstraints));
        } else {
          throw queryErr;
        }
      }

      for (const d of snap.docs) {
        items.push({
          ...(d.data() as Omit<T, 'id'>),
          id: d.id,
        } as T);
      }

      if (snap.docs.length < FIRESTORE_PAGE_SIZE) {
        break;
      }
      lastDoc = snap.docs[snap.docs.length - 1];
    }

    if (colName === 'blogPosts') {
      return sortBlogPostsNewestFirst(items as unknown as BlogPost[]) as unknown as T[];
    }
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
  const settingsRef = doc(db, 'siteSettings', 'main');
  let existingSettingsSnap;
  try {
    existingSettingsSnap = await getDoc(settingsRef);
  } catch {
    existingSettingsSnap = null;
  }

  const batch = writeBatch(db);
  if (!existingSettingsSnap || !existingSettingsSnap.exists()) {
    const checkedSettings = sanitizeSiteSettings(DEFAULT_PORTFOLIO_CONTENT.settings);
    if (checkedSettings.valid && checkedSettings.payload) {
      batch.set(settingsRef, {
        ...checkedSettings.payload,
        updatedAt: serverTimestamp(),
      });
    }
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
    // Only fill missing default items so existing user posts/edits are never overwritten
    let existingIds = new Set<string>();
    try {
      const existingSnap = await getDocs(query(collection(db, colName), limit(100)));
      existingIds = new Set(existingSnap.docs.map((d) => d.id));
    } catch {
      existingIds = new Set<string>();
    }
    for (const item of collectionsMap[colName]) {
      if (existingIds.has(item.id)) continue;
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

async function canMirrorToFirestoreAsAdmin(): Promise<boolean> {
  try {
    return await checkUserIsAdmin(auth.currentUser);
  } catch {
    return false;
  }
}

const PORTFOLIO_CACHE_KEY = 'portfolio_last_good_content_v1';
const PORTFOLIO_VAULT_KEY = 'portfolio_persistent_vault_v1';
const IDB_DB_NAME = 'shagor_portfolio_vault_db';
const IDB_STORE_NAME = 'vault';
const IDB_RECORD_KEY = 'primary_v1';

function normalizeVaultShape(raw: Partial<PersistentVaultData> | null | undefined): PersistentVaultData {
  if (!raw || typeof raw !== 'object') {
    return { collections: {}, deletedDocIds: {} };
  }
  return {
    settings: raw.settings,
    collections: raw.collections && typeof raw.collections === 'object' ? raw.collections : {},
    deletedDocIds: raw.deletedDocIds && typeof raw.deletedDocIds === 'object' ? raw.deletedDocIds : {},
  };
}

function readLocalVaultSync(): PersistentVaultData {
  if (typeof window === 'undefined') {
    return { collections: {}, deletedDocIds: {} };
  }
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_VAULT_KEY);
    if (!raw) return { collections: {}, deletedDocIds: {} };
    return normalizeVaultShape(JSON.parse(raw) as Partial<PersistentVaultData>);
  } catch {
    return { collections: {}, deletedDocIds: {} };
  }
}

function writeLocalVaultSync(vault: PersistentVaultData): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(vault);
    if (serialized.length <= 4_200_000) {
      window.localStorage.setItem(PORTFOLIO_VAULT_KEY, serialized);
    }
  } catch {
    // Ignore localStorage quota overflow — IndexedDB stores unlimited volume
  }
}

function openVaultIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE_NAME)) {
          database.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readVaultIdb(): Promise<PersistentVaultData | null> {
  const database = await openVaultIdb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(IDB_RECORD_KEY);
      req.onsuccess = () => {
        database.close();
        resolve(req.result ? normalizeVaultShape(req.result as Partial<PersistentVaultData>) : null);
      };
      req.onerror = () => {
        database.close();
        resolve(null);
      };
    } catch {
      database.close();
      resolve(null);
    }
  });
}

async function writeVaultIdb(vault: PersistentVaultData): Promise<void> {
  const database = await openVaultIdb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(vault, IDB_RECORD_KEY);
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => {
        database.close();
        resolve();
      };
    } catch {
      database.close();
      resolve();
    }
  });
}

function mergeTwoVaults(primary: PersistentVaultData, secondary: PersistentVaultData): PersistentVaultData {
  const mergedCols: PersistentVaultData['collections'] = {};
  const mergedDeleted: PersistentVaultData['deletedDocIds'] = {};

  for (const col of ALL_CMS_COLLECTION_KEYS) {
    const byId = new Map<string, { id: string; order?: number }>();
    for (const item of secondary.collections[col] || []) {
      if (item && item.id) byId.set(item.id, item);
    }
    for (const item of primary.collections[col] || []) {
      if (item && item.id) byId.set(item.id, item);
    }
    const list = Array.from(byId.values());
    if (list.length > 0) {
      mergedCols[col] = list;
    }

    const delSet = new Set<string>([
      ...(primary.deletedDocIds[col] || []),
      ...(secondary.deletedDocIds[col] || []),
    ]);
    if (delSet.size > 0) {
      mergedDeleted[col] = Array.from(delSet).slice(-1000);
    }
  }

  return {
    settings: primary.settings || secondary.settings,
    collections: mergedCols,
    deletedDocIds: mergedDeleted,
  };
}

async function readPersistentVaultAsync(): Promise<PersistentVaultData> {
  const localVault = readLocalVaultSync();
  const idbVault = await readVaultIdb();
  if (!idbVault) return localVault;
  return mergeTwoVaults(idbVault, localVault);
}

async function persistVault(vault: PersistentVaultData): Promise<void> {
  writeLocalVaultSync(vault);
  await writeVaultIdb(vault);
}

function recordSavedSettingsInVault(settings: SiteSettings): void {
  const vault = readLocalVaultSync();
  vault.settings = settings;
  writeLocalVaultSync(vault);
  void readPersistentVaultAsync().then((full) => {
    full.settings = settings;
    return writeVaultIdb(full);
  });
}

function recordSavedItemInVault<T extends { id: string; order?: number }>(
  colName: CmsCollectionName,
  item: T,
): void {
  const apply = (vault: PersistentVaultData): PersistentVaultData => {
    const list = [...(vault.collections[colName] || [])];
    const idx = list.findIndex((entry) => entry.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.push(item);
    }
    vault.collections[colName] = list;
    if (vault.deletedDocIds[colName]) {
      vault.deletedDocIds[colName] = vault.deletedDocIds[colName]!.filter((id) => id !== item.id);
    }
    return vault;
  };

  writeLocalVaultSync(apply(readLocalVaultSync()));
  void readPersistentVaultAsync().then((full) => writeVaultIdb(apply(full)));
}

function recordDeletedItemInVault(colName: CmsCollectionName, id: string): void {
  const apply = (vault: PersistentVaultData): PersistentVaultData => {
    if (vault.collections[colName]) {
      vault.collections[colName] = vault.collections[colName]!.filter((entry) => entry.id !== id);
    }
    const deleted = vault.deletedDocIds[colName] || [];
    if (!deleted.includes(id)) {
      vault.deletedDocIds[colName] = [...deleted, id].slice(-1000);
    }
    return vault;
  };

  writeLocalVaultSync(apply(readLocalVaultSync()));
  void readPersistentVaultAsync().then((full) => writeVaultIdb(apply(full)));
}

async function recordFullContentInVault(
  content: PortfolioContent,
  replaceMode = false,
): Promise<void> {
  const current = replaceMode
    ? ({ collections: {}, deletedDocIds: {} } satisfies PersistentVaultData)
    : await readPersistentVaultAsync();

  const incoming: PersistentVaultData = {
    settings: content.settings,
    collections: {
      navItems: content.navItems,
      heroStats: content.heroStats,
      heroStackTiles: content.heroStackTiles,
      educationItems: content.educationItems,
      trainingCourses: content.trainingCourses,
      experiences: content.experiences,
      projects: content.projects,
      skillCategories: content.skillCategories,
      blogPosts: content.blogPosts,
    },
    deletedDocIds: replaceMode ? {} : current.deletedDocIds,
  };

  const next = replaceMode ? incoming : mergeTwoVaults(incoming, current);
  await persistVault(next);
}

function readCachedPortfolioFallback(): PortfolioContent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PortfolioContent;
    if (parsed && parsed.settings && Array.isArray(parsed.blogPosts)) {
      return parsed;
    }
  } catch {
    // Ignore invalid cache
  }
  return null;
}

function writeCachedPortfolioFallback(content: PortfolioContent): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(content);
    if (serialized.length <= 2_500_000) {
      window.localStorage.setItem(PORTFOLIO_CACHE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

async function healExpressFromMergedContent(merged: PortfolioContent): Promise<void> {
  try {
    if (!memoryAdminToken && !auth.currentUser) return;
    const authHeader = await getAdminAuthHeader();
    await fetch('/api/portfolio/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify({ content: merged, mode: 'merge' }),
    });
  } catch {
    // Non-blocking auto-heal
  }
}

export async function fetchPortfolioContent(includeDrafts: boolean): Promise<{
  content: PortfolioContent;
  isSeeded: boolean;
  needsNavSeed: boolean;
  loadWarning?: string;
}> {
  const vault = await readPersistentVaultAsync();

  if (expressKnownAvailable !== false) {
    const headers: Record<string, string> = {};
    if (includeDrafts) {
      if (memoryAdminToken) {
        headers.Authorization = `Bearer ${memoryAdminToken}`;
      } else if (auth.currentUser) {
        try {
          const idToken = await auth.currentUser.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        } catch {
          // Fall back to public fetch if token retrieval fails
        }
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
        const localData = await parseJsonResponse<{
          content: PortfolioContent;
          isSeeded: boolean;
          needsNavSeed: boolean;
          deletedDocIds?: Record<string, string[]>;
        }>(response, 'Failed to load portfolio data.');

        let combined = localData.content;

        // Only merge extra Cloud Firestore records in Express mode when signed in as a verified Firebase admin
        // so unauthenticated local/preview page loads never fail on undeployed remote Firestore rules.
        if (await canMirrorToFirestoreAsAdmin()) {
          try {
            const cloudData = await fetchPortfolioContentFromFirestore(includeDrafts);
            if (cloudData.isSeeded) {
              combined = mergePortfolioContentNonDestructive(
                localData.content,
                cloudData.content,
                localData.deletedDocIds || {},
              );
            }
          } catch {
            // Cloud unreachable or rules not deployed yet; continue with local Express DB
          }
        }

        // Non-destructively merge browser persistent vault so container resets never lose user posts
        const { merged, hasVaultOverrides } = mergePortfolioContentWithVault(
          combined,
          vault,
          localData.deletedDocIds || {},
        );
        const visibleMerged = includeDrafts
          ? merged
          : {
              settings: merged.settings,
              navItems: merged.navItems.filter((item) => item.visibility !== 'draft'),
              heroStats: merged.heroStats.filter((item) => item.visibility !== 'draft'),
              heroStackTiles: merged.heroStackTiles.filter((item) => item.visibility !== 'draft'),
              educationItems: merged.educationItems.filter((item) => item.visibility !== 'draft'),
              trainingCourses: merged.trainingCourses.filter((item) => item.visibility !== 'draft'),
              experiences: merged.experiences.filter((item) => item.visibility !== 'draft'),
              projects: merged.projects.filter((item) => item.visibility !== 'draft'),
              skillCategories: merged.skillCategories.filter((item) => item.visibility !== 'draft'),
              blogPosts: merged.blogPosts.filter((item) => item.visibility !== 'draft'),
            };

        if (includeDrafts && hasVaultOverrides) {
          void healExpressFromMergedContent(merged);
        }

        writeCachedPortfolioFallback(visibleMerged);
        return {
          content: visibleMerged,
          isSeeded: localData.isSeeded,
          needsNavSeed: localData.needsNavSeed,
        };
      }
      expressKnownAvailable = false;
    } catch {
      expressKnownAvailable = false;
    }
  }

  try {
    const cloudResult = await fetchPortfolioContentFromFirestore(includeDrafts);
    const { merged } = mergePortfolioContentWithVault(cloudResult.content, vault, {});
    if (cloudResult.isSeeded) {
      writeCachedPortfolioFallback(merged);
    }
    return {
      ...cloudResult,
      content: merged,
    };
  } catch (err) {
    console.error('Firestore read fallback:', err);
    const cached = readCachedPortfolioFallback();
    if (cached) {
      const { merged } = mergePortfolioContentWithVault(cached, vault, {});
      return {
        content: merged,
        isSeeded: true,
        needsNavSeed: false,
        loadWarning: formatCmsError(err, 'Unable to reach cloud database; showing last saved copy.'),
      };
    }
    const { merged } = mergePortfolioContentWithVault(DEFAULT_PORTFOLIO_CONTENT, vault, {});
    return {
      content: merged,
      isSeeded: false,
      needsNavSeed: false,
      loadWarning: formatCmsError(err, 'Unable to load cloud database; showing defaults.'),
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
    if (await canMirrorToFirestoreAsAdmin()) {
      await seedDefaultPortfolioToFirestoreInternal().catch(() => {});
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    const vault = await readPersistentVaultAsync();
    const current: PortfolioContent = {
      settings: vault.settings || DEFAULT_PORTFOLIO_CONTENT.settings,
      navItems: (vault.collections.navItems as NavItem[] | undefined) || [],
      heroStats: (vault.collections.heroStats as HeroStat[] | undefined) || [],
      heroStackTiles: (vault.collections.heroStackTiles as HeroStackTile[] | undefined) || [],
      educationItems: (vault.collections.educationItems as EducationItem[] | undefined) || [],
      trainingCourses: (vault.collections.trainingCourses as TrainingCourseItem[] | undefined) || [],
      experiences: (vault.collections.experiences as ExperienceItem[] | undefined) || [],
      projects: (vault.collections.projects as ProjectItem[] | undefined) || [],
      skillCategories: (vault.collections.skillCategories as SkillCategory[] | undefined) || [],
      blogPosts: (vault.collections.blogPosts as BlogPost[] | undefined) || [],
    };
    const restored = mergePortfolioContentNonDestructive(current, DEFAULT_PORTFOLIO_CONTENT, {});
    await recordFullContentInVault(restored);
    writeCachedPortfolioFallback(restored);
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
    recordSavedSettingsInVault(checked.payload);
    if (await canMirrorToFirestoreAsAdmin()) {
      await setDoc(doc(db, 'siteSettings', 'main'), {
        ...checked.payload,
        updatedAt: serverTimestamp(),
      }).catch((err) => console.warn('Cloud Firestore settings mirror warning:', err));
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    recordSavedSettingsInVault(checked.payload);
    return;
  }

  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      ...checked.payload,
      updatedAt: serverTimestamp(),
    });
    recordSavedSettingsInVault(checked.payload);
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

  const sanitizedWithId = { ...sanitizeCmsPayload(colName, item), id: item.id } as T;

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
    recordSavedItemInVault(colName, sanitizedWithId as { id: string; order?: number });
    if (await canMirrorToFirestoreAsAdmin()) {
      await ensureFirestoreSeededBeforeWrite().catch(() => {});
      const sanitizedMirror = sanitizeCmsPayload(colName, item);
      await setDoc(doc(db, colName, item.id), {
        ...sanitizedMirror,
        updatedAt: serverTimestamp(),
      }).catch((err) => console.warn(`Cloud Firestore mirror warning (${colName}/${item.id}):`, err));
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    recordSavedItemInVault(colName, sanitizedWithId as { id: string; order?: number });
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
    recordSavedItemInVault(colName, sanitizedWithId as { id: string; order?: number });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveNavItem(item: NavItem): Promise<void> {
  return saveCmsDocument('navItems', item, 'navigation item');
}

export async function saveNavItemsOrder(items: NavItem[]): Promise<void> {
  const orderedNavItems: NavItem[] = items
    .filter((item) => isValidDocumentId(item.id))
    .map((item, idx) => ({ ...sanitizeNavItem({ ...item, order: idx }, idx), id: item.id }));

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
    for (const ordered of orderedNavItems) {
      recordSavedItemInVault('navItems', ordered);
    }
    if (await canMirrorToFirestoreAsAdmin()) {
      const batch = writeBatch(db);
      for (let i = 0; i < orderedNavItems.length; i += 1) {
        const ordered = orderedNavItems[i];
        batch.set(doc(db, 'navItems', ordered.id), {
          ...sanitizeNavItem(ordered, i),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit().catch((err) => console.warn('Cloud Firestore nav order mirror warning:', err));
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    for (const ordered of orderedNavItems) {
      recordSavedItemInVault('navItems', ordered);
    }
    return;
  }

  await ensureFirestoreSeededBeforeWrite();
  const batch = writeBatch(db);
  for (let i = 0; i < orderedNavItems.length; i += 1) {
    const ordered = orderedNavItems[i];
    batch.set(doc(db, 'navItems', ordered.id), {
      ...sanitizeNavItem(ordered, i),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    for (const ordered of orderedNavItems) {
      recordSavedItemInVault('navItems', ordered);
    }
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
    if (await canMirrorToFirestoreAsAdmin()) {
      await deleteDoc(doc(db, 'blogPosts', postId, 'comments', commentId)).catch(() => {});
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    throw new Error(
      'Deleting public visitor comments stored in Cloud Firestore requires connecting Google Admin once.',
    );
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
    recordDeletedItemInVault(colName, id);
    if (await canMirrorToFirestoreAsAdmin()) {
      await deleteDoc(doc(db, colName, id)).catch(() => {});
    }
    return;
  }

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    recordDeletedItemInVault(colName, id);
    return;
  }

  const path = `${colName}/${id}`;
  try {
    await deleteDoc(doc(db, colName, id));
    recordDeletedItemInVault(colName, id);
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
  for (const quality of [0.82, 0.68, 0.52, 0.38]) {
    const encoded = canvas.toDataURL(outputMime, quality);
    if (encoded.length <= MAX_DATA_URL_LENGTH) {
      return encoded;
    }
  }

  // Final scaled-down pass for ultra-high-resolution images so they still fit reliably in Firestore
  const compactSide = 960;
  const compactRatio = Math.min(compactSide / width, compactSide / height, 1);
  const compactCanvas = document.createElement('canvas');
  compactCanvas.width = Math.max(1, Math.round(width * compactRatio));
  compactCanvas.height = Math.max(1, Math.round(height * compactRatio));
  const compactCtx = compactCanvas.getContext('2d');
  if (compactCtx) {
    compactCtx.fillStyle = '#ffffff';
    compactCtx.fillRect(0, 0, compactCanvas.width, compactCanvas.height);
    compactCtx.drawImage(img, 0, 0, compactCanvas.width, compactCanvas.height);
    const compactEncoded = compactCanvas.toDataURL('image/jpeg', 0.55);
    if (compactEncoded.length <= MAX_DATA_URL_LENGTH) {
      return compactEncoded;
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

  // Store images inline as bounded compressed data URLs across ALL environments (Express + Vercel)
  // so uploaded photos never break with /uploads/ 404s across site updates or static deploys.
  if (resolvedContentType.startsWith('image/')) {
    try {
      const inlineImageUrl = await compressImageToDataUrl(file, resolvedContentType);
      return {
        url: inlineImageUrl,
        fileName: file.name,
        mimeType: resolvedContentType,
        size: file.size,
      };
    } catch (inlineErr) {
      // Only fall back to Express disk for oversized animated GIFs when Node server is active
      if (!(resolvedContentType === 'image/gif' && (await isExpressBackendAvailable()))) {
        throw inlineErr;
      }
    }
  }

  // For compact PDFs (e.g. certificates), prefer inline storage so they persist seamlessly in cloud sync too
  if (resolvedContentType === 'application/pdf') {
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return {
        url: dataUrl,
        fileName: file.name,
        mimeType: resolvedContentType,
        size: file.size,
      };
    }
    if (!(await isExpressBackendAvailable())) {
      throw new Error(
        `PDF is ${Math.round(file.size / 1024)} KB, which exceeds the 540 KB limit for direct database storage on static hosting. Please compress the PDF or paste a public Google Drive / HTTPS link below.`,
      );
    }
  }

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

  throw new Error(
    'Direct video file upload requires the Node server. On static hosting, paste a hosted MP4/WebM HTTPS URL instead.',
  );
}

export interface PortfolioBackupBundle {
  version: number;
  exportedAt: string;
  content: PortfolioContent;
  blogComments: BlogComment[];
}

async function writeFullContentToFirestore(
  content: PortfolioContent,
  blogComments: BlogComment[] = [],
): Promise<void> {
  const checkedSettings = sanitizeSiteSettings(content.settings);
  if (!checkedSettings.valid || !checkedSettings.payload) {
    throw new Error(checkedSettings.error || 'Invalid site settings in backup.');
  }

  const ops: Array<{ col: string; id: string; data: Record<string, unknown>; subCol?: string }> = [
    {
      col: 'siteSettings',
      id: 'main',
      data: {
        ...checkedSettings.payload,
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const collectionsMap: Record<CmsCollectionName, Array<{ id: string }>> = {
    navItems: content.navItems,
    heroStats: content.heroStats,
    heroStackTiles: content.heroStackTiles,
    educationItems: content.educationItems,
    trainingCourses: content.trainingCourses,
    experiences: content.experiences,
    projects: content.projects,
    skillCategories: content.skillCategories,
    blogPosts: content.blogPosts,
  };

  for (const colName of ALL_CMS_COLLECTIONS) {
    for (const item of collectionsMap[colName]) {
      if (!isValidDocumentId(item.id)) continue;
      ops.push({
        col: colName,
        id: item.id,
        data: {
          ...sanitizeCmsPayload(colName, item),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (let i = 0; i < ops.length; i += 400) {
    const chunk = ops.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, op.col, op.id), op.data);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'portfolioBackup');
    }
  }

  // Restore comments safely in bounded batches
  const validComments = blogComments.filter(
    (c) => isValidDocumentId(c.postId) && isValidDocumentId(c.id),
  );
  for (let i = 0; i < validComments.length; i += 400) {
    const chunk = validComments.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const c of chunk) {
      batch.set(doc(db, 'blogPosts', c.postId, 'comments', c.id), {
        postId: c.postId,
        authorName: String(c.authorName || 'Reader').slice(0, 80),
        text: String(c.text || '').slice(0, 1000),
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch {
      // Ignore duplicate/rule rejection on historical comment import
    }
  }
}

export async function exportPortfolioBackup(): Promise<PortfolioBackupBundle> {
  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/portfolio/backup', {
      method: 'GET',
      headers: authHeader,
      cache: 'no-store',
    });
    return parseJsonResponse<PortfolioBackupBundle>(response, 'Failed to export portfolio backup.');
  }

  const current = await fetchPortfolioContent(true);
  const postIds = current.content.blogPosts.slice(0, 100).map((p) => p.id);
  const comments = postIds.length > 0 ? await fetchBlogComments(postIds) : [];
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    content: current.content,
    blogComments: comments,
  };
}

export async function importPortfolioBackup(
  bundle: Partial<PortfolioBackupBundle>,
  mode: 'merge' | 'replace' = 'merge',
): Promise<void> {
  if (!bundle?.content || typeof bundle.content !== 'object') {
    throw new Error('Invalid backup file: missing portfolio content.');
  }

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/portfolio/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify({
        content: bundle.content,
        blogComments: Array.isArray(bundle.blogComments) ? bundle.blogComments : [],
        mode,
      }),
    });
    const synced = await parseJsonResponse<{ content: PortfolioContent }>(
      response,
      'Failed to import portfolio backup.',
    );
    await recordFullContentInVault(synced.content, mode === 'replace');
    if (await canMirrorToFirestoreAsAdmin()) {
      await writeFullContentToFirestore(
        synced.content,
        Array.isArray(bundle.blogComments) ? bundle.blogComments : [],
      );
    }
    return;
  }

  const current = await fetchPortfolioContent(true);
  const mergedContent =
    mode === 'replace'
      ? (bundle.content as PortfolioContent)
      : mergePortfolioContentNonDestructive(
          current.content,
          bundle.content as PortfolioContent,
          {},
        );

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    await recordFullContentInVault(mergedContent, mode === 'replace');
    writeCachedPortfolioFallback(mergedContent);
    return;
  }

  await writeFullContentToFirestore(
    mergedContent,
    Array.isArray(bundle.blogComments) ? bundle.blogComments : [],
  );
  await recordFullContentInVault(mergedContent, mode === 'replace');
}

export async function syncLocalAndCloudPortfolio(): Promise<{
  pushedToCloud: boolean;
  totalPosts: number;
  note: string;
}> {
  const isExpress = await isExpressBackendAvailable();
  const isCloudAdmin = await canMirrorToFirestoreAsAdmin();

  if (!isExpress) {
    const cloud = await fetchPortfolioContentFromFirestore(true);
    const vault = await readPersistentVaultAsync();
    const { merged } = mergePortfolioContentWithVault(cloud.content, vault, {});
    return {
      pushedToCloud: true,
      totalPosts: merged.blogPosts.length,
      note: `Cloud database synced (${merged.blogPosts.length} blog posts loaded).`,
    };
  }

  const authHeader = await getAdminAuthHeader();
  const localRes = await fetch('/api/portfolio', {
    method: 'GET',
    headers: authHeader,
    cache: 'no-store',
  });
  const localData = await parseJsonResponse<{
    content: PortfolioContent;
    deletedDocIds?: Record<string, string[]>;
  }>(localRes, 'Failed to read local database.');

  if (!isCloudAdmin) {
    throw new Error(
      'Sign in with Google Admin below/sidebar once so your browser can push local posts and images to Cloud Firestore (Vercel).',
    );
  }

  const vault = await readPersistentVaultAsync();
  const cloudData = await fetchPortfolioContentFromFirestore(true);
  const { merged: withVault } = mergePortfolioContentWithVault(
    localData.content,
    vault,
    localData.deletedDocIds || {},
  );
  const combinedDeleted = combineDeletedDocIdsMap(
    localData.deletedDocIds || {},
    (vault.deletedDocIds || {}) as Record<string, string[]>,
  );
  const mergedContent = cloudData.isSeeded
    ? mergePortfolioContentNonDestructive(
        withVault,
        cloudData.content,
        combinedDeleted,
      )
    : withVault;

  // 1) Persist merged content into local Express DB
  await fetch('/api/portfolio/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
    },
    body: JSON.stringify({ content: mergedContent, mode: 'merge' }),
  });

  // 2) Push merged content up to Cloud Firestore so Vercel stays 100% up to date
  await writeFullContentToFirestore(mergedContent, []);
  await recordFullContentInVault(mergedContent);
  writeCachedPortfolioFallback(mergedContent);

  return {
    pushedToCloud: true,
    totalPosts: mergedContent.blogPosts.length,
    note: `Synced ${mergedContent.blogPosts.length} blog posts, projects, and settings between Local DB and Cloud Firestore!`,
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

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    return [];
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

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    throw new Error('Updating Cloud Firestore inquiries requires connecting Google Admin.');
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

  if (memoryAdminToken && !(await canMirrorToFirestoreAsAdmin())) {
    throw new Error('Deleting Cloud Firestore inquiries requires connecting Google Admin.');
  }

  const path = `contactMessages/${id}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  if (await isExpressBackendAvailable()) {
    try {
      const response = await fetch('/api/auth/status', { method: 'GET', cache: 'no-store' });
      if (response.ok && isJsonResponse(response)) {
        const data = (await response.json()) as Partial<AdminAuthStatus>;
        return {
          backend: 'express',
          hasCustomCredentials: Boolean(data.hasCustomCredentials),
          envConfigured: Boolean(data.envConfigured),
        };
      }
    } catch {
      // Fall through to serverless / Firebase mode
    }
  }

  try {
    const response = await fetch('/api/auth/status', { method: 'GET', cache: 'no-store' });
    if (response.ok && isJsonResponse(response)) {
      const data = (await response.json()) as Partial<AdminAuthStatus>;
      if (data.backend === 'vercel') {
        return {
          backend: 'vercel',
          hasCustomCredentials: Boolean(data.hasCustomCredentials),
          envConfigured: Boolean(data.envConfigured),
        };
      }
    }
  } catch {
    // Fall through to Firebase mode
  }

  return {
    backend: 'firebase',
    hasCustomCredentials: true,
    envConfigured: false,
  };
}

export async function setupInitialAdminCredentials(
  username: string,
  password: string,
): Promise<{ username: string }> {
  const response = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  const data = await parseJsonResponse<{ ok: boolean; token: string; username: string }>(
    response,
    'Failed to save initial admin credentials.',
  );
  memoryAdminToken = data.token;
  memoryAdminUsername = data.username;
  return { username: data.username };
}

export function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error && err.message ? err.message : fallback;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  return formatFirebaseAuthError(code, rawMessage, hostname, firebaseProjectId);
}

export async function signInAdminWithPassword(
  identifier: string,
  password: string,
): Promise<{ mode: 'express' | 'vercel' | 'firebase'; username: string }> {
  const trimmedId = identifier.trim();
  if (!trimmedId || !password) {
    throw new Error('Please enter both your username and password.');
  }

  if (await isExpressBackendAvailable()) {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: trimmedId, password }),
    });
    const data = await parseJsonResponse<{ ok: boolean; token: string; username: string }>(
      response,
      'Invalid username or password.',
    );
    memoryAdminToken = data.token;
    memoryAdminUsername = data.username;
    return { mode: 'express', username: data.username };
  }

  const authStatus = await fetchAdminAuthStatus();
  if (authStatus.backend === 'vercel') {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: trimmedId, password }),
    });
    const data = await parseJsonResponse<{ ok: boolean; token: string; username: string }>(
      response,
      'Invalid username or password.',
    );
    memoryAdminToken = data.token;
    memoryAdminUsername = data.username;
    return { mode: 'vercel', username: data.username };
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, trimmedId, password);
    const allowed = await checkUserIsAdmin(cred.user);
    if (!allowed) {
      await auth.signOut();
      throw new Error('This account does not have verified administrator permissions.');
    }
    return {
      mode: 'firebase',
      username: cred.user.displayName || cred.user.email || trimmedId,
    };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err, 'Invalid email or password.'));
  }
}

export async function updateAdminCredentials(input: {
  currentPassword?: string;
  newUsername: string;
  newPassword: string;
}): Promise<{ mode: 'express' | 'firebase'; username: string; note: string }> {
  const newUsername = input.newUsername.trim();
  const newPassword = input.newPassword;
  const currentPassword = input.currentPassword || '';

  if (newUsername.length < 3 || newUsername.length > 80) {
    throw new Error('Username must be 3–80 characters.');
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new Error('New password must be 8–128 characters.');
  }

  if (await isExpressBackendAvailable()) {
    const authHeader = await getAdminAuthHeader();
    const response = await fetch('/api/auth/credentials', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify({
        currentPassword,
        newUsername,
        newPassword,
      }),
    });
    const data = await parseJsonResponse<{ ok: boolean; token?: string; username: string }>(
      response,
      'Failed to update admin username and password.',
    );
    if (data.token) {
      memoryAdminToken = data.token;
      memoryAdminUsername = data.username;
    }
    return {
      mode: 'express',
      username: data.username,
      note: `Admin login updated! You can now sign in with username "${data.username}" and your new password.`,
    };
  }

  const user = auth.currentUser;
  if (!user) {
    if (memoryAdminToken) {
      throw new Error(
        'On Vercel, admin login credentials are managed via ADMIN_USERNAME and ADMIN_PASSWORD in Vercel Project Settings → Environment Variables.',
      );
    }
    throw new Error('Please sign in first to update credentials.');
  }

  try {
    const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
    if (hasPasswordProvider) {
      if (!user.email) {
        throw new Error('Account email is missing.');
      }
      if (!currentPassword) {
        throw new Error('Please enter your current password.');
      }
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
    } else if (user.email) {
      const cred = EmailAuthProvider.credential(user.email, newPassword);
      await linkWithCredential(user, cred);
    }

    let note = 'Admin password updated.';
    if (newUsername.includes('@')) {
      if (user.email && newUsername.toLowerCase() !== user.email.toLowerCase()) {
        await verifyBeforeUpdateEmail(user, newUsername);
        note = `Password saved. A verification email was sent to ${newUsername} to finish updating your login email.`;
      }
    } else {
      await updateProfile(user, { displayName: newUsername });
      note = `Display name updated to "${newUsername}" and password saved for ${user.email || 'your account'}.`;
    }

    return {
      mode: 'firebase',
      username: newUsername,
      note,
    };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err, 'Failed to update admin credentials.'));
  }
}

