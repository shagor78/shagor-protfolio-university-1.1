import {
  sendJson,
  verifyVercelSessionToken,
  type VercelAuthRequest,
  type VercelAuthResponse,
} from '../_vercelAuth.js';

export default function handler(req: VercelAuthRequest, res: VercelAuthResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendJson(res, 401, { authenticated: false });
    return;
  }

  const token = authHeader.slice(7).trim();
  const session = token ? verifyVercelSessionToken(token) : null;
  if (!session) {
    sendJson(res, 401, { authenticated: false });
    return;
  }

  sendJson(res, 200, {
    authenticated: true,
    method: 'password',
    username: session.username,
  });
}
