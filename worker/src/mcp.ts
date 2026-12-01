import { decryptSecret, randomId, sha256Base64Url, verifyAccessToken } from './crypto';
import { findAccountById, findAccountByApiKeyHash, getPrefs } from './store';
import { json, safeRelayUrl } from './http';
import { applyPrefsToPayload } from './prefs';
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
  {
    name: 'get_draft',
    description: '根据 media_id 获取草稿详情。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string', description: '草稿 media_id' } }, required: ['media_id'] },
  },
  {
    name: 'update_draft',
    description: '更新草稿中的一篇文章。articles 是文章对象（不是数组），index 从 0 开始。',
    inputSchema: {
      type: 'object',
      properties: {
        media_id: { type: 'string' },
        index: { type: 'number', description: '要更新的文章位置，第一篇为 0' },
        articles: { type: 'object', description: '文章对象，字段同 draft/add 的单篇文章' },
      },
      required: ['media_id', 'index', 'articles'],
    },
  },
  {
    name: 'delete_draft',
    description: '删除指定草稿。此操作不可撤销，请确认 media_id 无误。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string' } }, required: ['media_id'] },
  },
  {
    name: 'count_drafts',
    description: '获取草稿箱里草稿的总数。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'submit_publish',
    description: '提交草稿到发表流程，返回 publish_id。提交成功不等于发表完成，必须用 get_publish_status 轮询到 0。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string', description: '草稿 media_id' } }, required: ['media_id'] },
  },
  {
    name: 'get_publish_status',
    description: '查询发表任务状态。publish_status：0 成功、1 发布中、2 原创失败、3 常规失败、4 审核不通过、5 用户删除、6 系统封禁。',
    inputSchema: { type: 'object', properties: { publish_id: { type: 'string' } }, required: ['publish_id'] },
  },
  {
    name: 'list_published',
    description: '获取已发表的文章列表（不含草稿）。',
    inputSchema: { type: 'object', properties: { offset: { type: 'number' }, count: { type: 'number' }, no_content: { type: 'number' } }, required: ['offset', 'count'] },
  },
  {
    name: 'get_published_article',
    description: '按 article_id 获取已发表文章详情。',
    inputSchema: { type: 'object', properties: { article_id: { type: 'string' } }, required: ['article_id'] },
  },
  {
    name: 'delete_published',
    description: '删除已发表的文章。index 从 1 开始，不传默认删除第一篇；不可撤销。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { article_id: { type: 'string' }, index: { type: 'number' } }, required: ['article_id'] },
  },
  {
    name: 'add_news_material',
    description: '新增永久图文素材（老式图文，可用于群发，与草稿箱不互通）。',
    inputSchema: { type: 'object', properties: { articles: { type: 'array', description: '文章数组' } }, required: ['articles'] },
  },
  {
    name: 'update_news_material',
    description: '修改永久图文素材。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string' }, index: { type: 'number' }, articles: { type: 'array' } }, required: ['media_id', 'index', 'articles'] },
  },
  {
    name: 'get_material',
    description: '按 media_id 获取永久素材。图片类返回二进制流，可能无法以 JSON 形式展示。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string' } }, required: ['media_id'] },
  },
  {
    name: 'list_materials',
    description: '获取永久素材列表。type 取值 image / voice / video / news。',
    inputSchema: { type: 'object', properties: { type: { type: 'string' }, offset: { type: 'number' }, count: { type: 'number' } }, required: ['type', 'offset', 'count'] },
  },
  {
    name: 'delete_material',
    description: '删除永久素材。此操作不可撤销。',
    inputSchema: { type: 'object', properties: { media_id: { type: 'string' } }, required: ['media_id'] },
  },
  {
    name: 'material_count',
    description: '获取永久素材各类型的数量。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_comments',
    description: '查看已群发文章的留言。仅企业主体已认证公众号可用，需要 msg_data_id。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, begin: { type: 'number' }, count: { type: 'number', description: '必须小于 50' }, type: { type: 'number', description: '0 全部 / 1 普通 / 2 精选' } }, required: ['msg_data_id', 'begin', 'count', 'type'] },
  },
  {
    name: 'reply_comment',
    description: '回复留言。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, user_comment_id: { type: 'number' }, content: { type: 'string' } }, required: ['msg_data_id', 'user_comment_id', 'content'] },
  },
  {
    name: 'delete_comment_reply',
    description: '删除留言的回复。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, user_comment_id: { type: 'number' } }, required: ['msg_data_id', 'user_comment_id'] },
  },
  {
    name: 'delete_comment',
    description: '删除留言。不可撤销。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, user_comment_id: { type: 'number' } }, required: ['msg_data_id', 'user_comment_id'] },
  },
  {
    name: 'mark_comment_elect',
    description: '将留言标记为精选。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, user_comment_id: { type: 'number' } }, required: ['msg_data_id', 'user_comment_id'] },
  },
  {
    name: 'unmark_comment_elect',
    description: '取消留言精选。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' }, user_comment_id: { type: 'number' } }, required: ['msg_data_id', 'user_comment_id'] },
  },
  {
    name: 'open_comments',
    description: '打开已群发文章的评论。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' } }, required: ['msg_data_id'] },
  },
  {
    name: 'close_comments',
    description: '关闭已群发文章的评论。仅企业主体已认证公众号可用。',
    inputSchema: { type: 'object', properties: { msg_data_id: { type: 'number' }, index: { type: 'number' } }, required: ['msg_data_id'] },
  },
];

