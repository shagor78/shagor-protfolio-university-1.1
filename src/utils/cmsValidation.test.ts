import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_POSTS, DEFAULT_SITE_SETTINGS, PROJECTS, SKILL_CATEGORIES } from '../data/resumeData';
import {
  combineDeletedDocIdsMap,
  computeBlogAnalytics,
  filterPublicItems,
  formatFirebaseAuthError,
  isAuthorizedAdminEmail,
  isSafeDataUrl,
  isSafeNavTarget,
  isSafeUrl,
  isValidAdminLoginIdentifier,
  isValidDocumentId,
  mergeCollectionItems,
  mergePortfolioContentNonDestructive,
  mergePortfolioContentWithVault,
  normalizeStringList,
  type PersistentVaultData,
  resolveUploadMimeType,
  restoreMissingDefaultsPreservingCustom,
  sanitizeBlogPost,
  sanitizeNavItem,
  sanitizeProjectItem,
  sanitizeSiteSettings,
  sanitizeSkillCategory,
  slugifyId,
  sortBlogPostsNewestFirst,
  sortByOrder,
  splitCommaOrLineList,
  splitLines,
  validateUploadFile,
} from './cmsValidation';

test('slugifyId and isValidDocumentId produce Firestore-safe document IDs', () => {
  const id = slugifyId('Multi-Cloud AWS & Azure (2026)!', 'proj');
  assert.equal(id, 'multi-cloud-aws-azure-2026');
  assert.equal(isValidDocumentId(id), true);
  assert.equal(isValidDocumentId('../etc/passwd'), false);
  assert.equal(isValidDocumentId(''), false);
});

test('isSafeUrl and isSafeNavTarget allow valid URLs/anchors and block dangerous schemes', () => {
  assert.equal(isSafeUrl('/certificates/ccna-atova.svg'), true);
  assert.equal(isSafeUrl('https://github.com/shagor78'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(isSafeNavTarget('#projects'), true);
  assert.equal(isSafeNavTarget('https://linkedin.com'), true);
  assert.equal(isSafeNavTarget('javascript:alert(1)'), false);
});

test('sanitizeNavItem normalizes variant and prevents unsafe targets', () => {
  const safe = sanitizeNavItem({
    id: 'custom',
    label: '  Case Studies  ',
    target: 'javascript:alert(1)',
    variant: 'link',
    order: 2,
    visibility: 'public',
  });
  assert.equal(safe.label, 'Case Studies');
  assert.equal(safe.target, '#home');
  assert.equal(safe.order, 2);
});

test('sanitizeSiteSettings validates required fields and preserves visibility booleans', () => {
  const valid = sanitizeSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    showEducationSection: false,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.payload?.fullName, 'MD. Shagor Islam');
  assert.equal(valid.payload?.showEducationSection, false);

  const unsafe = sanitizeSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    github: 'javascript:alert(1)',
  });
  assert.equal(unsafe.valid, false);
});

test('sanitizeProjectItem and sanitizeSkillCategory enforce array bounds and safe URLs including inline project images', () => {
  const project = sanitizeProjectItem({
    ...PROJECTS[0],
    image: 'javascript:alert(1)',
    repoUrl: 'javascript:void(0)',
    stack: Array.from({ length: 40 }, (_, i) => `Tech-${i}`),
  });
  assert.equal(project.image, '');
  assert.equal(project.repoUrl, '');
  assert.equal(project.stack.length, 25);

  const validLongBase64 = `data:image/png;base64,${'A'.repeat(1200)}`;
  const projectWithValidDataUrl = sanitizeProjectItem({
    ...PROJECTS[0],
    image: validLongBase64,
  });
  assert.equal(projectWithValidDataUrl.image, validLongBase64);

  const skillCat = sanitizeSkillCategory({
    ...SKILL_CATEGORIES[0],
    skills: splitCommaOrLineList('Docker, Kubernetes\nTerraform , '),
  });
  assert.deepEqual(skillCat.skills, ['Docker', 'Kubernetes', 'Terraform']);
});

