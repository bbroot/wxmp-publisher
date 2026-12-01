import type { AccountPrefs } from './types';

type Article = Record<string, unknown>;

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/** 把账号默认参数补到文章里；只填补缺失或空值，显式传入的值优先。 */
export function withDefaults(article: Article, prefs: AccountPrefs): Article {
  const result: Article = { ...article };

  if (isBlank(result.author) && prefs.author) result.author = prefs.author;
  if (isBlank(result.contentSourceUrl) && prefs.contentSourceUrl) {
    result.contentSourceUrl = prefs.contentSourceUrl;
  }
  if (isBlank(result.needOpenComment) && prefs.needOpenComment !== undefined) {
    result.needOpenComment = prefs.needOpenComment;
  }
  if (isBlank(result.onlyFansCanComment) && prefs.onlyFansCanComment !== undefined) {
    result.onlyFansCanComment = prefs.onlyFansCanComment;
  }

  return result;
}

/** 对创建草稿的请求套用默认参数；MCP 与 REST 两条链路共用。 */
export function applyPrefsToPayload(
  action: string,
  payload: Record<string, unknown>,
  prefs: AccountPrefs,
): Record<string, unknown> {
  if (action !== 'weixin.draftAdd') return payload;
  const raw = payload.articles;
  if (!Array.isArray(raw)) return payload;
  return {
    ...payload,
    articles: raw.map((article) =>
      article !== null && typeof article === 'object' && !Array.isArray(article)
        ? withDefaults(article as Article, prefs)
        : article,
    ),
  };
}
