import { constantEqual, randomId, sha256Base64Url, signAccessToken } from './crypto';
import {
  consumeAuthCode,
  createAuthCode,
  createOAuthClient,
  createRefreshToken,
  findAccountById,
  findAccountByApiKeyHash,
  findOAuthClient,
  findRefreshToken,
  revokeRefreshToken,
} from './store';
import { html, json, oauthError, readForm, redirectTo } from './http';
import type { Env } from './types';

const CODE_TTL_MS = 10 * 60 * 1000;
const ACCESS_TOKEN_TTL = 3600;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch];
  });
}

interface ConsentData {
  clientId: string;
  clientName: string;
  redirectUri: string;
  challenge: string;
  state: string;
  scope: string;
  accountId: string;
  apiKey: string;
  error?: string;
}

function consentPage(data: ConsentData, action: string): string {
  const error = data.error
    ? '<p style="color:#e54545;background:#fff1f1;padding:10px 12px;border-radius:6px;font-size:13px">' +
      esc(data.error) +
      '</p>'
    : '';
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>授权连接</title>
<style>
  body{margin:0;background:#f5f7fa;color:#1f2329;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-size:14px}
  .wrap{max-width:420px;margin:48px auto;padding:0 20px}
  .card{background:#fff;border:1px solid #e5e8ec;border-radius:12px;padding:28px}
  h1{font-size:18px;margin:0 0 8px}
  .sub{color:#8a9099;font-size:13px;margin:0 0 22px}
  .app{background:#f7f9fb;padding:14px;border-radius:8px;margin-bottom:20px}
  .app b{font-weight:600}
  label{display:block;font-size:13px;color:#4e535b;margin:14px 0 6px}
  input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e5e8ec;border-radius:8px;font:inherit;outline:none}
  input:focus{border-color:#07c160;box-shadow:0 0 0 3px rgba(7,193,96,.12)}
  button{width:100%;margin-top:22px;background:#07c160;color:#fff;border:0;border-radius:8px;padding:11px;font:inherit;font-weight:500;cursor:pointer}
  button:hover{background:#06ad56}
  .tip{color:#8a9099;font-size:12px;margin-top:14px}
</style></head><body><div class="wrap"><div class="card">
<h1>授权 Agent 连接公众号</h1>
<p class="sub">请确认你正在把发布能力授权给下面的应用</p>
<div class="app">应用：<b>${esc(data.clientName || data.clientId)}</b><br/>权限：读取并发布公众号草稿</div>
${error}
<form method="post" action="${esc(action)}">
<input type="hidden" name="client_id" value="${esc(data.clientId)}" />
<input type="hidden" name="redirect_uri" value="${esc(data.redirectUri)}" />
<input type="hidden" name="code_challenge" value="${esc(data.challenge)}" />
<input type="hidden" name="state" value="${esc(data.state)}" />
<input type="hidden" name="scope" value="${esc(data.scope)}" />
<label>账户 ID</label><input name="account_id" value="${esc(data.accountId)}" placeholder="在控制台账户信息里查看" />
<label>API Key</label><input name="api_key" type="password" placeholder="你的账户 API Key" />
<button type="submit">同意授权</button>
</form>
<p class="tip">凭证仅用于验证你的身份，不会发送给第三方应用。</p>
</div></div></body></html>`;
}

function parseRedirectUris(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return value.split('\n').map((item) => item.trim()).filter(Boolean);
  }
}

export function metadata(request: Request): Response {
  const base = new URL(request.url).origin;
  return json({
    issuer: base,
    authorization_endpoint: base + '/oauth/authorize',
    token_endpoint: base + '/oauth/token',
    registration_endpoint: base + '/oauth/register',
    revocation_endpoint: base + '/oauth/revoke',
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mcp'],
  });
}

export async function register(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return oauthError('invalid_request', 'invalid JSON');
  }

  const rawUris = body.redirect_uris;
  const redirectUris = Array.isArray(rawUris)
    ? rawUris.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
  if (redirectUris.length === 0) {
    return oauthError('invalid_client_metadata', 'redirect_uris is required');
  }

  const clientId = randomId(18);
  const clientName = typeof body.client_name === 'string' ? body.client_name.slice(0, 120) : 'MCP Client';
  await createOAuthClient(env.DB, {
    client_id: clientId,
    client_name: clientName,
    redirect_uris: JSON.stringify(redirectUris),
  });

  return json(
    {
      client_id: clientId,
      client_secret: '',
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    },
    201,
    true,
  );
}

export async function authorizeGet(request: Request, env: Env): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const clientId = params.get('client_id') ?? '';
  const redirectUri = params.get('redirect_uri') ?? '';
  const challenge = params.get('code_challenge') ?? '';
  const method = params.get('code_challenge_method') ?? '';
  const state = params.get('state') ?? '';
  const scope = params.get('scope') || 'mcp';

  if (!clientId || !redirectUri) return html('缺少 client_id 或 redirect_uri', 400);
  const client = await findOAuthClient(env.DB, clientId);
  if (!client) return html('未知的 client_id', 400);
  if (!parseRedirectUris(client.redirect_uris).includes(redirectUri)) {
    return html('redirect_uri 与注册时不一致', 400);
  }
  if (params.get('response_type') !== 'code') return html('仅支持 response_type=code', 400);
  if (challenge.length < 43 || challenge.length > 128) return html('code_challenge 无效', 400);
  if (method !== 'S256') return html('仅支持 PKCE S256', 400);

  return html(
    consentPage(
      { clientId, clientName: client.client_name, redirectUri, challenge, state, scope, accountId: '', apiKey: '' },
      '/oauth/authorize',
    ),
  );
}

export async function authorizePost(request: Request, env: Env): Promise<Response> {
  const form = await readForm(request);
  const clientId = form.client_id ?? '';
  const redirectUri = form.redirect_uri ?? '';
  const challenge = form.code_challenge ?? '';
  const state = form.state ?? '';
  const scope = form.scope || 'mcp';

  const client = await findOAuthClient(env.DB, clientId);
  if (!client || !parseRedirectUris(client.redirect_uris).includes(redirectUri)) {
    return html('授权请求无效', 400);
  }

  const account = await findAccountById(env.DB, form.account_id ?? '');
  const apiKeyHash = await sha256Base64Url(form.api_key ?? '');
  if (!account || !constantEqual(account.api_key_hash, apiKeyHash)) {
    return html(
      consentPage(
        { clientId, clientName: client.client_name, redirectUri, challenge, state, scope, accountId: form.account_id ?? '', apiKey: '', error: '账户 ID 或 API Key 不正确' },
        '/oauth/authorize',
      ),
    );
  }

  const code = randomId(24);
  await createAuthCode(env.DB, {
    code_hash: await sha256Base64Url(code),
    client_id: clientId,
    redirect_uri: redirectUri,
    code_challenge: challenge,
    account_id: account.id,
    scope,
    expires_at: Date.now() + CODE_TTL_MS,
  });

  const target = new URL(redirectUri);
  target.searchParams.set('code', code);
  if (state) target.searchParams.set('state', state);
  return redirectTo(target.toString());
}

async function issueTokens(env: Env, accountId: string, clientId: string, scope: string): Promise<Response> {
  const accessToken = await signAccessToken(
    { sub: accountId, clientId, scope },
    env.TOKEN_SECRET,
    ACCESS_TOKEN_TTL,
  );
  const refreshToken = randomId(32);
  await createRefreshToken(env.DB, {
    token_hash: await sha256Base64Url(refreshToken),
    account_id: accountId,
    client_id: clientId,
    scope,
    expires_at: Date.now() + REFRESH_TOKEN_TTL_MS,
  });
  return json(
    {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL,
      refresh_token: refreshToken,
      scope,
    },
    200,
    true,
  );
}

export async function token(request: Request, env: Env): Promise<Response> {
  let params: Record<string, string>;
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const raw = (await request.json()) as Record<string, unknown>;
      params = {};
      for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'string') params[key] = value;
      }
    } catch {
      return oauthError('invalid_request', 'invalid JSON');
    }
  } else {
    params = await readForm(request);
  }

  const grantType = params.grant_type ?? '';
  if (grantType === 'authorization_code') {
    const code = params.code ?? '';
    const verifier = params.code_verifier ?? '';
    const clientId = params.client_id ?? '';
    const redirectUri = params.redirect_uri ?? '';

    const record = await consumeAuthCode(env.DB, await sha256Base64Url(code));
    if (!record) return oauthError('invalid_grant', 'code is invalid, expired or already used');
    if (record.client_id !== clientId || record.redirect_uri !== redirectUri) {
      return oauthError('invalid_grant', 'client_id or redirect_uri mismatch');
    }
    if (!constantEqual(await sha256Base64Url(verifier), record.code_challenge)) {
      return oauthError('invalid_grant', 'PKCE verification failed');
    }
    return issueTokens(env, record.account_id, clientId, record.scope);
  }

  if (grantType === 'refresh_token') {
    const refreshToken = params.refresh_token ?? '';
    const clientId = params.client_id ?? '';
    const record = await findRefreshToken(env.DB, await sha256Base64Url(refreshToken));
    if (!record || record.client_id !== clientId) {
      return oauthError('invalid_grant', 'refresh token is invalid or expired');
    }
    await revokeRefreshToken(env.DB, await sha256Base64Url(refreshToken));
    return issueTokens(env, record.account_id, clientId, record.scope);
  }

  return oauthError('unsupported_grant_type', 'unsupported grant_type');
}

export async function revoke(request: Request, env: Env): Promise<Response> {
  const form = await readForm(request);
  const tokenValue = form.token ?? '';
  if (tokenValue) await revokeRefreshToken(env.DB, await sha256Base64Url(tokenValue));
  return json({}, 200, true);
}
