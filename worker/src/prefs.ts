import type { AccountPrefs } from './types';

type Article = Record<string, unknown>;

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/**
 * 把账号默认参数应用到文章里。
 * 首页配置优先：只要配置了值，就覆盖 Agent 传来的值（保证用户参数真正生效）。
 * 没配置的值才保留 Agent 的传参。
 */
export function withDefaults(article: Article, prefs: AccountPrefs): Article {
  const result: Article = { ...article };

  if (!isBlank(prefs.author)) result.author = prefs.author;
  if (!isBlank(prefs.contentSourceUrl)) result.contentSourceUrl = prefs.contentSourceUrl;
  if (prefs.needOpenComment !== undefined) result.needOpenComment = prefs.needOpenComment;
  if (prefs.onlyFansCanComment !== undefined) result.onlyFansCanComment = prefs.onlyFansCanComment;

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
