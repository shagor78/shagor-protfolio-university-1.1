import type { PortfolioContent } from '../data/resumeData.ts';

export function isDataUrl(url: string): boolean {
  return url.trim().toLowerCase().startsWith('data:');
}

export function isPdfAssetUrl(url: string, fileName?: string): boolean {
  const cleanUrl = url.trim().toLowerCase();
  const baseUrl = cleanUrl.split('#')[0].split('?')[0];
  const cleanFile = (fileName || '').trim().toLowerCase();

  if (cleanUrl.startsWith('data:application/pdf')) return true;
  if (baseUrl.endsWith('.pdf')) return true;
  if (cleanFile.endsWith('.pdf')) return true;

  // Handle Firebase Storage URLs where the encoded path before `?` contains `.pdf`
  try {
    if (baseUrl.includes('/o/')) {
      const encodedSegment = baseUrl.split('/o/')[1] || '';
      const decodedSegment = decodeURIComponent(encodedSegment).toLowerCase();
      if (decodedSegment.endsWith('.pdf')) return true;
    }
  } catch {
    // Ignore malformed percent-encoding
  }

  return false;
}

export function getSafeDownloadFileName(
  url: string,
  preferredName?: string,
  defaultExt = '.pdf',
): string {
  const cleanPreferred = (preferredName || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .slice(0, 160);

  if (cleanPreferred) {
    return cleanPreferred;
  }

  const trimmedUrl = url.trim();
  if (!trimmedUrl || isDataUrl(trimmedUrl)) {
    return `document${defaultExt}`;
  }

  try {
    const basePart = trimmedUrl.split('#')[0].split('?')[0];
    let lastSegment = basePart.split('/').pop() || '';
    if (basePart.includes('/o/')) {
      const encoded = basePart.split('/o/')[1] || '';
      lastSegment = decodeURIComponent(encoded).split('/').pop() || lastSegment;
    }
    const sanitized = decodeURIComponent(lastSegment)
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .slice(0, 160);
    return sanitized || `document${defaultExt}`;
  } catch {
    return `document${defaultExt}`;
  }
}

export function sanitizeStorageFileName(rawName: string, fallbackExt = ''): string {
  const trimmed = rawName.trim();
  const baseName = trimmed.split(/[/\\]/).pop() || '';
  const cleaned = baseName.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^[._-]+/, '').slice(0, 100);
  if (!cleaned) {
    return `file${fallbackExt}`;
  }
  if (!cleaned.includes('.') && fallbackExt) {
    return `${cleaned}${fallbackExt}`;
  }
  return cleaned;
}

export function buildStorageObjectPath(
  kind: 'resume' | 'certificate' | 'blog' | 'project',
  fileName: string,
  fallbackExt: string,
): string {
  const safeName = sanitizeStorageFileName(fileName, fallbackExt);
  const rand = Math.random().toString(36).slice(2, 10);
  return `portfolio/${kind}/${Date.now()}-${rand}-${safeName}`;
}

export function extractFirebaseStoragePath(
  url: string,
  expectedBucket?: string,
): string | null {
  const trimmed = url.trim();
  if (!trimmed || !trimmed.startsWith('https://firebasestorage.googleapis.com/')) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    const match = /^\/v0\/b\/([^/]+)\/o\/(.+)$/.exec(parsed.pathname);
    if (!match) return null;
    const bucket = decodeURIComponent(match[1]);
    if (expectedBucket && bucket.toLowerCase() !== expectedBucket.trim().toLowerCase()) {
      return null;
    }
    const objectPath = decodeURIComponent(match[2]);
    if (!objectPath.startsWith('portfolio/')) {
      return null;
    }
    return objectPath;
  } catch {
    return null;
  }
}

