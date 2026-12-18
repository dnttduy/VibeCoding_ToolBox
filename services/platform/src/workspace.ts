import type { Pool } from 'pg';
import type { Account } from './accounts.ts';
import { transact } from './accounts.ts';
import { HttpError } from './security.ts';

const locales = ['vi', 'en', 'ja'];
const themes = ['dark', 'light', 'system'];

interface Preferences {
  locale: string;
  theme: string;
  remember_recent: boolean;
}

const defaults: Preferences = { locale: 'vi', theme: 'system', remember_recent: false };

export function parsePreferences(body: Record<string, unknown>): Preferences {
  const { locale, theme, remember_recent } = body;
  if (typeof locale !== 'string' || !locales.includes(locale) ||
      typeof theme !== 'string' || !themes.includes(theme) || typeof remember_recent !== 'boolean') {
    throw new HttpError(400, 'invalid_preferences');
  }
  return { locale, theme, remember_recent };
}

export async function getPreferences(pool: Pool, userId: string): Promise<Preferences> {
  const result = await pool.query<Preferences>(
    'SELECT locale, theme, remember_recent FROM user_preferences WHERE user_id = $1',
    [userId],
  );
  return result.rows[0] ?? defaults;
}

export async function updatePreferences(pool: Pool, userId: string, preferences: Preferences): Promise<Preferences> {
  return transact(pool, async (client) => {
    const user = await client.query(
      'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
      [userId],
    );
    if (!user.rowCount) throw new HttpError(401, 'login_required');
    const result = await client.query<Preferences>(
      `INSERT INTO user_preferences (user_id, locale, theme, remember_recent)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE
         SET locale = EXCLUDED.locale, theme = EXCLUDED.theme, remember_recent = EXCLUDED.remember_recent
       RETURNING locale, theme, remember_recent`,
      [userId, preferences.locale, preferences.theme, preferences.remember_recent],
    );
    if (!preferences.remember_recent) {
      await client.query('DELETE FROM user_recent_tools WHERE user_id = $1', [userId]);
    }
    return result.rows[0];
  });
}

export async function listFavorites(pool: Pool, userId: string) {
  const result = await pool.query(
    'SELECT tool_id, created_at FROM user_favorites WHERE user_id = $1 ORDER BY created_at DESC, tool_id',
    [userId],
  );
  return result.rows;
}

export async function addFavorite(pool: Pool, userId: string, toolId: number) {
  const result = await pool.query<{ available: boolean; signed_in: boolean }>(
    `WITH account AS (
       SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL FOR KEY SHARE
     ), available AS (
       SELECT id FROM tools WHERE id = $2 AND enabled
     ), added AS (
       INSERT INTO user_favorites (user_id, tool_id)
       SELECT account.id, available.id FROM account CROSS JOIN available ON CONFLICT DO NOTHING
     )
     SELECT EXISTS (SELECT FROM available) AS available, EXISTS (SELECT FROM account) AS signed_in`,
    [userId, toolId],
  );
  if (!result.rows[0].signed_in) throw new HttpError(401, 'login_required');
  if (!result.rows[0].available) throw new HttpError(404, 'tool_unavailable');
}

export async function removeFavorite(pool: Pool, userId: string, toolId: number) {
  await pool.query('DELETE FROM user_favorites WHERE user_id = $1 AND tool_id = $2', [userId, toolId]);
}

export async function listRecent(pool: Pool, userId: string) {
  const result = await pool.query(
    `SELECT urt.tool_id, urt.used_at FROM user_recent_tools urt
     JOIN user_preferences up ON up.user_id = urt.user_id AND up.remember_recent
     WHERE urt.user_id = $1 ORDER BY urt.used_at DESC, urt.tool_id LIMIT 30`,
    [userId],
  );
  return result.rows;
}

export async function recordRecent(pool: Pool, userId: string, toolId: number) {
  await transact(pool, async (client) => {
    const user = await client.query(
      'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
      [userId],
    );
    if (!user.rowCount) throw new HttpError(401, 'login_required');
    await client.query(
      `INSERT INTO user_recent_tools (user_id, tool_id)
       SELECT p.user_id, t.id FROM user_preferences p CROSS JOIN tools t
       WHERE p.user_id = $1 AND p.remember_recent AND t.id = $2 AND t.enabled
       ON CONFLICT (user_id, tool_id) DO UPDATE SET used_at = now()`,
      [userId, toolId],
    );
    await client.query(
      `DELETE FROM user_recent_tools WHERE user_id = $1 AND tool_id IN (
       SELECT tool_id FROM user_recent_tools WHERE user_id = $1 ORDER BY used_at DESC, tool_id OFFSET 30
      )`,
      [userId],
    );
  });
}

export async function exportAccount(pool: Pool, account: Account) {
  const [preferences, favorites, recent, consents, templates, workflows, subscriptions] = await Promise.all([
    getPreferences(pool, account.id),
    listFavorites(pool, account.id),
    listRecent(pool, account.id),
    pool.query('SELECT purpose, granted, policy_version, recorded_at FROM user_consents WHERE user_id = $1', [account.id]),
    pool.query('SELECT id, tool_id, title, settings, created_at, updated_at FROM templates WHERE user_id = $1', [account.id]),
    pool.query(
      `SELECT w.id, w.title, w.created_at, w.updated_at,
       COALESCE(jsonb_agg(jsonb_build_object('position', s.position, 'tool_id', s.tool_id, 'settings', s.settings)
         ORDER BY s.position) FILTER (WHERE s.position IS NOT NULL), '[]') AS steps
       FROM workflows w LEFT JOIN workflow_steps s ON s.workflow_id = w.id
       WHERE w.user_id = $1 GROUP BY w.id`,
      [account.id],
    ),
    pool.query('SELECT plan_code, state, valid_until, created_at, updated_at FROM subscriptions WHERE user_id = $1', [account.id]),
  ]);

  return {
    account,
    preferences,
    favorites,
    recent,
    consents: consents.rows,
    templates: templates.rows,
    workflows: workflows.rows,
    subscriptions: subscriptions.rows,
  };
}

export async function listEntitlements(pool: Pool, accountId: string) {
  const result = await pool.query<{ feature: string }>(
    `SELECT DISTINCT pf.feature FROM plan_features pf
     JOIN subscription_plans p ON p.code = pf.plan_code AND p.active
     WHERE p.code = 'free' OR EXISTS (
       SELECT FROM subscriptions s
       WHERE s.plan_code = p.code AND s.state IN ('active', 'trialing') AND s.valid_until > now()
         AND (s.user_id = $1 OR EXISTS (SELECT FROM team_members tm WHERE tm.team_id = s.team_id AND tm.user_id = $1))
     ) ORDER BY pf.feature`,
    [accountId],
  );
  return result.rows.map((row) => row.feature);
}
