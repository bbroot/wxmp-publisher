import type {
  AccountPrefs,
  AccountRow,
  AuthCodeRow,
  OAuthClientRow,
  RefreshTokenRow,
} from './types';

export async function createAccount(
  db: D1Database,
  account: Omit<AccountRow, 'created_at'>,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO accounts (id, name, app_id, app_secret_enc, api_key_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(
      account.id,
      account.name,
      account.app_id,
      account.app_secret_enc,
      account.api_key_hash,
      Date.now(),
    )
    .run();
}

export async function findAccountById(
  db: D1Database,
  id: string,
): Promise<AccountRow | null> {
  return (await db.prepare('SELECT * FROM accounts WHERE id = ?').bind(id).first<AccountRow>()) ?? null;
}

export async function findAccountByApiKeyHash(
  db: D1Database,
  hash: string,
): Promise<AccountRow | null> {
  return (
    (await db.prepare('SELECT * FROM accounts WHERE api_key_hash = ?').bind(hash).first<AccountRow>()) ?? null
  );
}

export async function getPrefs(db: D1Database, accountId: string): Promise<AccountPrefs> {
  const row = await db
    .prepare('SELECT prefs FROM account_prefs WHERE account_id = ?')
    .bind(accountId)
    .first<{ prefs: string }>();
  if (!row) return {};
  try {
    return JSON.parse(row.prefs) as AccountPrefs;
  } catch {
    return {};
  }
}

export async function savePrefs(
  db: D1Database,
  accountId: string,
  prefs: AccountPrefs,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO account_prefs (account_id, prefs, updated_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(account_id) DO UPDATE SET prefs = excluded.prefs, updated_at = excluded.updated_at',
    )
    .bind(accountId, JSON.stringify(prefs), Date.now())
    .run();
}

export async function listAccounts(db: D1Database): Promise<AccountRow[]> {
  const result = await db.prepare('SELECT * FROM accounts ORDER BY created_at DESC').all<AccountRow>();
  return result.results ?? [];
}

export async function deleteAccount(db: D1Database, id: string): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM accounts WHERE id = ?').bind(id),
    db.prepare('DELETE FROM account_prefs WHERE account_id = ?').bind(id),
    db.prepare('DELETE FROM auth_codes WHERE account_id = ?').bind(id),
    db.prepare('DELETE FROM refresh_tokens WHERE account_id = ?').bind(id),
  ]);
}

export async function rotateApiKey(db: D1Database, id: string, hash: string): Promise<boolean> {
  const result = await db
    .prepare('UPDATE accounts SET api_key_hash = ? WHERE id = ?')
    .bind(hash, id)
    .run();
  return ((result.meta as { changes?: number } | undefined)?.changes ?? 0) > 0;
}

export async function getSetting(db: D1Database, key: string, fallback: string): Promise<string> {
  const row = await db.prepare('SELECT value FROM app_settings WHERE key = ?').bind(key).first<{ value: string }>();
  return row?.value ?? fallback;
}

export async function setSetting(db: D1Database, key: string, value: string): Promise<void> {
  await db
    .prepare(
      'INSERT INTO app_settings (key, value) VALUES (?, ?) ' +
        'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    )
    .bind(key, value)
    .run();
}

export async function createOAuthClient(
  db: D1Database,
  client: Omit<OAuthClientRow, 'created_at'>,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO oauth_clients (client_id, client_name, redirect_uris, created_at) VALUES (?, ?, ?, ?)',
    )
    .bind(client.client_id, client.client_name, client.redirect_uris, Date.now())
    .run();
}

export async function findOAuthClient(
  db: D1Database,
  clientId: string,
): Promise<OAuthClientRow | null> {
  return (
    (await db
      .prepare('SELECT * FROM oauth_clients WHERE client_id = ?')
      .bind(clientId)
      .first<OAuthClientRow>()) ?? null
  );
}

export async function createAuthCode(db: D1Database, code: Omit<AuthCodeRow, 'used'>): Promise<void> {
  await db
    .prepare(
      'INSERT INTO auth_codes (code_hash, client_id, redirect_uri, code_challenge, account_id, scope, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, ?, 0)',
    )
    .bind(
      code.code_hash,
      code.client_id,
      code.redirect_uri,
      code.code_challenge,
      code.account_id,
      code.scope,
      code.expires_at,
    )
    .run();
}

/** 取出授权码并原子地标记为已使用，防止重放。 */
export async function consumeAuthCode(
  db: D1Database,
  hash: string,
): Promise<AuthCodeRow | null> {
  const row = await db
    .prepare('SELECT * FROM auth_codes WHERE code_hash = ? AND used = 0 AND expires_at > ?')
    .bind(hash, Date.now())
    .first<AuthCodeRow>();
  if (!row) return null;

  const result = await db
    .prepare('UPDATE auth_codes SET used = 1 WHERE code_hash = ? AND used = 0')
    .bind(hash)
    .run();
  const changes = (result.meta as { changes?: number } | undefined)?.changes ?? 0;
  if (changes < 1) return null;
  return row;
}

export async function createRefreshToken(
  db: D1Database,
  token: Omit<RefreshTokenRow, 'revoked'>,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO refresh_tokens (token_hash, account_id, client_id, scope, expires_at, revoked) VALUES (?, ?, ?, ?, ?, 0)',
    )
    .bind(token.token_hash, token.account_id, token.client_id, token.scope, token.expires_at)
    .run();
}

export async function findRefreshToken(
  db: D1Database,
  hash: string,
): Promise<RefreshTokenRow | null> {
  return (
    (await db
      .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ? AND revoked = 0 AND expires_at > ?')
      .bind(hash, Date.now())
      .first<RefreshTokenRow>()) ?? null
  );
}

export async function revokeRefreshToken(db: D1Database, hash: string): Promise<void> {
  await db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?').bind(hash).run();
}