test('sanitizeBlogPost and computeBlogAnalytics track media, views, and likes safely', () => {
  const sanitized = sanitizeBlogPost({
    ...BLOG_POSTS[0],
    mediaUrl: 'javascript:alert(1)',
    mediaType: 'video',
    views: -10,
    likes: 12.7,
  });
  assert.equal(sanitized.mediaUrl, '');
  assert.equal(sanitized.mediaType, 'none');
  assert.equal(sanitized.views, 0);
  assert.equal(sanitized.likes, 12);

  const analytics = computeBlogAnalytics([
    { ...BLOG_POSTS[0], views: 100, likes: 15, visibility: 'public', mediaUrl: '/uploads/demo-note.png', mediaType: 'image' },
    { ...BLOG_POSTS[1], views: 40, likes: 5, visibility: 'draft', mediaUrl: '', mediaType: 'none' },
  ]);
  assert.equal(analytics.totalPosts, 2);
  assert.equal(analytics.publishedPosts, 1);
  assert.equal(analytics.draftPosts, 1);
  assert.equal(analytics.totalViews, 140);
  assert.equal(analytics.totalLikes, 20);
  assert.equal(analytics.mediaPosts, 1);
});

test('validateUploadFile restricts MIME types and size limits per upload kind', () => {
  assert.equal(validateUploadFile({ name: 'cv.pdf', type: 'application/pdf', size: 1024 }, 'resume').valid, true);
  assert.equal(validateUploadFile({ name: 'Ethical_Hacker.pdf', type: '', size: 1024 }, 'certificate').valid, true);
  assert.equal(validateUploadFile({ name: 'Ethical_Hacker.pdf', type: 'application/octet-stream', size: 1024 }, 'certificate').resolvedMime, 'application/pdf');
  assert.equal(validateUploadFile({ name: 'cert.png', type: 'application/octet-stream', size: 1024 }, 'certificate').resolvedMime, 'image/png');
  assert.equal(resolveUploadMimeType('application/x-pdf', 'resume.pdf'), 'application/pdf');
  assert.equal(validateUploadFile({ name: 'hack.exe', type: 'application/x-msdownload', size: 1024 }, 'resume').valid, false);
  assert.equal(validateUploadFile({ name: 'demo.mp4', type: 'video/mp4', size: 5 * 1024 * 1024 }, 'blog').valid, true);
  assert.equal(validateUploadFile({ name: 'huge.mp4', type: 'video/mp4', size: 35 * 1024 * 1024 }, 'blog').valid, false);
  assert.equal(validateUploadFile({ name: 'arch.png', type: 'image/png', size: 1024 * 1024 }, 'project').valid, true);
  assert.equal(validateUploadFile({ name: 'clip.mp4', type: 'video/mp4', size: 1024 }, 'project').valid, false);
});

test('sortByOrder, sortBlogPostsNewestFirst, and filterPublicItems keep items ordered correctly', () => {
  const ordered = sortByOrder([
    { id: 'b', order: 2, visibility: 'public' as const },
    { id: 'a', order: 0, visibility: 'draft' as const },
    { id: 'c', order: 1, visibility: 'public' as const },
  ]);
  assert.deepEqual(ordered.map((x) => x.id), ['a', 'c', 'b']);

  const pub = filterPublicItems(ordered);
  assert.deepEqual(pub.map((x) => x.id), ['c', 'b']);

  const postsOrdered = sortBlogPostsNewestFirst([
    { ...BLOG_POSTS[0], id: 'post-1', order: 0 },
    { ...BLOG_POSTS[1], id: 'post-1797272530000', order: 0 },
    { ...BLOG_POSTS[2], id: 'post-1797272540000', order: -1 },
  ]);
  assert.deepEqual(
    postsOrdered.map((p) => p.id),
    ['post-1797272540000', 'post-1797272530000', 'post-1'],
  );
});

