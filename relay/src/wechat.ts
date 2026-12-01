import type { Config } from './config.js';
import type { UploadedMedia } from '../../shared/src/index.js';

interface TokenEntry {
  token: string;
  expiresAt: number;
}

const tokenCache = new Map<string, TokenEntry>();
const inFlight = new Map<string, Promise<string>>();
const TOKEN_SKEW_MS = 5 * 60 * 1000;

export class WeChatError extends Error {
  constructor(
    public readonly errcode: number,
    message: string,
  ) {
    super(message);
    this.name = 'WeChatError';
  }
}

async function fetchJson(input: string | URL, init?: RequestInit): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (err) {
    throw new Error(`network error calling WeChat: ${(err as Error).message}`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`WeChat returned non-JSON (${res.status}): ${text.slice(0, 200)}`);
  }
}

function assertWechatOk(json: Record<string, unknown>): void {
  const code = Number(json.errcode ?? 0);
  if (code !== 0) {
    throw new WeChatError(code, String(json.errmsg ?? 'wechat error'));
  }
}

async function fetchToken(config: Config, appId: string, appSecret: string): Promise<string> {
  if (config.mock) {
    const token = `mock-token-${appId}`;
    tokenCache.set(appId, { token, expiresAt: Date.now() + 2 * 3600 * 1000 });
    return token;
  }

  const url = new URL('/cgi-bin/token', config.wechatBase);
  url.searchParams.set('grant_type', 'client_credential');
  url.searchParams.set('appid', appId);
  url.searchParams.set('secret', appSecret);

  const json = await fetchJson(url);
  assertWechatOk(json);
  const token = String(json.access_token ?? '');
  if (!token) throw new WeChatError(-1, 'WeChat returned an empty access_token');

  tokenCache.set(appId, {
    token,
    expiresAt: Date.now() + Number(json.expires_in ?? 7200) * 1000,
  });
  return token;
}

/**
 * access_token 按 appId 缓存；并发请求共用同一个 in-flight Promise，
 * 避免多租户同时刷新把 token 互相挤掉。
 */
export async function getAccessToken(
  config: Config,
  appId: string,
  appSecret: string,
  force = false,
): Promise<string> {
  if (!force) {
    const cached = tokenCache.get(appId);
    if (cached && cached.expiresAt > Date.now() + TOKEN_SKEW_MS) return cached.token;
    const pending = inFlight.get(appId);
    if (pending) return pending;
  }

  const task = fetchToken(config, appId, appSecret);
  inFlight.set(appId, task);
  try {
    return await task;
  } finally {
    if (inFlight.get(appId) === task) inFlight.delete(appId);
  }
}

export async function callApi<T extends Record<string, unknown> = Record<string, unknown>>(
  config: Config,
  appId: string,
  appSecret: string,
  path: string,
  body: Record<string, unknown> = {},
  method: 'GET' | 'POST' = 'POST',
): Promise<T> {
  if (config.mock) {
    void body;
    return { media_id: `mock-${path.split('/').pop()}-${Date.now()}` } as unknown as T;
  }

  const token = await getAccessToken(config, appId, appSecret);
  const url = new URL(path, config.wechatBase);
  url.searchParams.set('access_token', token);

  const json = await fetchJson(url, {
    method,
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
  assertWechatOk(json);
  return json as T;
}

/** 正文内图片必须走 uploadimg，返回可直接嵌进 HTML 的 mmbiz.qpic.cn 链接。 */
export async function uploadInlineImage(
  config: Config,
  appId: string,
  appSecret: string,
  filename: string,
  contentType: string,
  bytes: Uint8Array,
): Promise<UploadedMedia> {
  if (config.mock) {
    return { mediaId: '', url: `https://mock.local/${encodeURIComponent(filename)}` };
  }

  const token = await getAccessToken(config, appId, appSecret);
  const boundary = `----wxmp${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const safeName = filename.replace(/[\r\n"]/g, '_').slice(0, 120);
  const safeType = contentType.replace(/[\r\n]/g, '');
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="media"; filename="${safeName}"\r\n` +
      `Content-Type: ${safeType}\r\n\r\n`,
    'utf8',
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const body = Buffer.concat([head, Buffer.from(bytes), tail]);

  const url = new URL('/cgi-bin/media/uploadimg', config.wechatBase);
  url.searchParams.set('access_token', token);
  const json = await fetchJson(url, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body,
  });
  assertWechatOk(json);
  return { mediaId: '', url: String(json.url ?? '') };
}

export async function uploadMedia(
  config: Config,
  appId: string,
  appSecret: string,
  filename: string,
  contentType: string,
  bytes: Uint8Array,
  permanent = false,
): Promise<UploadedMedia> {
  if (config.mock) {
    return {
      mediaId: `mock-media-${appId}-${Date.now()}`,
      url: `https://mock.local/${encodeURIComponent(filename)}`,
    };
  }

  const token = await getAccessToken(config, appId, appSecret);
  const boundary = `----wxmp${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const safeName = filename.replace(/[\r\n"]/g, '_').slice(0, 120);
  const safeType = contentType.replace(/[\r\n]/g, '');

  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="media"; filename="${safeName}"\r\n` +
      `Content-Type: ${safeType}\r\n\r\n`,
    'utf8',
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const body = Buffer.concat([head, Buffer.from(bytes), tail]);

  // 草稿封面 thumb_media_id 只接受永久素材；临时素材（3 天有效）会报 40007。
  const url = new URL(
    permanent ? '/cgi-bin/material/add_material' : '/cgi-bin/media/upload',
    config.wechatBase,
  );
  url.searchParams.set('access_token', token);
  url.searchParams.set('type', 'image');

  const json = await fetchJson(url, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body,
  });
  assertWechatOk(json);
  return {
    mediaId: String(json.media_id ?? ''),
    url: json.url ? String(json.url) : undefined,
  };
}
