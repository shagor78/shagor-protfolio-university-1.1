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

async function verifyAdminRequest(req: Request): Promise<boolean> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return false;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return Boolean(
      decoded.email_verified &&
      decoded.email &&
      ADMIN_EMAILS.some((allowed) => allowed.toLowerCase() === decoded.email!.toLowerCase()),
    );
  } catch {
    return false;
  }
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
  const jsonParser = express.json({ limit: '2mb' });

  app.use(
    '/uploads',
    (req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const lowerPath = req.path.toLowerCase();
      if (lowerPath.endsWith('.pdf')) {
        res.setHeader('Content-Disposition', 'inline');
      } else if (lowerPath.endsWith('.svg')) {
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      }
      next();
    },
    express.static(UPLOADS_DIR, { maxAge: '7d' }),
  );

  // Portfolio Database API (Local Persistent Storage)
  app.get('/api/portfolio', async (req: Request, res: Response) => {
    try {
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
      const isAdmin = await verifyAdminRequest(req);
      const comments = localDb.listBlogComments(undefined, isAdmin);
      res.json({ comments });
    } catch (err) {
      handleRouteError(res, err, 'Failed to fetch blog comments.');
    }
  });

  app.get('/api/blog/:id/comments', async (req: Request, res: Response) => {
    try {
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