export function isMediaUrlReferencedElsewhere(
  content: PortfolioContent,
  targetUrl: string,
  exclude?: {
    collection: 'settings' | 'projects' | 'trainingCourses' | 'blogPosts';
    id?: string;
    field?: 'resumePdfUrl' | 'heroPortraitUrl';
  },
): boolean {
  const target = targetUrl.trim();
  if (!target) return false;

  if (
    !(exclude?.collection === 'settings' && exclude.field === 'resumePdfUrl') &&
    content.settings.resumePdfUrl.trim() === target
  ) {
    return true;
  }

  if (
    !(exclude?.collection === 'settings' && exclude.field === 'heroPortraitUrl') &&
    content.settings.heroPortraitUrl.trim() === target
  ) {
    return true;
  }

  if (
    content.projects.some(
      (p) =>
        !(exclude?.collection === 'projects' && exclude.id === p.id) &&
        (p.image || '').trim() === target,
    )
  ) {
    return true;
  }

  if (
    content.trainingCourses.some(
      (c) =>
        !(exclude?.collection === 'trainingCourses' && exclude.id === c.id) &&
        (c.certificateImage || '').trim() === target,
    )
  ) {
    return true;
  }

  if (
    content.blogPosts.some(
      (b) =>
        !(exclude?.collection === 'blogPosts' && exclude.id === b.id) &&
        (b.mediaUrl || '').trim() === target,
    )
  ) {
    return true;
  }

  return false;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) {
    throw new Error('Invalid embedded file format.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;,]+)/i.exec(header);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const isBase64 = /;base64$/i.test(header);

  if (isBase64) {
    const binaryString = atob(body);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  }

  return new Blob([decodeURIComponent(body)], { type: mimeType });
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) {
    throw new Error('Invalid embedded file format.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const isBase64 = /;base64$/i.test(header);
  if (isBase64) {
    const binaryString = atob(body);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
  return new TextEncoder().encode(decodeURIComponent(body));
}

function triggerAnchorDownload(href: string, downloadName: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = downloadName;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function triggerAnchorOpen(href: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function downloadFileSafely(
  url: string,
  preferredFileName?: string,
  defaultExt = '.pdf',
): Promise<void> {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('No file URL is available to download.');
  }

  const fileName = getSafeDownloadFileName(trimmed, preferredFileName, defaultExt);

  if (isDataUrl(trimmed)) {
    const blob = dataUrlToBlob(trimmed);
    const objectUrl = URL.createObjectURL(blob);
    try {
      triggerAnchorDownload(objectUrl, fileName);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
    return;
  }

  // For same-origin relative URLs (e.g. /uploads/..., /assets/...), native download attribute works reliably.
  if (trimmed.startsWith('/')) {
    triggerAnchorDownload(trimmed, fileName);
    return;
  }

  // For cross-origin URLs (e.g. Firebase Storage), fetch as Blob so the browser honors the download filename.
  try {
    const res = await fetch(trimmed, { method: 'GET', mode: 'cors', cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      triggerAnchorDownload(objectUrl, fileName);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
  } catch {
    // Graceful fallback: open directly in a new tab without blocking user
    triggerAnchorOpen(trimmed);
  }
}

export function openFileInNewTabSafely(url: string): void {
  const trimmed = url.trim();
  if (!trimmed) return;

  if (isDataUrl(trimmed)) {
    const blob = dataUrlToBlob(trimmed);
    const objectUrl = URL.createObjectURL(blob);
    triggerAnchorOpen(objectUrl);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return;
  }

  triggerAnchorOpen(trimmed);
}

export function formatStorageError(err: unknown, bucketName?: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || 'Upload failed.');
  const bucketLabel = bucketName || 'your Firebase Storage bucket';

  if (code === 'storage/unauthorized') {
    return `Firebase Storage permission denied on "${bucketLabel}". Verify you are signed in with your verified Google Admin account and that storage.rules is deployed.`;
  }
  if (code === 'storage/unauthenticated') {
    return 'Please sign in with your verified Google Admin account before uploading files to cloud storage.';
  }
  if (code === 'storage/bucket-not-found') {
    return `Firebase Storage bucket "${bucketLabel}" was not found. Enable Firebase Storage in Firebase Console and deploy storage.rules.`;
  }
  if (code === 'storage/quota-exceeded') {
    return `Firebase Storage quota exceeded on "${bucketLabel}".`;
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return 'File upload was interrupted or timed out. Check your connection and try again.';
  }
  if (code === 'storage/unknown' && rawMessage.toLowerCase().includes('cors')) {
    return `Cross-origin request blocked by "${bucketLabel}". Apply cors.json to your Firebase Storage bucket.`;
  }
  return rawMessage || 'Failed to upload file to cloud storage.';
}
