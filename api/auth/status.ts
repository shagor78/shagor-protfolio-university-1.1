import {
  getConfiguredVercelAdminCredentials,
  sendJson,
  type VercelAuthRequest,
  type VercelAuthResponse,
} from '../_vercelAuth.js';

export default function handler(req: VercelAuthRequest, res: VercelAuthResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const { configured } = getConfiguredVercelAdminCredentials();
  sendJson(res, 200, {
    backend: 'vercel',
    hasCustomCredentials: configured,
    envConfigured: configured,
  });
}
