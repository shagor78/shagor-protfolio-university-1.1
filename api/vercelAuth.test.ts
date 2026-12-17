import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  constantTimeStringEqual,
  getConfiguredVercelAdminCredentials,
  issueVercelSessionToken,
  verifyVercelSessionToken,
} from './_vercelAuth.js';
import statusHandler from './auth/status.js';
import loginHandler from './auth/login.js';
import sessionHandler from './auth/session.js';

function createMockReq(options: {
  method: string;
  body?: unknown;
  headers?: Record<string, string>;
}): IncomingMessage & { body?: unknown } {
  const stream = Readable.from([]) as unknown as IncomingMessage & { body?: unknown };
  stream.method = options.method;
  stream.headers = options.headers || {};
  if (options.body !== undefined) {
    stream.body = options.body;
  }
  return stream;
}

function createMockRes() {
  let body = '';
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
    },
    end(chunk?: string | Buffer) {
      if (chunk) {
        body += chunk.toString();
      }
    },
  } as unknown as ServerResponse<IncomingMessage>;

  return {
    res,
    getStatus: () => res.statusCode,
    getHeaders: () => headers,
    getJson: () => (body ? (JSON.parse(body) as Record<string, unknown>) : {}),
  };
}

test('Vercel auth helpers validate credentials in constant time and sign/verify tokens', () => {
  const prevUser = process.env.ADMIN_USERNAME;
  const prevPass = process.env.ADMIN_PASSWORD;

  try {
    process.env.ADMIN_USERNAME = 'shagor.admin';
    process.env.ADMIN_PASSWORD = 'StrongPass!2026';

    const creds = getConfiguredVercelAdminCredentials();
    assert.equal(creds.configured, true);
    assert.equal(creds.username, 'shagor.admin');

    assert.equal(constantTimeStringEqual('abc', 'abc'), true);
    assert.equal(constantTimeStringEqual('abc', 'abd'), false);

    const token = issueVercelSessionToken('shagor.admin');
    const verified = verifyVercelSessionToken(token);
    assert.deepEqual(verified, { username: 'shagor.admin' });
    assert.equal(verifyVercelSessionToken(`${token}tampered`), null);
  } finally {
    if (prevUser === undefined) delete process.env.ADMIN_USERNAME;
    else process.env.ADMIN_USERNAME = prevUser;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
  }
});

test('Vercel /api/auth/status, /api/auth/login, and /api/auth/session handlers enforce ADMIN_USERNAME and ADMIN_PASSWORD', async () => {
  const prevUser = process.env.ADMIN_USERNAME;
  const prevPass = process.env.ADMIN_PASSWORD;

  try {
    delete process.env.ADMIN_USERNAME;
    delete process.env.ADMIN_PASSWORD;

    const unconfiguredStatus = createMockRes();
    statusHandler(createMockReq({ method: 'GET' }), unconfiguredStatus.res);
    assert.equal(unconfiguredStatus.getStatus(), 200);
    assert.deepEqual(unconfiguredStatus.getJson(), {
      backend: 'vercel',
      hasCustomCredentials: false,
      envConfigured: false,
    });

    const unconfiguredLogin = createMockRes();
    await loginHandler(
      createMockReq({ method: 'POST', body: { username: 'shagor', password: 'pw' } }),
      unconfiguredLogin.res,
    );
    assert.equal(unconfiguredLogin.getStatus(), 503);

    process.env.ADMIN_USERNAME = 'shagor.admin';
    process.env.ADMIN_PASSWORD = 'StrongPass!2026';

    const okStatus = createMockRes();
    statusHandler(createMockReq({ method: 'GET' }), okStatus.res);
    assert.deepEqual(okStatus.getJson(), {
      backend: 'vercel',
      hasCustomCredentials: true,
      envConfigured: true,
    });

    const badLogin = createMockRes();
    await loginHandler(
      createMockReq({
        method: 'POST',
        body: { username: 'shagor.admin', password: 'wrong-password' },
      }),
      badLogin.res,
    );
    assert.equal(badLogin.getStatus(), 401);

    const goodLogin = createMockRes();
    await loginHandler(
      createMockReq({
        method: 'POST',
        body: { username: 'SHAGOR.ADMIN', password: 'StrongPass!2026' },
      }),
      goodLogin.res,
    );
    assert.equal(goodLogin.getStatus(), 200);
    const loginPayload = goodLogin.getJson();
    assert.equal(loginPayload.ok, true);
    assert.equal(loginPayload.username, 'shagor.admin');
    assert.equal(typeof loginPayload.token, 'string');

    const sessionOk = createMockRes();
    sessionHandler(
      createMockReq({
        method: 'GET',
        headers: { authorization: `Bearer ${loginPayload.token as string}` },
      }),
      sessionOk.res,
    );
    assert.equal(sessionOk.getStatus(), 200);
    assert.deepEqual(sessionOk.getJson(), {
      authenticated: true,
      method: 'password',
      username: 'shagor.admin',
    });

    const sessionMissing = createMockRes();
    sessionHandler(createMockReq({ method: 'GET' }), sessionMissing.res);
    assert.equal(sessionMissing.getStatus(), 401);
  } finally {
    if (prevUser === undefined) delete process.env.ADMIN_USERNAME;
    else process.env.ADMIN_USERNAME = prevUser;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
  }
});
