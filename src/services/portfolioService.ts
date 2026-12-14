import { User } from 'firebase/auth';
import {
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
import { auth } from '../firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  isValidDocumentId,
  sanitizeSiteSettings,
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

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  return user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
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
  try {
    payload = (await response.json()) as T & { error?: string };
  } catch {
    payload = null;
  }
  if (!response.ok) {
    throw new Error(payload?.error || fallbackError);
  }
  if (!payload) {
    throw new Error(fallbackError);
  }
  return payload;
}

export async function fetchPortfolioContent(includeDrafts: boolean): Promise<{
  content: PortfolioContent;
  isSeeded: boolean;
  needsNavSeed: boolean;
}> {
  const headers: Record<string, string> = {};
  if (includeDrafts && auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    } catch {
      // Fall back to public fetch if token retrieval fails
    }
  }

  const response = await fetch('/api/portfolio', {
    method: 'GET',
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    return {
      content: DEFAULT_PORTFOLIO_CONTENT,
      isSeeded: true,
      needsNavSeed: false,
    };
  }

  return parseJsonResponse<{
    content: PortfolioContent;
    isSeeded: boolean;
    needsNavSeed: boolean;
  }>(response, 'Failed to load portfolio data.');
}

export async function seedDefaultPortfolioToFirestore(): Promise<void> {
  const authHeader = await getAdminAuthHeader();
  const response = await fetch('/api/portfolio/seed', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
    },
  });
  await parseJsonResponse<{ ok: boolean }>(response, 'Failed to restore default content.');
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const checked = sanitizeSiteSettings(settings);
  if (!checked.valid || !checked.payload) {
    throw new Error(checked.error || 'Invalid site settings.');
  }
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
}

async function saveCmsDocument<T extends { id: string }>(
  colName: CmsCollectionName,
  item: T,
  errorLabel: string,
): Promise<void> {
  if (!isValidDocumentId(item.id)) {
    throw new Error(`Invalid ${errorLabel} ID`);
  }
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
}

export async function saveNavItem(item: NavItem): Promise<void> {
  return saveCmsDocument('navItems', item, 'navigation item');
}

export async function saveNavItemsOrder(items: NavItem[]): Promise<void> {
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
  try {
    await fetch(`/api/blog/${encodeURIComponent(id)}/view`, {
      method: 'POST',
    });
  } catch {
    // Ignore transient analytics failures
  }
}

export async function toggleBlogPostLike(id: string, delta: 1 | -1): Promise<boolean> {
  if (!isValidDocumentId(id)) return false;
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

export async function deleteCmsDocument(colName: CmsCollectionName, id: string): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid document ID');
  const authHeader = await getAdminAuthHeader();
  const response = await fetch(
    `/api/cms/${encodeURIComponent(colName)}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: authHeader,
    },
  );
  await parseJsonResponse<{ ok: boolean }>(response, 'Failed to delete item.');
}

export async function uploadPortfolioFile(
  file: File,
  kind: UploadKind,
): Promise<{ url: string; fileName: string; mimeType: string; size: number }> {
  const check = validateUploadFile(file, kind);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid file selected.');
  }
  const authHeader = await getAdminAuthHeader();
  const resolvedContentType = check.resolvedMime || file.type || 'application/octet-stream';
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

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await parseJsonResponse<{ ok: boolean }>(response, 'Failed to send inquiry.');
}

export async function fetchContactMessages(): Promise<ContactMessageItem[]> {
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

export async function updateContactMessageStatus(
  id: string,
  status: 'unread' | 'read' | 'archived',
): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid message ID');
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
}

export async function deleteContactMessage(id: string): Promise<void> {
  if (!isValidDocumentId(id)) throw new Error('Invalid message ID');
  const authHeader = await getAdminAuthHeader();
  const response = await fetch(`/api/contact/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  await parseJsonResponse<{ ok: boolean }>(response, 'Failed to delete inquiry.');
}
