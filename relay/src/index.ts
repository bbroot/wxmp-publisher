import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { loadConfig } from './config.js';
import { authorize } from './auth.js';
import { ActionError, dispatch } from './actions.js';
import { WeChatError } from './wechat.js';
import {
  HEALTH_PATH,
  RELAY_AUTH_HEADER,
  RELAY_PATH,
  isRelayAction,
  type RelayErrorCode,
  type RelayRequest,
  type RelayResponse,
} from '../../shared/src/index.js';

const config = loadConfig();

class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: RelayErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

function send(res: ServerResponse, status: number, body: RelayResponse): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        settled = true;
        reject(new HttpError(413, 'BAD_REQUEST', 'request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function parseRequest(raw: string): RelayRequest {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'BAD_REQUEST', 'invalid JSON');
  }

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'BAD_REQUEST', 'body must be an object');
  }
  const body = value as Record<string, unknown>;

  if (!isRelayAction(body.action)) {
    throw new HttpError(400, 'UNKNOWN_ACTION', 'unsupported action');
  }

  const account = body.account;
  if (account === null || typeof account !== 'object' || Array.isArray(account)) {
    throw new HttpError(400, 'BAD_REQUEST', 'account must be an object');
  }
  const acc = account as Record<string, unknown>;
  if (typeof acc.appId !== 'string' || acc.appId === '') {
    throw new HttpError(400, 'BAD_REQUEST', 'account.appId is required');
  }
  if (typeof acc.appSecret !== 'string' || acc.appSecret === '') {
    throw new HttpError(400, 'BAD_REQUEST', 'account.appSecret is required');
  }

  const payload =
    body.payload !== null && typeof body.payload === 'object' && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : {};

  return {
    action: body.action,
    account: { appId: acc.appId, appSecret: acc.appSecret },
    payload,
  };
}

function log(method: string, path: string, status: number, action?: string): void {
  console.log(`[relay] ${method} ${path} ${status}${action ? ` ${action}` : ''}`);
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;

  if (req.method === 'GET' && path === HEALTH_PATH) {
    send(res, 200, { ok: true, data: { mock: config.mock } });
    log(req.method ?? '?', path, 200);
    return;
  }

  if (req.method !== 'POST' || path !== RELAY_PATH) {
    send(res, 404, { ok: false, error: { code: 'BAD_REQUEST', message: 'not found' } });
    log(req.method ?? '?', path, 404);
    return;
  }

  if (!authorize(req.headers[RELAY_AUTH_HEADER], config.authToken)) {
    send(res, 401, { ok: false, error: { code: 'UNAUTHORIZED', message: 'invalid bearer token' } });
    log(req.method ?? '?', path, 401);
    return;
  }

  try {
    const request = parseRequest(await readBody(req, config.maxBodyBytes));
    const data = await dispatch(config, request);
    send(res, 200, { ok: true, data });
    log(req.method ?? '?', path, 200, request.action);
  } catch (err) {
    if (err instanceof HttpError) {
      send(res, err.status, { ok: false, error: { code: err.code, message: err.message } });
      log(req.method ?? '?', path, err.status);
    } else if (err instanceof ActionError) {
      send(res, 400, { ok: false, error: { code: 'BAD_REQUEST', message: err.message } });
      log(req.method ?? '?', path, 400);
    } else if (err instanceof WeChatError) {
      // 微信业务错误保留 errcode，交给 Worker/Agent 决定怎么处理
      send(res, 200, {
        ok: false,
        error: { code: 'WECHAT_ERROR', message: err.message, wechatErrcode: err.errcode },
      });
      log(req.method ?? '?', path, 200);
    } else {
      console.error('[relay] unexpected error:', err);
      send(res, 500, { ok: false, error: { code: 'INTERNAL', message: 'internal error' } });
      log(req.method ?? '?', path, 500);
    }
  }
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}

server.listen(config.port, config.host, () => {
  console.log(`[relay] listening on http://${config.host}:${config.port} mock=${config.mock}`);
});
