import {
  HEALTH_PATH,
  bearer,
  isRelayAction,
  type RelayResponse,
} from '../../shared/src/index';
import { renderConsole } from './ui';
import { CORS, json, safeRelayUrl } from './http';
import { encryptSecret, randomId, sha256Base64Url } from './crypto';
import { createAccount, findAccountByApiKeyHash, getPrefs, savePrefs } from './store';
import type { AccountPrefs } from './types';
import { authorizeGet, authorizePost, metadata, register, revoke, token } from './oauth';
import { callRelay, handleMcp, resolveAccount } from './mcp';
import type { Env } from './types';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

async function createAccountEndpoint(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: { code: 'BAD_REQUEST', message: 'invalid JSON' } }, 400);
  }

  if (env.ADMIN_CODE && text(body.adminCode) !== env.ADMIN_CODE) {
    return json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'invalid admin code' } }, 403);
  }

  const name = text(body.name);
  const appId = text(body.appId);
  const appSecret = text(body.appSecret);
  if (!name || !appId || !appSecret) {
    return json(
      { ok: false, error: { code: 'BAD_REQUEST', message: 'name, appId and appSecret are required' } },
      400,
    );
  }

  const accountId = randomId(12);
  const apiKey = randomId(32);
  await createAccount(env.DB, {
    id: accountId,
    name,
    app_id: appId,
    app_secret_enc: await encryptSecret(appSecret, env.ENC_KEY),
    api_key_hash: await sha256Base64Url(apiKey),
  });

  return json({ ok: true, data: { accountId, apiKey, name } }, 201);
}

async function accountInfoEndpoint(request: Request, env: Env): Promise<Response> {
  const account = await resolveAccount(request, env);
  if (!account) {
    return json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'invalid api key' } }, 401);
  }
  return json({
    ok: true,
    data: {
      accountId: account.id,
      name: account.name,
      appId: account.app_id,
      createdAt: new Date(account.created_at).toISOString(),
    },
  });
}

async function prefsEndpoint(request: Request, env: Env): Promise<Response> {
  const account = await resolveAccount(request, env);
  if (!account) {
    return json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'invalid api key' } }, 401);
  }

  if (request.method === 'GET') {
    return json({ ok: true, data: await getPrefs(env.DB, account.id) });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: { code: 'BAD_REQUEST', message: 'invalid JSON' } }, 400);
  }
  const prefs: AccountPrefs = {
    author: text(body.author).slice(0, 16),
    contentSourceUrl: text(body.contentSourceUrl).slice(0, 1000),
    needOpenComment: body.needOpenComment ? 1 : 0,
    onlyFansCanComment: body.onlyFansCanComment ? 1 : 0,
    originalReminder: body.originalReminder ? 1 : 0,
  };
  await savePrefs(env.DB, account.id, prefs);
  return json({ ok: true, data: prefs });
}

async function callEndpoint(request: Request, env: Env): Promise<Response> {
  const account = await resolveAccount(request, env);
  if (!account) {
    return json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'invalid api key' } }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: { code: 'BAD_REQUEST', message: 'invalid JSON' } }, 400);
  }
  if (!isRelayAction(body.action)) {
    return json({ ok: false, error: { code: 'UNKNOWN_ACTION', message: 'unsupported action' } }, 400);
  }
  const payload =
    body.payload !== null && typeof body.payload === 'object' && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : {};

  const result: RelayResponse = await callRelay(
    env,
    account,
    body.action,
    payload,
    safeRelayUrl(request.headers.get('x-relay-url')),
  );
  return json(result, result.ok ? 200 : 400);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (!env.DB && (path.startsWith('/api/') || path.startsWith('/oauth/') || path === '/mcp')) {
      return json(
        {
          ok: false,
          error: {
            code: 'INTERNAL',
            message: 'D1 database is not configured. Create it and set database_id in wrangler.toml (see README).',
          },
        },
        500,
      );
    }

    if (method === 'GET' && path === HEALTH_PATH) {
      return json({ ok: true, data: { service: 'wxmp-publisher', version: '1.0.0' } });
    }

    if (method === 'GET' && (path === '/' || path === '/console' || path === '/write')) {
      return new Response(renderConsole(path === '/write' ? 'write' : 'home'), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (method === 'GET' && path === '/.well-known/oauth-authorization-server') {
      return metadata(request);
    }

    if (path === '/oauth/register' && method === 'POST') return register(request, env);
    if (path === '/oauth/authorize' && method === 'GET') return authorizeGet(request, env);
    if (path === '/oauth/authorize' && method === 'POST') return authorizePost(request, env);
    if (path === '/oauth/token' && method === 'POST') return token(request, env);
    if (path === '/oauth/revoke' && method === 'POST') return revoke(request, env);

    if (path === '/mcp' && method === 'POST') return handleMcp(request, env);

    if (path === '/api/account' && method === 'POST') return createAccountEndpoint(request, env);
    if (path === '/api/account' && method === 'GET') return accountInfoEndpoint(request, env);
    if (path === '/api/prefs' && (method === 'GET' || method === 'POST')) return prefsEndpoint(request, env);
    if (path === '/api/call' && method === 'POST') return callEndpoint(request, env);

    return json({ ok: false, error: { code: 'BAD_REQUEST', message: 'not found' } }, 404);
  },
} satisfies ExportedHandler<Env>;
