import { decryptSecret, randomId, sha256Base64Url, verifyAccessToken } from './crypto';
import { findAccountById, findAccountByApiKeyHash, getPrefs } from './store';
import { json, safeRelayUrl } from './http';
import { bearer, type RelayAction, type RelayResponse } from '../../shared/src/index';
import type { AccountRow, Env } from './types';

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

interface RpcRequest {
  jsonrpc?: string;
  id?: number | string;
  method: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: 'upload_cover',
    description: '上传封面图片到微信，返回 media_id。发布草稿前必须先获取封面 media_id。图片仅支持 JPG/PNG。',
    inputSchema: {
      type: 'object',
      properties: {
        dataBase64: { type: 'string', description: '图片的 base64 内容（不含 data: 前缀）' },
        filename: { type: 'string', description: '文件名，如 cover.png' },
        contentType: { type: 'string', description: 'MIME 类型：image/png 或 image/jpeg' },
      },
      required: ['dataBase64'],
    },
  },
  {
    name: 'publish_draft',
    description: '把文章写入公众号草稿箱，返回草稿的 media_id。文章不会直接群发。',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '文章标题' },
        content: { type: 'string', description: '正文 HTML；纯文本会自动按段落排版' },
        coverMediaId: { type: 'string', description: '封面 media_id，由 upload_cover 获得' },
        author: { type: 'string', description: '作者，选填；不传则使用账号默认作者' },
        digest: { type: 'string', description: '摘要，选填' },
        contentSourceUrl: { type: 'string', description: '阅读原文链接，选填；不传则使用账号默认值' },
        needOpenComment: { type: 'boolean', description: '是否开启评论' },
        onlyFansCanComment: { type: 'boolean', description: '是否仅粉丝可评论' },
      },
      required: ['title', 'content', 'coverMediaId'],
    },
  },
  {
    name: 'validate_account',
    description: '检查当前账号的微信凭证是否有效、服务器 IP 是否已在公众号白名单中。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_drafts',
    description: '查询公众号草稿箱里的文章列表。',
    inputSchema: {
      type: 'object',
      properties: {
        offset: { type: 'number', description: '起始位置，默认 0' },
        count: { type: 'number', description: '返回条数，默认 10，最多 20' },
      },
    },
  },
];

function rpcResult(id: number | string | undefined, result: unknown): Response {
  return json({ jsonrpc: '2.0', id: id ?? null, result });
}

function rpcError(id: number | string | undefined, code: number, message: string): Response {
  return json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
}

function contentToHtml(text: string): string {
  if (text.includes('<') && text.includes('>')) return text;
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => '<p>' + esc(paragraph).replace(/\n/g, '<br/>') + '</p>')
    .join('');
}

function extractBearer(header: string | null): string {
  if (!header) return '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : '';
}

export async function resolveAccount(request: Request, env: Env): Promise<AccountRow | null> {
  const token = extractBearer(request.headers.get('authorization'));
  if (!token) return null;

  const payload = await verifyAccessToken(token, env.TOKEN_SECRET);
  if (payload) return findAccountById(env.DB, payload.sub);

  // 也允许直接用账户 API Key，方便不支持 OAuth 的 Agent
  return findAccountByApiKeyHash(env.DB, await sha256Base64Url(token));
}

export async function callRelay(
  env: Env,
  account: AccountRow,
  action: RelayAction,
  payload: Record<string, unknown>,
  relayUrl?: string | null,
): Promise<RelayResponse> {
  const appSecret = await decryptSecret(account.app_secret_enc, env.ENC_KEY);
  const response = await fetch(relayUrl || env.RELAY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: bearer(env.RELAY_TOKEN),
    },
    body: JSON.stringify({
      action,
      account: { appId: account.app_id, appSecret },
      payload,
    }),
  });
  return (await response.json()) as RelayResponse;
}

function toolResult(id: number | string | undefined, value: unknown, isError = false): Response {
  return rpcResult(id, {
    content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    isError,
  });
}

