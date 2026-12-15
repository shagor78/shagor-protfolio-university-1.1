import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLocalPortfolioDb, DbValidationError } from './localDb.ts';

function createTempDbContext() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-db-test-'));
  const dbPath = path.join(tmpDir, 'portfolio-db.json');
  const db = createLocalPortfolioDb(dbPath);
  return {
    db,
    dbPath,
    cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }),
  };
}

test('local DB initializes automatically with seeded default portfolio content', () => {
  const { db, dbPath, cleanup } = createTempDbContext();
  try {
    const publicData = db.getPortfolioContent(false);
    assert.equal(publicData.isSeeded, true);
    assert.equal(fs.existsSync(dbPath), true);
    assert.equal(publicData.content.settings.fullName, 'MD. Shagor Islam');
    assert.ok(publicData.content.navItems.length >= 6);
    assert.ok(publicData.content.blogPosts.length >= 3);
  } finally {
    cleanup();
  }
});

test('updateSettings persists resume PDF upload URL across DB reloads and blocks unsafe URLs', () => {
  const { db, dbPath, cleanup } = createTempDbContext();
  try {
    const before = db.getPortfolioContent(true).content.settings;
    const saved = db.updateSettings({
      ...before,
      resumePdfUrl: '/uploads/resume-test-123.pdf',
      resumeFileName: 'Shagor_Updated_CV.pdf',
      showEducationSection: false,
    });
    assert.equal(saved.resumePdfUrl, '/uploads/resume-test-123.pdf');
    assert.equal(saved.resumeFileName, 'Shagor_Updated_CV.pdf');
    assert.equal(saved.showEducationSection, false);

    // Verify persistence with fresh DB instance
    const reopened = createLocalPortfolioDb(dbPath).getPortfolioContent(false);
    assert.equal(reopened.content.settings.resumePdfUrl, '/uploads/resume-test-123.pdf');
    assert.equal(reopened.content.settings.resumeFileName, 'Shagor_Updated_CV.pdf');
    assert.equal(reopened.content.settings.showEducationSection, false);

    assert.throws(
      () =>
        db.updateSettings({
          ...before,
          resumePdfUrl: 'javascript:alert(1)',
        }),
      DbValidationError,
    );
  } finally {
    cleanup();
  }
});

test('CMS collection upsert, nav reordering, visibility filtering, and delete work cleanly', () => {
  const { db, cleanup } = createTempDbContext();
  try {
    db.upsertCollectionItem('navItems', 'certifications-link', {
      label: 'Certificates',
      target: '#about',
      variant: 'link',
      order: 7,
      visibility: 'draft',
    });

    const publicView = db.getPortfolioContent(false);
    const adminView = db.getPortfolioContent(true);
    assert.equal(
      publicView.content.navItems.some((item) => item.id === 'certifications-link'),
      false,
    );
    assert.equal(
      adminView.content.navItems.some((item) => item.id === 'certifications-link'),
      true,
    );

    const reordered = db.reorderNavItems([...adminView.content.navItems].reverse());
    assert.equal(reordered[0].id, 'certifications-link');
    assert.equal(reordered[0].order, 0);

    const removed = db.deleteCollectionItem('navItems', 'certifications-link');
    assert.equal(removed, true);
    assert.equal(
      db.getPortfolioContent(true).content.navItems.some((item) => item.id === 'certifications-link'),
      false,
    );
  } finally {
    cleanup();
  }
});

test('blog views, blog likes clamping, and contact inbox lifecycle persist in local DB', () => {
  const { db, cleanup } = createTempDbContext();
  try {
    const postId = 'terraform-remote-state';
    const v1 = db.incrementBlogView(postId);
    assert.equal(v1, 1);

    const like1 = db.toggleBlogLike(postId, 1);
    assert.deepEqual(like1, { ok: true, likes: 1 });

    const likeClamp = db.toggleBlogLike(postId, -1);
    assert.deepEqual(likeClamp, { ok: true, likes: 0 });
    const likeClampAgain = db.toggleBlogLike(postId, -1);
    assert.deepEqual(likeClampAgain, { ok: true, likes: 0 });

    const created = db.createContactMessage({
      name: 'Recruiter',
      email: 'hiring@example.com',
      subject: 'DevOps Role',
      message: 'Let us connect regarding a Cloud Engineer position.',
    });
    assert.equal(created.status, 'unread');
    assert.equal(db.listContactMessages().length, 1);

    db.updateContactMessageStatus(created.id, 'read');
    assert.equal(db.listContactMessages()[0].status, 'read');

    db.deleteContactMessage(created.id);
    assert.equal(db.listContactMessages().length, 0);

    const comment = db.addBlogComment(postId, {
      authorName: 'Arif Hossain',
      text: 'Great breakdown of Terraform remote state locking!',
    });
    assert.equal(comment.postId, postId);
    assert.equal(db.listBlogComments(postId).length, 1);

    assert.equal(db.deleteBlogComment(postId, comment.id), true);
    assert.equal(db.listBlogComments(postId).length, 0);
  } finally {
    cleanup();
  }
});

