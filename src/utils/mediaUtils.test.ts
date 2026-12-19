import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PORTFOLIO_CONTENT } from '../data/resumeData.ts';
import {
  buildStorageObjectPath,
  dataUrlToBlob,
  dataUrlToUint8Array,
  extractFirebaseStoragePath,
  formatStorageError,
  getSafeDownloadFileName,
  isDataUrl,
  isMediaUrlReferencedElsewhere,
  isPdfAssetUrl,
  sanitizeStorageFileName,
} from './mediaUtils.ts';

test('isDataUrl and isPdfAssetUrl detect PDFs across data URLs, local paths, and Firebase Storage URLs', () => {
  assert.equal(isDataUrl('data:application/pdf;base64,JVBERi0x'), true);
  assert.equal(isDataUrl('https://example.com/file.pdf'), false);

  assert.equal(isPdfAssetUrl('data:application/pdf;base64,JVBERi0x'), true);
  assert.equal(isPdfAssetUrl('/uploads/resume.pdf'), true);
  assert.equal(
    isPdfAssetUrl(
      'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fresume%2F123-abc-cv.pdf?alt=media&token=xyz',
    ),
    true,
  );
  assert.equal(
    isPdfAssetUrl(
      'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fproject%2F123-abc-arch.png?alt=media&token=xyz',
    ),
    false,
  );
  assert.equal(isPdfAssetUrl('https://example.com/download?id=1', 'certificate.pdf'), true);
});

test('getSafeDownloadFileName, sanitizeStorageFileName, and buildStorageObjectPath handle edge cases', () => {
  assert.equal(getSafeDownloadFileName('https://example.com/a.pdf', 'My Resume: 2026?.pdf'), 'My Resume_ 2026_.pdf');
  assert.equal(
    getSafeDownloadFileName(
      'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fresume%2F123-Shagor_CV.pdf?alt=media&token=abc',
    ),
    '123-Shagor_CV.pdf',
  );
  assert.equal(getSafeDownloadFileName('data:application/pdf;base64,JVBERi0=', undefined, '.pdf'), 'document.pdf');

  assert.equal(sanitizeStorageFileName('../../evil name (1).pdf', '.pdf'), 'evil_name_1_.pdf');
  assert.equal(sanitizeStorageFileName('   ', '.png'), 'file.png');

  const path = buildStorageObjectPath('project', 'My Arch Diagram.png', '.png');
  assert.equal(path.startsWith('portfolio/project/'), true);
  assert.equal(path.endsWith('-My_Arch_Diagram.png'), true);
});

test('extractFirebaseStoragePath only allows matching bucket objects under portfolio/', () => {
  const validUrl =
    'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fproject%2F123-abc.png?alt=media&token=tok';
  assert.equal(
    extractFirebaseStoragePath(validUrl, 'shagor-portfolio.firebasestorage.app'),
    'portfolio/project/123-abc.png',
  );
  assert.equal(extractFirebaseStoragePath(validUrl, 'other-bucket.appspot.com'), null);

  const outsidePrefix =
    'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/private%2Fsecret.png?alt=media';
  assert.equal(extractFirebaseStoragePath(outsidePrefix, 'shagor-portfolio.firebasestorage.app'), null);
  assert.equal(extractFirebaseStoragePath('https://example.com/file.png', 'shagor-portfolio.firebasestorage.app'), null);
});

test('isMediaUrlReferencedElsewhere prevents deleting shared assets', () => {
  const sharedUrl =
    'https://firebasestorage.googleapis.com/v0/b/shagor-portfolio.firebasestorage.app/o/portfolio%2Fproject%2Fshared.png?alt=media';
  const content = {
    ...DEFAULT_PORTFOLIO_CONTENT,
    projects: [
      { ...DEFAULT_PORTFOLIO_CONTENT.projects[0], id: 'p1', image: sharedUrl },
      { ...DEFAULT_PORTFOLIO_CONTENT.projects[0], id: 'p2', image: sharedUrl },
    ],
  };

  assert.equal(isMediaUrlReferencedElsewhere(content, sharedUrl, { collection: 'projects', id: 'p1' }), true);

  const uniqueContent = {
    ...DEFAULT_PORTFOLIO_CONTENT,
    projects: [{ ...DEFAULT_PORTFOLIO_CONTENT.projects[0], id: 'p1', image: sharedUrl }],
  };
  assert.equal(isMediaUrlReferencedElsewhere(uniqueContent, sharedUrl, { collection: 'projects', id: 'p1' }), false);
});

test('dataUrlToBlob and dataUrlToUint8Array decode embedded base64 accurately', async () => {
  const base64 = btoa('Hello PDF!');
  const dataUrl = `data:application/pdf;base64,${base64}`;
  const blob = dataUrlToBlob(dataUrl);
  assert.equal(blob.type, 'application/pdf');
  assert.equal(await blob.text(), 'Hello PDF!');

  const bytes = dataUrlToUint8Array(dataUrl);
  assert.equal(new TextDecoder().decode(bytes), 'Hello PDF!');
});

test('formatStorageError returns clear actionable diagnostics', () => {
  const denied = formatStorageError({ code: 'storage/unauthorized' }, 'shagor-portfolio.firebasestorage.app');
  assert.equal(denied.includes('storage.rules'), true);
  assert.equal(denied.includes('shagor-portfolio.firebasestorage.app'), true);

  const bucketMissing = formatStorageError({ code: 'storage/bucket-not-found' }, 'shagor-portfolio.firebasestorage.app');
  assert.equal(bucketMissing.includes('Firebase Storage'), true);
});
