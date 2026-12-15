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
