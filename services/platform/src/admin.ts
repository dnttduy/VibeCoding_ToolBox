import type { Pool } from 'pg';
import { HttpError } from './security.ts';

const sqlHasPermission = `EXISTS (
  SELECT FROM user_roles ur JOIN role_permissions rp USING (role_code)
  JOIN users u ON u.id = ur.user_id AND u.deleted_at IS NULL
  WHERE ur.user_id = $1 AND rp.permission_code = $2
)`;

export async function requirePermission(pool: Pool, id: string, permission: string) {
  const result = await pool.query<{ allowed: boolean }>(
    `SELECT ${sqlHasPermission} AS allowed`,
    [id, permission],
  );
  if (!result.rows[0]?.allowed) throw new HttpError(403, 'permission_required');
}

export async function getOverview(pool: Pool) {
  const result = await pool.query(`SELECT
    (SELECT count(*)::integer FROM users WHERE deleted_at IS NULL) AS users,
    (SELECT count(*)::integer FROM tools) AS inventory_tools,
    (SELECT count(*)::integer FROM tools WHERE enabled) AS enabled_inventory_tools,
    (SELECT count(*)::integer FROM teams) AS teams,
    (SELECT count(*)::integer FROM subscriptions WHERE state IN ('trialing','active') AND valid_until > now()) AS current_subscriptions,
    (SELECT count(*)::integer FROM feedback WHERE state = 'new') AS unread_feedback`);
  return result.rows[0];
}

export async function getToolInventory(pool: Pool) {
  const result = await pool.query('SELECT id, slug, enabled, updated_at FROM tools ORDER BY id');
  return result.rows;
}

export async function getFlags(pool: Pool) {
  const result = await pool.query('SELECT code, enabled, updated_at FROM feature_flags ORDER BY code');
  return result.rows;
}

export async function getAvailability(pool: Pool) {
  const result = await pool.query<{ id: number }>('SELECT id FROM tools WHERE NOT enabled ORDER BY id');
  return { disabledToolIds: result.rows.map((row) => row.id) };
}

export async function setEnabled(
  pool: Pool,
  adminId: string,
  resource: 'tool' | 'flag',
  identifier: number | string,
  enabled: boolean,
) {
  const table = resource === 'tool' ? 'tools' : 'feature_flags';
  const key = resource === 'tool' ? 'id' : 'code';
  const permission = resource === 'tool' ? 'admin.tools.write' : 'admin.flags.write';
  const result = await pool.query<{ allowed: boolean; found: boolean }>(
    `WITH auth AS (
      SELECT ${sqlHasPermission} AS allowed
    ), changed AS (
      UPDATE ${table} SET enabled = $4
      WHERE ${key} = $3 AND enabled IS DISTINCT FROM $4 AND (SELECT allowed FROM auth)
      RETURNING ${key}
    ), audited AS (
      INSERT INTO audit_logs (actor_id, action, resource_type, resource_id)
      SELECT $1, CASE WHEN $4 THEN 'enabled' ELSE 'disabled' END, $5, ${key}::text FROM changed
    )
    SELECT (SELECT allowed FROM auth),
      EXISTS (SELECT FROM ${table} WHERE ${key} = $3) AS found`,
    [adminId, permission, identifier, enabled, resource],
  );
  if (!result.rows[0].allowed) throw new HttpError(403, 'permission_required');
  if (!result.rows[0].found) throw new HttpError(404, 'resource_missing');
  return { enabled };
}
