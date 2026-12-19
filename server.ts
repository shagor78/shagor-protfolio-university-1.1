import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  ALLOWED_CMS_COLLECTIONS,
  createLocalPortfolioDb,
  DbValidationError,
  type CmsCollectionName,
} from './server/localDb.ts';
import type { NavItem, SiteSettings } from './src/data/resumeData.ts';

const ADMIN_EMAILS = ['infopersonal.wrok@gmail.com', 'shagor.cst@gmail.com'];
const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface FirebaseAppletConfig {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  return parsed.projectId;
}

const projectId = loadFirebaseProjectId();
const adminApp = getApps().length ? getApp() : initializeApp({ projectId });
const adminAuth = getAuth(adminApp);
const localDb = createLocalPortfolioDb();
localDb.ensureReady();

const MIME_EXTENSION_MAP: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const ALLOWED_KINDS: Record<string, string[]> = {
  resume: ['application/pdf'],
  certificate: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml', 'application/pdf'],
  blog: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
  project: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'],
  general: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml', 'application/pdf'],
};

function sanitizeOriginalFilename(raw: string, fallbackExt: string): string {
  const decoded = (() => {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  })();
  const base = path.basename(decoded).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  if (!base) return `upload${fallbackExt}`;
  return base.includes('.') ? base : `${base}${fallbackExt}`;
}

interface AdminSessionPayload {
  role: 'admin';
  username: string;
  exp: number;
}

