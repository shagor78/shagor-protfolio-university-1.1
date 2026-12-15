import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_POSTS, DEFAULT_SITE_SETTINGS, PROJECTS, SKILL_CATEGORIES } from '../data/resumeData';
import {
  computeBlogAnalytics,
  filterPublicItems,
  isAuthorizedAdminEmail,
  isSafeDataUrl,
  isSafeNavTarget,
  isSafeUrl,
  isValidDocumentId,
  normalizeStringList,
  resolveUploadMimeType,
  sanitizeBlogPost,
  sanitizeNavItem,
  sanitizeProjectItem,
  sanitizeSiteSettings,
  sanitizeSkillCategory,
  slugifyId,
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

test('sanitizeProjectItem and sanitizeSkillCategory enforce array bounds and safe URLs', () => {
  const project = sanitizeProjectItem({
    ...PROJECTS[0],
    repoUrl: 'javascript:void(0)',
    stack: Array.from({ length: 40 }, (_, i) => `Tech-${i}`),
  });
  assert.equal(project.repoUrl, '');
  assert.equal(project.stack.length, 25);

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
});

test('sortByOrder and filterPublicItems keep published items ordered correctly', () => {
  const ordered = sortByOrder([
    { id: 'b', order: 2, visibility: 'public' as const },
    { id: 'a', order: 0, visibility: 'draft' as const },
    { id: 'c', order: 1, visibility: 'public' as const },
  ]);
  assert.deepEqual(ordered.map((x) => x.id), ['a', 'c', 'b']);

  const pub = filterPublicItems(ordered);
  assert.deepEqual(pub.map((x) => x.id), ['c', 'b']);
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
