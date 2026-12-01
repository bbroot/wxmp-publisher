import type { Config } from './config.js';
import { callApi, getAccessToken, uploadInlineImage, uploadMedia } from './wechat.js';
import type { DraftArticle, RelayRequest } from '../../shared/src/index.js';

/** 参数校验失败：HTTP 层映射为 400。 */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ActionError';
  }
}

interface SimpleAction {
  path: string;
  method?: 'GET' | 'POST';
  fields: string[];
  optional?: string[];
  defaults?: Record<string, unknown>;
}

/**
 * 微信官方接口与内部 action 的映射。
 * 字段使用微信官方的蛇形命名；调用方必须传 fields 中的必填字段。
 */
const SIMPLE_ACTIONS: Record<string, SimpleAction> = {
  'weixin.draftGet': { path: '/cgi-bin/draft/get', fields: ['media_id'] },
  'weixin.draftDelete': { path: '/cgi-bin/draft/delete', fields: ['media_id'] },
  'weixin.draftCount': { path: '/cgi-bin/draft/count', method: 'GET', fields: [] },
  'weixin.publishSubmit': { path: '/cgi-bin/freepublish/submit', fields: ['media_id'] },
  'weixin.publishGet': { path: '/cgi-bin/freepublish/get', fields: ['publish_id'] },
  'weixin.publishBatchGet': {
    path: '/cgi-bin/freepublish/batchget',
    fields: ['offset', 'count'],
    optional: ['no_content'],
    defaults: { no_content: 1 },
  },
  'weixin.publishDelete': {
    path: '/cgi-bin/freepublish/delete',
    fields: ['article_id'],
    optional: ['index'],
    defaults: { index: 1 },
  },
  'weixin.publishGetArticle': { path: '/cgi-bin/freepublish/getarticle', fields: ['article_id'] },
  'weixin.materialAddNews': { path: '/cgi-bin/material/add_news', fields: ['articles'] },
  'weixin.materialUpdateNews': {
    path: '/cgi-bin/material/update_news',
    fields: ['media_id', 'index', 'articles'],
  },
  'weixin.materialGet': { path: '/cgi-bin/material/get_material', fields: ['media_id'] },
  'weixin.materialBatchGet': {
    path: '/cgi-bin/material/batchget_material',
    fields: ['type', 'offset', 'count'],
  },
  'weixin.materialDelete': { path: '/cgi-bin/material/del_material', fields: ['media_id'] },
  'weixin.materialCount': { path: '/cgi-bin/material/get_materialcount', method: 'GET', fields: [] },
  'weixin.commentList': {
    path: '/cgi-bin/comment/list',
    fields: ['msg_data_id', 'begin', 'count', 'type'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentReplyAdd': {
    path: '/cgi-bin/comment/reply/add',
    fields: ['msg_data_id', 'user_comment_id', 'content'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentReplyDelete': {
    path: '/cgi-bin/comment/reply/delete',
    fields: ['msg_data_id', 'user_comment_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentDelete': {
    path: '/cgi-bin/comment/delete',
    fields: ['msg_data_id', 'user_comment_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentMarkelect': {
    path: '/cgi-bin/comment/markelect',
    fields: ['msg_data_id', 'user_comment_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentUnmarkelect': {
    path: '/cgi-bin/comment/unmarkelect',
    fields: ['msg_data_id', 'user_comment_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentOpen': {
    path: '/cgi-bin/comment/open',
    fields: ['msg_data_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
  'weixin.commentClose': {
    path: '/cgi-bin/comment/close',
    fields: ['msg_data_id'],
    optional: ['index'],
    defaults: { index: 0 },
  },
};

function buildSimpleBody(spec: SimpleAction, payload: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = { ...(spec.defaults ?? {}) };
  for (const field of spec.fields) {
    if (payload[field] === undefined || payload[field] === null) {
      throw new ActionError(`payload.${field} is required`);
    }
    body[field] = payload[field];
  }
  for (const field of spec.optional ?? []) {
    if (payload[field] !== undefined && payload[field] !== null) body[field] = payload[field];
  }
  return body;
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ActionError(`${field} is required`);
  }
  return value;
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') throw new ActionError(`${field} must be a string`);
  return value;
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new ActionError(`${field} must be a number`);
  return n;
}

function decodeBase64(value: unknown): Uint8Array {
  const text = requireString(value, 'payload.dataBase64');
  return new Uint8Array(Buffer.from(text, 'base64'));
}

function parseArticles(value: unknown): DraftArticle[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ActionError('payload.articles must be a non-empty array');
  }
  return value.map((raw, index) => {
    if (raw === null || typeof raw !== 'object') {
      throw new ActionError(`articles[${index}] must be an object`);
    }
    const article = raw as Record<string, unknown>;
    return {
      title: requireString(article.title, `articles[${index}].title`),
      content: requireString(article.content, `articles[${index}].content`),
      coverMediaId: requireString(article.coverMediaId, `articles[${index}].coverMediaId`),
      author: optionalString(article.author, `articles[${index}].author`),
      digest: optionalString(article.digest, `articles[${index}].digest`),
      contentSourceUrl: optionalString(article.contentSourceUrl, `articles[${index}].contentSourceUrl`),
      needOpenComment: optionalNumber(article.needOpenComment, `articles[${index}].needOpenComment`),
      onlyFansCanComment: optionalNumber(
        article.onlyFansCanComment,
        `articles[${index}].onlyFansCanComment`,
      ),
    };
  });
}

export async function dispatch(config: Config, request: RelayRequest): Promise<unknown> {
  const { action, account, payload = {} } = request;
  const { appId, appSecret } = account;

  const simple = SIMPLE_ACTIONS[action];
  if (simple) {
    return callApi(
      config,
      appId,
      appSecret,
      simple.path,
      buildSimpleBody(simple, payload),
      simple.method ?? 'POST',
    );
  }

  switch (action) {
    case 'weixin.validateIp': {
      if (config.mock) return { valid: true, mock: true };
      // 强制绕过缓存，真正打一次 token 接口；不在白名单会返回 40164。
      await getAccessToken(config, appId, appSecret, true);
      return { valid: true };
    }

    case 'weixin.getToken': {
      return { accessToken: await getAccessToken(config, appId, appSecret) };
    }

    case 'weixin.uploadCover':
    case 'weixin.uploadContentImage': {
      const filename = payload.filename
        ? requireString(payload.filename, 'payload.filename')
        : 'image.png';
      const contentType = payload.contentType
        ? requireString(payload.contentType, 'payload.contentType')
        : 'image/png';
      const bytes = decodeBase64(payload.dataBase64);
      if (action === 'weixin.uploadCover') {
        // 草稿封面必须是永久素材（material/add_material）
        return uploadMedia(config, appId, appSecret, filename, contentType, bytes, true);
      }
      // 正文图片必须走 uploadimg，拿到可直接嵌进 HTML 的微信 CDN 链接
      return uploadInlineImage(config, appId, appSecret, filename, contentType, bytes);
    }

    case 'weixin.draftAdd': {
      const articles = parseArticles(payload.articles);
      // 微信接口要求蛇形字段名；内部契约的驼峰字段必须在这里转换。
      const wechatArticles = articles.map((article) => ({
        title: article.title,
        author: article.author,
        digest: article.digest,
        content: article.content,
        content_source_url: article.contentSourceUrl,
        thumb_media_id: article.coverMediaId,
        need_open_comment: article.needOpenComment,
        only_fans_can_comment: article.onlyFansCanComment,
      }));
      return callApi(config, appId, appSecret, '/cgi-bin/draft/add', { articles: wechatArticles });
    }

    case 'weixin.draftBatchGet': {
      const offset = Number(payload.offset ?? 0);
      const count = Number(payload.count ?? 10);
      if (!Number.isFinite(offset) || !Number.isFinite(count)) {
        throw new ActionError('offset and count must be numbers');
      }
      return callApi(config, appId, appSecret, '/cgi-bin/draft/batchget', {
        offset,
        count: Math.min(Math.max(count, 1), 20),
        no_content: 1,
      });
    }

    default: {
      throw new ActionError('unknown action');
    }
  }
}