async function callTool(
  id: number | string | undefined,
  name: string,
  args: Record<string, unknown>,
  account: AccountRow,
  env: Env,
  relayUrl?: string | null,
): Promise<Response> {
  const relay = (action: RelayAction, payload: Record<string, unknown>) =>
    callRelay(env, account, action, payload, relayUrl);
  const prefs = await getPrefs(env.DB, account.id);
  if (name === 'upload_cover') {
    const dataBase64 = typeof args.dataBase64 === 'string' ? args.dataBase64 : '';
    if (!dataBase64) return rpcError(id, -32602, 'dataBase64 is required');
    const res = await relay('weixin.uploadCover', {
      dataBase64,
      filename: typeof args.filename === 'string' ? args.filename : 'cover.png',
      contentType: typeof args.contentType === 'string' ? args.contentType : 'image/png',
    });
    return toolResult(id, res, !res.ok);
  }

  if (name === 'publish_draft') {
    const title = typeof args.title === 'string' ? args.title : '';
    const content = typeof args.content === 'string' ? args.content : '';
    const coverMediaId = typeof args.coverMediaId === 'string' ? args.coverMediaId : '';
    if (!title || !content || !coverMediaId) {
      return rpcError(id, -32602, 'title, content and coverMediaId are required');
    }
    const res = await relay('weixin.draftAdd', {
      articles: [
        {
          title,
          content: contentToHtml(content),
          coverMediaId,
          author: typeof args.author === 'string' ? args.author : prefs.author,
          digest: typeof args.digest === 'string' ? args.digest : undefined,
          contentSourceUrl:
            typeof args.contentSourceUrl === 'string' ? args.contentSourceUrl : prefs.contentSourceUrl,
          needOpenComment:
            args.needOpenComment !== undefined ? (args.needOpenComment ? 1 : 0) : (prefs.needOpenComment ?? 0),
          onlyFansCanComment:
            args.onlyFansCanComment !== undefined
              ? args.onlyFansCanComment
                ? 1
                : 0
              : (prefs.onlyFansCanComment ?? 0),
        },
      ],
    });
    return toolResult(id, res, !res.ok);
  }

  if (name === 'validate_account') {
    const res = await relay('weixin.validateIp', {});
    return toolResult(
      id,
      { ok: res.ok, message: res.ok ? '账号可用，IP 白名单校验通过' : res.error },
      !res.ok,
    );
  }

  if (name === 'list_drafts') {
    const res = await relay('weixin.draftBatchGet', {
      offset: typeof args.offset === 'number' ? args.offset : 0,
      count: typeof args.count === 'number' ? args.count : 10,
    });
    return toolResult(id, res, !res.ok);
  }

  return rpcError(id, -32602, 'Unknown tool: ' + name);
}

export async function handleMcp(request: Request, env: Env): Promise<Response> {
  let rpc: RpcRequest;
  try {
    rpc = (await request.json()) as RpcRequest;
  } catch {
    return rpcError(undefined, -32700, 'Parse error');
  }

  if (rpc.method === 'initialize') {
    const params = rpc.params ?? {};
    const requested = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
    return rpcResult(rpc.id, {
      protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'wxmp-publisher', version: '1.0.0' },
    });
  }

  if (rpc.method === 'notifications/initialized' || rpc.method === 'notifications/cancelled') {
    return new Response(null, { status: 202 });
  }

  if (rpc.method === 'ping') {
    return rpcResult(rpc.id, {});
  }

  if (rpc.method === 'tools/list') {
    return rpcResult(rpc.id, { tools: TOOLS });
  }

  if (rpc.method === 'tools/call') {
    const account = await resolveAccount(request, env);
    if (!account) return rpcError(rpc.id, -32001, 'Unauthorized: missing or invalid access token');

    const params = rpc.params ?? {};
    const name = typeof params.name === 'string' ? params.name : '';
    const args =
      params.arguments !== null && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
    try {
      return await callTool(rpc.id, name, args, account, env, safeRelayUrl(request.headers.get('x-relay-url')));
    } catch (err) {
      return rpcError(rpc.id, -32603, 'Internal error: ' + (err as Error).message);
    }
  }

  return rpcError(rpc.id, -32601, 'Method not found: ' + rpc.method);
}
