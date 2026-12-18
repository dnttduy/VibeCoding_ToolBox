CREATE TABLE schema_migrations (
  version integer PRIMARY KEY CHECK (version > 0),
  description text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 320),
  password_hash text NOT NULL CHECK (length(password_hash) > 0),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 100),
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) > 0),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE TABLE account_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) > 0),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE TABLE roles (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z_]+$'),
  label text NOT NULL
);
CREATE TABLE permissions (
  code text PRIMARY KEY CHECK (code ~ '^[a-z.]+$'),
  label text NOT NULL
);
CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  role_code text NOT NULL REFERENCES roles,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_code)
);
CREATE TABLE role_permissions (
  role_code text NOT NULL REFERENCES roles ON DELETE CASCADE,
  permission_code text NOT NULL REFERENCES permissions ON DELETE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);
CREATE TABLE user_preferences (
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi', 'en', 'ja')),
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  remember_recent boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE user_consents (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('analytics', 'advertising', 'privacy_policy')),
  granted boolean NOT NULL,
  policy_version text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, purpose)
);

CREATE TABLE tool_categories (
  id smallint PRIMARY KEY CHECK (id > 0),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order smallint NOT NULL UNIQUE
);
CREATE TABLE tool_category_translations (
  category_id smallint NOT NULL REFERENCES tool_categories ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale IN ('vi', 'en', 'ja')),
  name text NOT NULL,
  PRIMARY KEY (category_id, locale)
);
CREATE TABLE tools (
  id smallint PRIMARY KEY CHECK (id > 0),
  category_id smallint NOT NULL REFERENCES tool_categories,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  enabled boolean NOT NULL DEFAULT false,
  processing_mode text NOT NULL DEFAULT 'client' CHECK (processing_mode IN ('client','worker','server')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE tool_translations (
  tool_id smallint NOT NULL REFERENCES tools ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale IN ('vi', 'en', 'ja')),
  name text NOT NULL,
  description text,
  PRIMARY KEY (tool_id, locale)
);
CREATE TABLE tool_usage_daily (
  tool_id smallint NOT NULL REFERENCES tools ON DELETE CASCADE,
  day date NOT NULL,
  run_count bigint NOT NULL DEFAULT 0 CHECK (run_count >= 0),
  PRIMARY KEY (tool_id, day)
);
CREATE TABLE user_favorites (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  tool_id smallint NOT NULL REFERENCES tools ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tool_id)
);
CREATE TABLE user_recent_tools (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  tool_id smallint NOT NULL REFERENCES tools ON DELETE CASCADE,
  used_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tool_id)
);

CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE team_members (
  team_id uuid NOT NULL REFERENCES teams ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  membership_role text NOT NULL CHECK (membership_role IN ('member', 'admin')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, user_id)
);
CREATE TABLE team_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams ON DELETE CASCADE,
  invited_email text NOT NULL CHECK (char_length(invited_email) BETWEEN 3 AND 320),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) > 0),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE TABLE templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users ON DELETE CASCADE,
  team_id uuid REFERENCES teams ON DELETE CASCADE,
  tool_id smallint NOT NULL REFERENCES tools,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  settings jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(user_id, team_id) = 1),
  CHECK (jsonb_typeof(settings) = 'object' AND octet_length(settings::text) <= 65536)
);
CREATE TABLE workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users ON DELETE CASCADE,
  team_id uuid REFERENCES teams ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(user_id, team_id) = 1)
);
CREATE TABLE workflow_steps (
  workflow_id uuid NOT NULL REFERENCES workflows ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position BETWEEN 1 AND 50),
  tool_id smallint NOT NULL REFERENCES tools,
  settings jsonb NOT NULL DEFAULT '{}',
  PRIMARY KEY (workflow_id, position),
  CHECK (jsonb_typeof(settings) = 'object' AND octet_length(settings::text) <= 65536)
);
CREATE TABLE workflow_versions (
  workflow_id uuid NOT NULL REFERENCES workflows ON DELETE CASCADE,
  version integer NOT NULL CHECK (version > 0),
  definition jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workflow_id, version),
  CHECK (jsonb_typeof(definition) = 'array' AND octet_length(definition::text) <= 1048576)
);

CREATE TABLE subscription_plans (
  code text PRIMARY KEY CHECK (code ~ '^[a-z]+$'),
  label text NOT NULL,
  price_minor bigint NOT NULL CHECK (price_minor >= 0),
  currency text NOT NULL DEFAULT 'VND' CHECK (currency ~ '^[A-Z]{3}$'),
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE plan_features (
  plan_code text NOT NULL REFERENCES subscription_plans ON DELETE CASCADE,
  feature text NOT NULL CHECK (feature ~ '^[a-z]+([._][a-z]+)*$'),
  PRIMARY KEY (plan_code, feature)
);
CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users ON DELETE CASCADE,
  team_id uuid REFERENCES teams ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES subscription_plans,
  state text NOT NULL CHECK (state IN ('pending','trialing','active','past_due','canceled','expired')),
  provider text,
  provider_reference text,
  valid_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_reference),
  CHECK (num_nonnulls(user_id, team_id) = 1),
  CHECK ((provider IS NULL) = (provider_reference IS NULL)),
  CHECK (state NOT IN ('trialing', 'active') OR valid_until IS NOT NULL)
);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid REFERENCES subscriptions ON DELETE SET NULL,
  provider text NOT NULL,
  provider_reference text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  state text NOT NULL CHECK (state IN ('pending','paid','failed','refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_reference)
);
CREATE TABLE payment_events (
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  payment_id uuid REFERENCES payments ON DELETE SET NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users ON DELETE SET NULL,
  tool_id smallint REFERENCES tools ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('feedback','feature','bug','contact')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 160),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 10000),
  state text NOT NULL DEFAULT 'new' CHECK (state IN ('new','reviewing','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE system_settings (
  key text PRIMARY KEY CHECK (key ~ '^[a-z]+([._][a-z]+)*$'),
  value jsonb NOT NULL CHECK (octet_length(value::text) <= 65536),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE feature_flags (
  code text PRIMARY KEY CHECK (code ~ '^[a-z]+([._][a-z]+)*$'),
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES users ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