function issueAdminSessionToken(username: string): string {
  const payload: AdminSessionPayload = {
    role: 'admin',
    username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('hex');
  return `${encoded}.${signature}`;
}

function verifyAdminSessionToken(token: string): AdminSessionPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sigHex = token.slice(dotIdx + 1);
  if (!encoded || !sigHex || sigHex.length !== 64) return null;
  try {
    const expectedHex = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('hex');
    const actualBuf = Buffer.from(sigHex, 'hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<AdminSessionPayload>;
    if (
      decoded.role !== 'admin' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return decoded as AdminSessionPayload;
  } catch {
    return null;
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function verifyAdminAuth(req: Request): Promise<{
  authorized: boolean;
  method?: 'password' | 'firebase';
  username?: string;
}> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { authorized: false };
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return { authorized: false };
  }

  const sessionPayload = verifyAdminSessionToken(token);
  if (sessionPayload) {
    return {
      authorized: true,
      method: 'password',
      username: sessionPayload.username,
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const allowed = Boolean(
      decoded.email_verified &&
      decoded.email &&
      ADMIN_EMAILS.some((email) => email.toLowerCase() === decoded.email!.toLowerCase()),
    );
    return allowed
      ? { authorized: true, method: 'firebase', username: decoded.email || 'admin' }
      : { authorized: false };
  } catch {
    return { authorized: false };
  }
}

async function verifyAdminRequest(req: Request): Promise<boolean> {
  const result = await verifyAdminAuth(req);
  return result.authorized;
}

function handleRouteError(res: Response, err: unknown, fallbackMsg: string): void {
  if (err instanceof DbValidationError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error(fallbackMsg, err);
  res.status(500).json({ error: fallbackMsg });
}

async function startServer() {
  const app = express();
  const jsonParser = express.json({ limit: '15mb' });

  app.use(
    '/uploads',
    (req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Accept-Ranges', 'bytes');
      const lowerPath = req.path.toLowerCase();
      if (lowerPath.endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline');
      } else if (lowerPath.endsWith('.svg')) {
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      }
      next();
    },
    express.static(UPLOADS_DIR, { maxAge: '1h' }),
  );

  // Admin Username/Password Authentication & Credentials API
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
    const hasDbCreds = localDb.hasAdminCredentials();
    res.json({
      backend: 'express',
      hasCustomCredentials: hasDbCreds || envPassword.length > 0,
      envConfigured: envPassword.length > 0,
    });
  });

  app.get('/api/auth/session', async (req: Request, res: Response) => {
    const authResult = await verifyAdminAuth(req);
    if (!authResult.authorized) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      method: authResult.method,
      username: authResult.username || localDb.getAdminUsername() || 'admin',
    });
  });

  app.post('/api/auth/setup', jsonParser, (req: Request, res: Response) => {
    try {
      const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
      if (envPassword || localDb.hasAdminCredentials()) {
        res.status(403).json({
          error: 'Admin credentials are already configured. Sign in or update them inside the Admin Panel.',
        });
        return;
      }
      const body = (req.body || {}) as { username?: string; password?: string };
      const saved = localDb.setAdminCredentials(body.username || '', body.password || '');
      const token = issueAdminSessionToken(saved.username);
      res.status(201).json({
        ok: true,
        token,
        username: saved.username,
      });
    } catch (err) {
      handleRouteError(res, err, 'Failed to set up admin login credentials.');
    }
  });

  app.post('/api/auth/login', jsonParser, (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { username?: string; password?: string };
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) {
        res.status(400).json({ error: 'Username and password are required.' });
        return;
      }

      const dbVerify = localDb.verifyAdminCredentials(username, password);
      if (dbVerify.valid && dbVerify.username) {
        const token = issueAdminSessionToken(dbVerify.username);
        res.json({ ok: true, token, username: dbVerify.username });
        return;
      }

      const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
      const envUsername = (process.env.ADMIN_USERNAME || 'shagor.cst@gmail.com').trim();
      if (
        envPassword &&
        username.toLowerCase() === envUsername.toLowerCase() &&
        constantTimeStringEqual(password, envPassword)
      ) {
        const token = issueAdminSessionToken(envUsername);
        res.json({ ok: true, token, username: envUsername });
        return;
      }

      if (!localDb.hasAdminCredentials() && !envPassword) {
        res.status(401).json({
          error: 'No custom username/password has been set yet. Use First-Time Setup below or Sign in with Google.',
        });
        return;
      }

      res.status(401).json({ error: 'Invalid username or password.' });
    } catch (err) {
      handleRouteError(res, err, 'Failed to authenticate admin.');
    }
  });

  app.put('/api/auth/credentials', jsonParser, async (req: Request, res: Response) => {
    try {
      const authResult = await verifyAdminAuth(req);
      if (!authResult.authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }

      const body = (req.body || {}) as {
        currentPassword?: string;
        newUsername?: string;
        newPassword?: string;
      };
      const newUsername = String(body.newUsername || '').trim();
      const newPassword = String(body.newPassword || '');
      const currentPassword = String(body.currentPassword || '');

      const hasDbCreds = localDb.hasAdminCredentials();
      const envPassword = (process.env.ADMIN_PASSWORD || '').trim();

      if (authResult.method === 'password' && (hasDbCreds || envPassword)) {
        if (!currentPassword) {
          res.status(400).json({ error: 'Please enter your current password to confirm this change.' });
          return;
        }
        const currentUsername = authResult.username || localDb.getAdminUsername() || '';
        const matchesDb = hasDbCreds && localDb.verifyAdminCredentials(currentUsername, currentPassword).valid;
        const matchesEnv = Boolean(envPassword && constantTimeStringEqual(currentPassword, envPassword));
        if (!matchesDb && !matchesEnv) {
          res.status(403).json({ error: 'Current password is incorrect.' });
          return;
        }
      }

      const saved = localDb.setAdminCredentials(newUsername, newPassword);
      const token = issueAdminSessionToken(saved.username);
      res.json({
        ok: true,
        token,
        username: saved.username,
        updatedAt: saved.updatedAt,
      });
    } catch (err) {
      handleRouteError(res, err, 'Failed to update admin username and password.');
    }
  });

  // Portfolio Database API (Local Persistent Storage)
  app.get('/api/portfolio', async (req: Request, res: Response) => {
    try {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      const isAdmin = await verifyAdminRequest(req);
      const data = localDb.getPortfolioContent(isAdmin);
      res.json(data);
    } catch (err) {
      handleRouteError(res, err, 'Failed to load portfolio data.');
    }
  });

  app.post('/api/portfolio/seed', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      localDb.resetToDefaultPortfolio();
      res.json({ ok: true, ...localDb.getPortfolioContent(true) });
    } catch (err) {
      handleRouteError(res, err, 'Failed to restore default portfolio content.');
    }
  });

  app.get('/api/portfolio/backup', async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      const snapshot = localDb.getPortfolioContent(true);
      const comments = localDb.listBlogComments(undefined, true);
      res.json({
        version: 1,
        exportedAt: new Date().toISOString(),
        content: snapshot.content,
        blogComments: comments,
      });
    } catch (err) {
      handleRouteError(res, err, 'Failed to export portfolio backup.');
    }
  });

  app.post('/api/portfolio/sync', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      const body = (req.body || {}) as {
        content?: Record<string, unknown>;
        blogComments?: Array<Record<string, unknown>>;
        mode?: 'merge' | 'replace';
      };
      localDb.syncFromRemoteContent({
        content: body.content as never,
        blogComments: body.blogComments as never,
        mode: body.mode === 'replace' ? 'replace' : 'merge',
      });
      res.json({ ok: true, ...localDb.getPortfolioContent(true) });
    } catch (err) {
      handleRouteError(res, err, 'Failed to sync portfolio backup.');
    }
  });

  app.put('/api/settings', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required to update settings.' });
        return;
      }
      const saved = localDb.updateSettings((req.body || {}) as SiteSettings);
      res.json({ ok: true, settings: saved });
    } catch (err) {
      handleRouteError(res, err, 'Failed to save site settings.');
    }
  });

  app.put('/api/cms/navItems/order', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required to reorder navigation.' });
        return;
      }
      const items = (req.body as { items?: NavItem[] })?.items;
      const saved = localDb.reorderNavItems(items || []);
      res.json({ ok: true, items: saved });
    } catch (err) {
      handleRouteError(res, err, 'Failed to update navigation order.');
    }
  });

  app.put('/api/cms/:collection/:id', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required to save content.' });
        return;
      }
      const colName = String(req.params.collection || '');
      if (!ALLOWED_CMS_COLLECTIONS.has(colName)) {
        res.status(400).json({ error: `Unsupported collection: ${colName}` });
        return;
      }
      const docId = String(req.params.id || '');
      const saved = localDb.upsertCollectionItem(
        colName as CmsCollectionName,
        docId,
        (req.body || {}) as Record<string, unknown>,
      );
      res.json({ ok: true, item: saved });
    } catch (err) {
      handleRouteError(res, err, 'Failed to save portfolio item.');
    }
  });

  app.delete('/api/cms/:collection/:id', async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required to delete content.' });
        return;
      }
      const colName = String(req.params.collection || '');
      if (!ALLOWED_CMS_COLLECTIONS.has(colName)) {
        res.status(400).json({ error: `Unsupported collection: ${colName}` });
        return;
      }
      const docId = String(req.params.id || '');
      const deleted = localDb.deleteCollectionItem(colName as CmsCollectionName, docId);
      res.json({ ok: true, deleted });
    } catch (err) {
      handleRouteError(res, err, 'Failed to delete portfolio item.');
    }
  });

  app.post('/api/blog/:id/view', (req: Request, res: Response) => {
    try {
      const views = localDb.incrementBlogView(String(req.params.id || ''));
      res.json({ ok: views !== null, views: views ?? 0 });
    } catch (err) {
      handleRouteError(res, err, 'Failed to record view.');
    }
  });

  app.post('/api/blog/:id/like', jsonParser, (req: Request, res: Response) => {
    try {
      const delta = Number((req.body as { delta?: number })?.delta);
      const result = localDb.toggleBlogLike(String(req.params.id || ''), delta);
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'Failed to update like.');
    }
  });

  app.get('/api/blog/comments', async (req: Request, res: Response) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const isAdmin = await verifyAdminRequest(req);
      const comments = localDb.listBlogComments(undefined, isAdmin);
      res.json({ comments });
    } catch (err) {
      handleRouteError(res, err, 'Failed to fetch blog comments.');
    }
  });

  app.get('/api/blog/:id/comments', async (req: Request, res: Response) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const isAdmin = await verifyAdminRequest(req);
      const comments = localDb.listBlogComments(String(req.params.id || ''), isAdmin);
      res.json({ comments });
    } catch (err) {
      handleRouteError(res, err, 'Failed to fetch comments for post.');
    }
  });

  app.post('/api/blog/:id/comments', jsonParser, (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { authorName?: string; text?: string };
      const comment = localDb.addBlogComment(String(req.params.id || ''), {
        authorName: body.authorName || '',
        text: body.text || '',
      });
      res.status(201).json({ ok: true, comment });
    } catch (err) {
      handleRouteError(res, err, 'Failed to post comment.');
    }
  });

  app.delete('/api/blog/:id/comments/:commentId', async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      const deleted = localDb.deleteBlogComment(
        String(req.params.id || ''),
        String(req.params.commentId || ''),
      );
      res.json({ ok: true, deleted });
    } catch (err) {
      handleRouteError(res, err, 'Failed to delete comment.');
    }
  });

  app.post('/api/contact', jsonParser, (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        name?: string;
        email?: string;
        subject?: string;
        message?: string;
      };
      const created = localDb.createContactMessage({
        name: body.name || '',
        email: body.email || '',
        subject: body.subject || '',
        message: body.message || '',
      });
      res.status(201).json({ ok: true, id: created.id });
    } catch (err) {
      handleRouteError(res, err, 'Failed to submit contact inquiry.');
    }
  });

  app.get('/api/contact', async (req: Request, res: Response) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required to view inquiries.' });
        return;
      }
      const messages = localDb.listContactMessages();
      res.json({ messages });
    } catch (err) {
      handleRouteError(res, err, 'Failed to fetch inquiries.');
    }
  });

  app.patch('/api/contact/:id', jsonParser, async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      const status = (req.body as { status?: 'unread' | 'read' | 'archived' })?.status;
      const updated = localDb.updateContactMessageStatus(
        String(req.params.id || ''),
        status as 'unread' | 'read' | 'archived',
      );
      if (!updated) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      res.json({ ok: true, message: updated });
    } catch (err) {
      handleRouteError(res, err, 'Failed to update inquiry status.');
    }
  });

  app.delete('/api/contact/:id', async (req: Request, res: Response) => {
    try {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(401).json({ error: 'Administrator sign-in is required.' });
        return;
      }
      const deleted = localDb.deleteContactMessage(String(req.params.id || ''));
      res.json({ ok: true, deleted });
    } catch (err) {
      handleRouteError(res, err, 'Failed to delete inquiry.');
    }
  });

  // Binary file uploads (Resume PDF, Certificates, Blog Photos & Videos)
  app.post(
    '/api/upload',
    express.raw({ type: () => true, limit: '30mb' }),
    async (req: Request, res: Response) => {
      try {
        const authorized = await verifyAdminRequest(req);
        if (!authorized) {
          res.status(401).json({ error: 'Administrator sign-in is required to upload files.' });
          return;
        }

        const kindRaw = typeof req.query.kind === 'string' ? req.query.kind : 'general';
        const kind = Object.prototype.hasOwnProperty.call(ALLOWED_KINDS, kindRaw)
          ? kindRaw
          : 'general';

        const rawNameHeader = typeof req.headers['x-file-name'] === 'string' ? req.headers['x-file-name'] : '';
        const decodedOriginalName = (() => {
          try {
            return decodeURIComponent(rawNameHeader);
          } catch {
            return rawNameHeader;
          }
        })();

        const rawContentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const mimeAliases: Record<string, string> = {
          'application/x-pdf': 'application/pdf',
          'application/acrobat': 'application/pdf',
          'image/pjpeg': 'image/jpeg',
          'image/x-png': 'image/png',
        };
        const extMimeMap: Record<string, string> = {
          '.pdf': 'application/pdf',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.webp': 'image/webp',
          '.svg': 'image/svg+xml',
          '.gif': 'image/gif',
          '.mp4': 'video/mp4',
          '.webm': 'video/webm',
          '.mov': 'video/quicktime',
        };
        let contentTypeHeader = mimeAliases[rawContentType] || rawContentType;
        if (
          !contentTypeHeader ||
          contentTypeHeader === 'application/octet-stream' ||
          contentTypeHeader === 'binary/octet-stream'
        ) {
          const extFromName = path.extname(decodedOriginalName).toLowerCase();
          if (extMimeMap[extFromName]) {
            contentTypeHeader = extMimeMap[extFromName];
          }
        }

        const allowedMimes = ALLOWED_KINDS[kind];
        if (!allowedMimes.includes(contentTypeHeader)) {
          res.status(400).json({
            error: `Unsupported file type (${contentTypeHeader || 'unknown'}) for ${kind}.`,
          });
          return;
        }

        const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (bodyBuffer.length === 0) {
          res.status(400).json({ error: 'Uploaded file is empty.' });
          return;
        }

        const maxBytes = kind === 'blog' ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
        if (bodyBuffer.length > maxBytes) {
          res.status(413).json({ error: 'File exceeds the maximum allowed size.' });
          return;
        }

        const ext = MIME_EXTENSION_MAP[contentTypeHeader] || '.bin';
        const storedName = `${kind}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
        const destPath = path.join(UPLOADS_DIR, storedName);
        fs.writeFileSync(destPath, bodyBuffer);

        const cleanFileName = sanitizeOriginalFilename(rawNameHeader || storedName, ext);

        res.status(201).json({
          url: `/uploads/${storedName}`,
          fileName: cleanFileName,
          mimeType: contentTypeHeader,
          size: bodyBuffer.length,
        });
      } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: 'Failed to store uploaded file.' });
      }
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