test('admin credentials use salted scrypt hashes and support username/password updates', () => {
  const { db, dbPath, cleanup } = createTempDbContext();
  try {
    assert.equal(db.hasAdminCredentials(), false);
    assert.equal(db.getAdminUsername(), null);

    db.setAdminCredentials('shagor_admin', 'Str0ngPass!2026');
    assert.equal(db.hasAdminCredentials(), true);
    assert.equal(db.getAdminUsername(), 'shagor_admin');

    // Ensure password is not stored in plaintext on disk
    const rawFile = fs.readFileSync(dbPath, 'utf8');
    assert.equal(rawFile.includes('Str0ngPass!2026'), false);

    assert.deepEqual(db.verifyAdminCredentials('SHAGOR_ADMIN', 'Str0ngPass!2026'), {
      valid: true,
      username: 'shagor_admin',
    });
    assert.deepEqual(db.verifyAdminCredentials('shagor_admin', 'WrongPass!999'), {
      valid: false,
      username: null,
    });

    // Update both username and password
    db.setAdminCredentials('md.shagor@example.com', 'UpdatedSecret#99');
    assert.equal(db.getAdminUsername(), 'md.shagor@example.com');
    assert.equal(db.verifyAdminCredentials('shagor_admin', 'Str0ngPass!2026').valid, false);
    assert.deepEqual(db.verifyAdminCredentials('md.shagor@example.com', 'UpdatedSecret#99'), {
      valid: true,
      username: 'md.shagor@example.com',
    });

    assert.throws(() => db.setAdminCredentials('ab', '12345678'), DbValidationError);
    assert.throws(() => db.setAdminCredentials('validuser', 'short'), DbValidationError);
  } finally {
    cleanup();
  }
});

test('non-destructive reset preserves user blog posts, certificates, and deleted ID tombstones across sync', () => {
  const { db, cleanup } = createTempDbContext();
  try {
    const customImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    db.upsertCollectionItem('blogPosts', 'post-1800000000000', {
      title: 'Persistent Production Incident Postmortem',
      category: 'DevOps',
      date: 'Dec 2026',
      readTime: '4 min read',
      excerpt: 'Detailed notes that must survive defaults restore and site updates.',
      mediaUrl: customImage,
      mediaType: 'image',
      views: 42,
      likes: 7,
      keyTakeaways: ['Zero data loss'],
      content: ['Everything persisted cleanly.'],
      order: -10,
      visibility: 'public',
    });

    db.upsertCollectionItem('trainingCourses', 'custom-cks-cert', {
      title: 'Certified Kubernetes Security Specialist',
      provider: 'CNCF',
      year: '2026',
      summary: 'Kubernetes security hardening.',
      certificateImage: customImage,
      order: 9,
      visibility: 'public',
    });

    // Delete one default starter post and ensure tombstone stops it returning during remote sync
    const defaultStarterId = 'terraform-remote-state';
    assert.equal(db.deleteCollectionItem('blogPosts', defaultStarterId), true);
    assert.equal(db.getPortfolioContent(true).deletedDocIds?.blogPosts?.includes(defaultStarterId), true);

    // Non-destructive reset restores missing defaults without deleting custom posts or custom certs
    const resetResult = db.resetToDefaultPortfolio();
    assert.equal(
      resetResult.content.blogPosts.some((p) => p.id === 'post-1800000000000' && p.mediaUrl === customImage),
      true,
    );
    assert.equal(
      resetResult.content.trainingCourses.some((c) => c.id === 'custom-cks-cert'),
      true,
    );

    // Deleting again and syncing remote payload in merge mode preserves tombstone & brings in new remote posts
    db.deleteCollectionItem('blogPosts', defaultStarterId);
    const remoteContent = db.getPortfolioContent(true).content;
    const synced = db.syncFromRemoteContent({
      mode: 'merge',
      content: {
        ...remoteContent,
        blogPosts: [
          ...remoteContent.blogPosts,
          {
            ...remoteContent.blogPosts[0],
            id: defaultStarterId,
            title: 'Deleted Starter That Should Stay Deleted',
          },
          {
            ...remoteContent.blogPosts[0],
            id: 'post-remote-only-999',
            title: 'Remote Post Created On Vercel',
            order: -20,
          },
        ],
      },
      blogComments: [
        {
          id: 'c-remote-1',
          postId: 'post-1800000000000',
          authorName: 'Reader',
          text: 'Synced comment',
          createdAt: '2026-12-14T10:00:00.000Z',
        },
      ],
    });

    assert.equal(synced.content.blogPosts.some((p) => p.id === defaultStarterId), false);
    assert.equal(synced.content.blogPosts.some((p) => p.id === 'post-remote-only-999'), true);
    assert.equal(synced.content.blogPosts.some((p) => p.id === 'post-1800000000000'), true);
    assert.equal(db.listBlogComments('post-1800000000000').length, 1);
  } finally {
    cleanup();
  }
});


