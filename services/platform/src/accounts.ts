import type { Pool, PoolClient } from 'pg';
import { randomUUID } from 'node:crypto';
import { createToken, hashPassword, HttpError, SESSION_SECONDS, tokenHash, verifyPassword } from './security.ts';

export interface Account {
  id: string;
  email: string;
  display_name: string;
  created_at: Date;
  email_verified_at: Date | null;
}

interface LoginAccount extends Account {
  password_hash: string | null;
}

const accountColumns = 'id, email, display_name, created_at, email_verified_at';

export async function transact<Result>(pool: Pool, action: (client: PoolClient) => Promise<Result>): Promise<Result> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function createSession(client: PoolClient, userId: string, previousToken?: string): Promise<string> {
  const token = createToken();
  if (previousToken) {
    await client.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(previousToken)]);
  }
  await client.query(
    'INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [randomUUID(), userId, tokenHash(token), new Date(Date.now() + SESSION_SECONDS * 1000)],
  );
  return token;
}

export async function register(
  pool: Pool,
  email: string,
  password: string,
  displayName: string,
  previousToken?: string,
): Promise<{ account: Account; token: string }> {
  const encoded = await hashPassword(password);

  return transact(pool, async (client) => {
    const result = await client.query<Account>(
      `INSERT INTO users (id, email, password_hash, display_name) VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING RETURNING ${accountColumns}`,
      [randomUUID(), email, encoded, displayName],
    );
    const account = result.rows[0];
    if (!account) throw new HttpError(409, 'email_unavailable');
    return { account, token: await createSession(client, account.id, previousToken) };
  });
}

export async function login(pool: Pool, email: string, password: string, previousToken?: string) {
  const result = await pool.query<LoginAccount>(
    `SELECT ${accountColumns}, password_hash FROM users WHERE email = $1 AND deleted_at IS NULL`,
    [email],
  );
  const candidate = result.rows[0];
  if (!(await verifyPassword(password, candidate?.password_hash)) || !candidate) {
    throw new HttpError(401, 'invalid_credentials');
  }
  return transact(pool, async (client) => {
    const locked = await client.query<Account>(
      `SELECT ${accountColumns} FROM users WHERE id = $1 AND password_hash = $2 AND deleted_at IS NULL FOR UPDATE`,
      [candidate.id, candidate.password_hash],
    );
    const account = locked.rows[0];
    if (!account) throw new HttpError(401, 'invalid_credentials');
    return { account, token: await createSession(client, account.id, previousToken) };
  });
}

export async function logout(pool: Pool, token?: string) {
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(token)]);
}

export async function requireAccount(pool: Pool, token?: string): Promise<Account> {
  if (!token) throw new HttpError(401, 'login_required');
  const result = await pool.query<Account>(
    `SELECT u.id, u.email, u.display_name, u.created_at, u.email_verified_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.deleted_at IS NULL`,
    [tokenHash(token)],
  );
  if (!result.rows[0]) throw new HttpError(401, 'login_required');
  return result.rows[0];
}

export async function updateProfile(pool: Pool, id: string, displayName: string): Promise<Account> {
  const result = await pool.query<Account>(
    `UPDATE users SET display_name = $2 WHERE id = $1 AND deleted_at IS NULL RETURNING ${accountColumns}`,
    [id, displayName],
  );
  if (!result.rows[0]) throw new HttpError(401, 'login_required');
  return result.rows[0];
}

export async function getAuthorization(pool: Pool, id: string) {
  const result = await pool.query<{ role: string; permission: string | null }>(
    `WITH account_roles AS (
       SELECT 'USER' AS role_code
       UNION
       SELECT role_code FROM user_roles WHERE user_id = $1
     )
     SELECT ar.role_code AS role, rp.permission_code AS permission
     FROM account_roles ar LEFT JOIN role_permissions rp ON rp.role_code = ar.role_code
     ORDER BY ar.role_code, rp.permission_code`,
    [id],
  );
  return {
    roles: [...new Set(result.rows.map((row) => row.role))],
    permissions: [...new Set(result.rows.flatMap((row) => row.permission ? [row.permission] : []))],
  };
}

export async function deleteAccount(pool: Pool, id: string, password: string) {
  const stored = await pool.query<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL',
    [id],
  );
  const hash = stored.rows[0]?.password_hash;
  if (!(await verifyPassword(password, hash))) throw new HttpError(401, 'invalid_credentials');
  const result = await pool.query('DELETE FROM users WHERE id = $1 AND password_hash = $2 AND deleted_at IS NULL', [id, hash]);
  if (result.rowCount !== 1) throw new HttpError(401, 'login_required');
}
