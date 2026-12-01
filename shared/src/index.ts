/**
 * Worker 与 relay 共用的 API 契约。
 * 只定义一次，两端 import 同一份，避免请求/响应格式漂移。
 */

/**
 * 中继允许的操作白名单。
 * 调用方只能传这里列出的值 —— 绝不开放任意 URL，从设计上杜绝 SSRF。
 */
export const RELAY_ACTIONS = [
  'weixin.validateIp',
  'weixin.getToken',
  'weixin.uploadCover',
  'weixin.uploadContentImage',
  'weixin.draftAdd',
  'weixin.draftBatchGet',
  'weixin.draftGet',
  'weixin.draftUpdate',
  'weixin.draftDelete',
  'weixin.draftCount',
  'weixin.publishSubmit',
  'weixin.publishGet',
  'weixin.publishBatchGet',
  'weixin.publishDelete',
  'weixin.publishGetArticle',
  'weixin.materialAddNews',
  'weixin.materialUpdateNews',
  'weixin.materialGet',
  'weixin.materialBatchGet',
  'weixin.materialDelete',
  'weixin.materialCount',
  'weixin.commentList',
  'weixin.commentReplyAdd',
  'weixin.commentReplyDelete',
  'weixin.commentDelete',
  'weixin.commentMarkelect',
  'weixin.commentUnmarkelect',
  'weixin.commentOpen',
  'weixin.commentClose',
] as const;

export type RelayAction = (typeof RELAY_ACTIONS)[number];

export function isRelayAction(value: unknown): value is RelayAction {
  return typeof value === 'string' && (RELAY_ACTIONS as readonly string[]).includes(value);
}

/** 透传模式：凭证随请求传入，relay 临时使用、不落库。 */
export interface WeChatAccount {
  appId: string;
  appSecret: string;
}

export interface RelayRequest {
  action: RelayAction;
  account: WeChatAccount;
  payload?: Record<string, unknown>;
}

export type RelayErrorCode =
  | 'UNAUTHORIZED'
  | 'BAD_REQUEST'
  | 'UNKNOWN_ACTION'
  | 'WECHAT_ERROR'
  | 'INTERNAL';

export interface RelayError {
  code: RelayErrorCode;
  message: string;
  wechatErrcode?: number;
}

export interface RelayResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: RelayError;
}

/** 微信 draft/add 的文章结构。 */
export interface DraftArticle {
  title: string;
  author?: string;
  digest?: string;
  content: string;
  contentSourceUrl?: string;
  coverMediaId: string;
  needOpenComment?: number;
  onlyFansCanComment?: number;
}

export interface UploadedMedia {
  mediaId: string;
  url?: string;
}

export const RELAY_PATH = '/relay';
export const HEALTH_PATH = '/health';
export const RELAY_AUTH_HEADER = 'authorization';

export function bearer(token: string): string {
  return `Bearer ${token}`;
}