test('splitLines and normalizeStringList trim blanks cleanly', () => {
  assert.deepEqual(splitLines('  one \n\n two \r\n three '), ['one', 'two', 'three']);
  assert.deepEqual(normalizeStringList(['  ', 'AWS', 'Docker'], 2, 10), ['AWS', 'Docker']);
});

test('isAuthorizedAdminEmail and isSafeDataUrl validate admin emails and safe image/PDF data URLs', () => {
  assert.equal(isAuthorizedAdminEmail('infopersonal.wrok@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('SHAGOR.CST@GMAIL.COM'), true);
  assert.equal(isAuthorizedAdminEmail('random@example.com'), false);

  assert.equal(isSafeDataUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeDataUrl('data:application/pdf;base64,JVBERi0xLjQ='), true);
  assert.equal(isSafeDataUrl('data:text/html;base64,PHNjcmlwdD4='), false);
});

test('non-destructive merge and default restore preserve custom posts and respect deleted IDs', () => {
  const customPost = {
    ...BLOG_POSTS[0],
    id: 'post-custom-1799999999999',
    title: 'My Production Post',
    views: 15,
    likes: 3,
    order: -5,
  };
  const mergedPosts = mergeCollectionItems(
    [customPost, { ...BLOG_POSTS[0], views: 10, likes: 2 }],
    [{ ...BLOG_POSTS[0], views: 25, likes: 1 }, BLOG_POSTS[1]],
    [BLOG_POSTS[1].id],
    true,
  );
  assert.equal(mergedPosts.some((p) => p.id === customPost.id), true);
  assert.equal(mergedPosts.some((p) => p.id === BLOG_POSTS[1].id), false);
  const starterPost = mergedPosts.find((p) => p.id === BLOG_POSTS[0].id);
  assert.equal(starterPost?.views, 25);
  assert.equal(starterPost?.likes, 2);

  const restored = restoreMissingDefaultsPreservingCustom([customPost], BLOG_POSTS, true);
  assert.equal(restored.some((p) => p.id === customPost.id), true);
  assert.equal(restored.length, BLOG_POSTS.length + 1);

  const baseContent = {
    settings: DEFAULT_SITE_SETTINGS,
    navItems: [],
    heroStats: [],
    heroStackTiles: [],
    educationItems: [],
    trainingCourses: [],
    experiences: [],
    projects: [],
    skillCategories: [],
    blogPosts: [customPost],
  };
  const mergedContent = mergePortfolioContentNonDestructive(
    baseContent,
    { ...baseContent, projects: [PROJECTS[0]], blogPosts: [BLOG_POSTS[0]] },
    {},
  );
  assert.equal(mergedContent.blogPosts.length, 2);
  assert.equal(mergedContent.projects.length, 1);
});

test('mergePortfolioContentWithVault preserves custom posts/images and honors deleted IDs after server seed reset', () => {
  const customPost = {
    ...BLOG_POSTS[0],
    id: 'post-1799999999999',
    title: 'Saved Across Prompt Reset',
    mediaUrl: 'data:image/png;base64,iVBORw0KGgo=',
    mediaType: 'image' as const,
    order: 0,
  };
  const updatedStarter = {
    ...BLOG_POSTS[0],
    title: 'Edited Starter Post',
  };

  const resetServerContent = {
    settings: DEFAULT_SITE_SETTINGS,
    navItems: [],
    heroStats: [],
    heroStackTiles: [],
    educationItems: [],
    trainingCourses: [],
    experiences: [],
    projects: [PROJECTS[0]],
    skillCategories: [],
    blogPosts: BLOG_POSTS,
  };

  const vault: PersistentVaultData = {
    collections: {
      blogPosts: [customPost, updatedStarter],
    },
    deletedDocIds: {
      blogPosts: [BLOG_POSTS[2].id],
    },
  };

  const { merged, hasVaultOverrides } = mergePortfolioContentWithVault(resetServerContent, vault, {});
  assert.equal(hasVaultOverrides, true);
  assert.equal(merged.blogPosts.some((p) => p.id === customPost.id && p.mediaUrl === customPost.mediaUrl), true);
  assert.equal(merged.blogPosts.find((p) => p.id === BLOG_POSTS[0].id)?.title, 'Edited Starter Post');
  assert.equal(merged.blogPosts.some((p) => p.id === BLOG_POSTS[2].id), false);

  const combinedDeletes = combineDeletedDocIdsMap(
    { blogPosts: [BLOG_POSTS[1].id] },
    { blogPosts: [BLOG_POSTS[2].id, BLOG_POSTS[1].id] },
  );
  assert.deepEqual(combinedDeletes.blogPosts?.sort(), [BLOG_POSTS[1].id, BLOG_POSTS[2].id].sort());
});

test('isValidAdminLoginIdentifier and formatFirebaseAuthError handle static Firebase vs Express/Vercel login rules', () => {
  assert.equal(isValidAdminLoginIdentifier('shagor.admin', 'express'), true);
  assert.equal(isValidAdminLoginIdentifier('shagor.admin', 'vercel'), true);
  assert.equal(isValidAdminLoginIdentifier('ab', 'vercel'), false);
  assert.equal(isValidAdminLoginIdentifier('shagor.admin', 'firebase'), false);
  assert.equal(isValidAdminLoginIdentifier('shagor.cst@gmail.com', 'firebase'), true);

  const unauthDomain = formatFirebaseAuthError(
    'auth/unauthorized-domain',
    'Error',
    'shagor-portfolio.bond',
    'shagor-portfolio',
  );
  assert.equal(unauthDomain.includes('shagor-portfolio.bond'), true);
  assert.equal(unauthDomain.includes('shagor-portfolio'), true);
  assert.equal(unauthDomain.includes('Authorized domains'), true);

  const opNotAllowed = formatFirebaseAuthError('auth/operation-not-allowed', 'Error');
  assert.equal(opNotAllowed.includes('Sign in with Google Admin'), true);
});

test('sanitizeSiteSettings rejects empty resumePdfUrl and preserves long Firebase Storage URLs', () => {
  const emptyResume = sanitizeSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    resumePdfUrl: '   ',
  });
  assert.equal(emptyResume.valid, false);

  const longStorageUrl = `https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fresume%2F1799999999999-abc12345-${'resume_'.repeat(60)}2026.pdf?alt=media&token=${'a'.repeat(120)}`;
  assert.equal(longStorageUrl.length > 500, true);
  assert.equal(longStorageUrl.length < 2048, true);

  const savedSettings = sanitizeSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    resumePdfUrl: longStorageUrl,
  });
  assert.equal(savedSettings.valid, true);
  assert.equal(savedSettings.payload?.resumePdfUrl, longStorageUrl);

  const savedProject = sanitizeProjectItem({
    ...PROJECTS[0],
    image: longStorageUrl.replace('.pdf', '.png'),
  });
  assert.equal(savedProject.image, longStorageUrl.replace('.pdf', '.png'));

  const savedBlog = sanitizeBlogPost({
    ...BLOG_POSTS[0],
    mediaUrl: longStorageUrl.replace('.pdf', '.webp'),
    mediaType: 'image',
  });
  assert.equal(savedBlog.mediaUrl, longStorageUrl.replace('.pdf', '.webp'));
});

test('validateUploadFile rejects mismatched file extension vs MIME type', () => {
  const spoofedPdf = validateUploadFile(
    { name: 'invoice.pdf', type: 'image/png', size: 2048 },
    'certificate',
  );
  assert.equal(spoofedPdf.valid, false);

  const spoofedImage = validateUploadFile(
    { name: 'diagram.png', type: 'application/pdf', size: 2048 },
    'project',
  );
  assert.equal(spoofedImage.valid, false);

  const validWebp = validateUploadFile(
    { name: 'architecture.webp', type: 'image/webp', size: 2048 },
    'project',
  );
  assert.equal(validWebp.valid, true);
  assert.equal(validWebp.resolvedMime, 'image/webp');
});