const SIMPLE_TOOL_ACTIONS: Record<string, RelayAction> = {
  get_draft: 'weixin.draftGet',
  update_draft: 'weixin.draftUpdate',
  delete_draft: 'weixin.draftDelete',
  count_drafts: 'weixin.draftCount',
  submit_publish: 'weixin.publishSubmit',
  get_publish_status: 'weixin.publishGet',
  list_published: 'weixin.publishBatchGet',
  get_published_article: 'weixin.publishGetArticle',
  delete_published: 'weixin.publishDelete',
  add_news_material: 'weixin.materialAddNews',
  update_news_material: 'weixin.materialUpdateNews',
  get_material: 'weixin.materialGet',
  list_materials: 'weixin.materialBatchGet',
  delete_material: 'weixin.materialDelete',
  material_count: 'weixin.materialCount',
  list_comments: 'weixin.commentList',
  reply_comment: 'weixin.commentReplyAdd',
  delete_comment_reply: 'weixin.commentReplyDelete',
  delete_comment: 'weixin.commentDelete',
  mark_comment_elect: 'weixin.commentMarkelect',
  unmark_comment_elect: 'weixin.commentUnmarkelect',
  open_comments: 'weixin.commentOpen',
  close_comments: 'weixin.commentClose',
};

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

  const simpleAction = SIMPLE_TOOL_ACTIONS[name];
  if (simpleAction) {
    const res = await relay(simpleAction, args);
    return toolResult(id, res, !res.ok);
  }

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
    const payload = applyPrefsToPayload(
      'weixin.draftAdd',
      {
        articles: [
          {
            title,
            content: contentToHtml(content),
            coverMediaId,
            author: typeof args.author === 'string' ? args.author : undefined,
            digest: typeof args.digest === 'string' ? args.digest : undefined,
            contentSourceUrl: typeof args.contentSourceUrl === 'string' ? args.contentSourceUrl : undefined,
            needOpenComment:
              args.needOpenComment !== undefined ? (args.needOpenComment ? 1 : 0) : undefined,
            onlyFansCanComment:
              args.onlyFansCanComment !== undefined ? (args.onlyFansCanComment ? 1 : 0) : undefined,
          },
        ],
      },
      prefs,
    );
    const res = await relay('weixin.draftAdd', payload);
    if (!res.ok) return toolResult(id, res, true);
    return toolResult(
      id,
      prefs.originalReminder
        ? {
            ...res,
            reminder: '草稿已创建，请提醒用户到公众号后台勾选「声明原创」后再发表。',
          }
        : res,
      false,
    );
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
