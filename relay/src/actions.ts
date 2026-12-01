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
