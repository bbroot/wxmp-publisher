function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function encodeBase64UrlText(text: string): string {
  return toBase64Url(new TextEncoder().encode(text));
}

function decodeBase64UrlText(value: string): string {
  return new TextDecoder().decode(fromBase64Url(value));
}

export function randomId(bytes = 24): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(digest));
}

export function constantEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function base64UrlJson(value: unknown): string {
  return encodeBase64UrlText(JSON.stringify(value));
}

async function hmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toBase64Url(new Uint8Array(signature));
}

export interface JwtPayload {
  sub: string;
  clientId: string;
  scope: string;
  iat: number;
  exp: number;
  type: 'access';
}

export async function signAccessToken(
  payload: Omit<JwtPayload, 'iat' | 'exp' | 'type'>,
  secret: string,
  ttlSeconds = 3600,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const full: JwtPayload = { ...payload, iat: now, exp: now + ttlSeconds, type: 'access' };
  const head = base64UrlJson({ alg: 'HS256', typ: 'JWT' });
  const body = base64UrlJson(full);
  const signature = await hmac(head + '.' + body, secret);
  return head + '.' + body + '.' + signature;
}

export async function verifyAccessToken(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = await hmac(parts[0] + '.' + parts[1], secret);
  if (!constantEqual(expected, parts[2])) return null;
  try {
    const payload = JSON.parse(decodeBase64UrlText(parts[1])) as JwtPayload;
    if (payload.type !== 'access' || typeof payload.exp !== 'number') return null;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

async function importAesKey(secretBase64: string): Promise<CryptoKey> {
  const raw = fromBase64Url(secretBase64);
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptSecret(plaintext: string, keyBase64: string): Promise<string> {
  const key = await importAesKey(keyBase64);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return toBase64Url(iv) + '.' + toBase64Url(new Uint8Array(ciphertext));
}

export async function decryptSecret(payload: string, keyBase64: string): Promise<string> {
  const parts = payload.split('.');
  if (parts.length !== 2) throw new Error('invalid encrypted secret');
  const key = await importAesKey(keyBase64);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(parts[0]) },
    key,
    fromBase64Url(parts[1]),
  );
  return new TextDecoder().decode(plaintext);
}
