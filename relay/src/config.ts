export interface Config {
  host: string;
  port: number;
  authToken: string;
  mock: boolean;
  maxBodyBytes: number;
  wechatBase: string;
}

function positiveInt(value: string | undefined, fallback: number): number {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

export function loadConfig(): Config {
  const authToken = process.env.RELAY_AUTH_TOKEN;
  if (!authToken) {
    throw new Error('RELAY_AUTH_TOKEN is required. See relay/.env.example');
  }
  if (authToken.length < 16) {
    console.warn('[relay] RELAY_AUTH_TOKEN is short; use a long random string in production.');
  }

  const host = process.env.RELAY_HOST ?? '127.0.0.1';
  if (host !== '127.0.0.1' && host !== 'localhost' && host !== '::1') {
    console.warn(`[relay] RELAY_HOST=${host} is not loopback; make sure the port is not publicly exposed.`);
  }

  const mock = process.env.WEIXIN_MOCK === '1';
  if (mock) console.warn('[relay] WEIXIN_MOCK=1 — WeChat calls are stubbed.');

  return {
    host,
    port: positiveInt(process.env.RELAY_PORT, 3000),
    authToken,
    mock,
    maxBodyBytes: positiveInt(process.env.RELAY_MAX_BODY_BYTES, 8 * 1024 * 1024),
    wechatBase: (process.env.WECHAT_BASE ?? 'https://api.weixin.qq.com').replace(/\/$/, ''),
  };
}
