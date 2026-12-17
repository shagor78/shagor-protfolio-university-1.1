import {
  constantTimeStringEqual,
  getConfiguredVercelAdminCredentials,
  issueVercelSessionToken,
  readJsonBody,
  sendJson,
  type VercelAuthRequest,
  type VercelAuthResponse,
} from '../_vercelAuth.js';

export default async function handler(req: VercelAuthRequest, res: VercelAuthResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const { username: expectedUsername, password: expectedPassword, configured } =
    getConfiguredVercelAdminCredentials();

  if (!configured) {
    sendJson(res, 503, {
      error: 'ADMIN_USERNAME and ADMIN_PASSWORD are not configured in Vercel Environment Variables.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const submittedUser = String(body.username ?? body.email ?? '').trim();
  const submittedPassword = String(body.password ?? '');

  if (!submittedUser || !submittedPassword) {
    sendJson(res, 400, { error: 'Username and password are required.' });
    return;
  }

  const userMatches = constantTimeStringEqual(
    submittedUser.toLowerCase(),
    expectedUsername.toLowerCase(),
  );
  const passwordMatches = constantTimeStringEqual(submittedPassword, expectedPassword);

  if (!userMatches || !passwordMatches) {
    sendJson(res, 401, { error: 'Invalid username or password.' });
    return;
  }

  const token = issueVercelSessionToken(expectedUsername);
  sendJson(res, 200, {
    ok: true,
    token,
    username: expectedUsername,
  });
}
