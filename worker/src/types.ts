export interface Env {
  DB: D1Database;
  TOKEN_SECRET: string;
  ENC_KEY: string;
  RELAY_URL: string;
  RELAY_TOKEN: string;
  ADMIN_CODE?: string;
  ADMIN_TOKEN?: string;
  BASE_URL?: string;
}

export interface AccountRow {
  id: string;
  name: string;
  app_id: string;
  app_secret_enc: string;
  api_key_hash: string;
  created_at: number;
}

export interface OAuthClientRow {
  client_id: string;
  client_name: string;
  redirect_uris: string;
  created_at: number;
}

export interface AuthCodeRow {
  code_hash: string;
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  account_id: string;
  scope: string;
  expires_at: number;
  used: number;
}

export interface AccountPrefs {
  author?: string;
  contentSourceUrl?: string;
  needOpenComment?: number;
  onlyFansCanComment?: number;
  originalReminder?: number;
}

export interface RefreshTokenRow {
  token_hash: string;
  account_id: string;
  client_id: string;
  scope: string;
  expires_at: number;
  revoked: number;
}
