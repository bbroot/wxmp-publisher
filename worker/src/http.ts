export const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function json(body: unknown, status = 200, noStore = false): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS,
      ...(noStore ? { 'Cache-Control': 'no-store' } : {}),
    },
  });
}

export function html(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...CORS },
  });
}

export function redirectTo(url: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: url, ...CORS },
  });
}

export function oauthError(error: string, description: string, status = 400): Response {
  return json({ error, error_description: description }, status, true);
}

/**
 * 校验用户自带的 Relay 地址：只允许公网 HTTPS，拒绝内网地址，防止 SSRF。
 * 返回规范化后的 /relay 完整地址。
 */
export function safeRelayUrl(value: string | null | undefined): string | null {
  if (!value || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    let target = value.trim().replace(/\/+$/, '');
    if (!target.endsWith('/relay')) target += '/relay';
    return target;
  } catch {
    return null;
  }
}

export async function readForm(request: Request): Promise<Record<string, string>> {
  const form = await request.formData();
  const result: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string') result[key] = value;
  }
  return result;
}
