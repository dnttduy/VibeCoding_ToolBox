INSERT INTO roles (code, label) VALUES
  ('GUEST', 'Guest'), ('USER', 'User'), ('PRO_USER', 'Pro user'),
  ('TEAM_MEMBER', 'Team member'), ('TEAM_ADMIN', 'Team administrator'),
  ('ADMIN', 'Administrator'), ('SUPER_ADMIN', 'Super administrator');

INSERT INTO permissions (code, label) VALUES
  ('admin.read', 'Read the admin dashboard'),
  ('admin.tools.write', 'Control tool availability'),
  ('admin.flags.write', 'Control feature flags');

INSERT INTO role_permissions (role_code, permission_code)
SELECT roles.code, permissions.code FROM roles CROSS JOIN permissions
WHERE roles.code IN ('ADMIN', 'SUPER_ADMIN');

INSERT INTO subscription_plans (code, label, price_minor, currency) VALUES
  ('free', 'Free', 0, 'VND'), ('pro', 'Pro', 49000, 'VND'), ('team', 'Team', 199000, 'VND');

INSERT INTO plan_features (plan_code, feature) VALUES
  ('free', 'tools.basic'), ('free', 'favorites.local'),
  ('pro', 'tools.basic'), ('pro', 'favorites.sync'), ('pro', 'batch.process'),
  ('pro', 'pipeline.save'), ('pro', 'ads.disable'),
  ('team', 'tools.basic'), ('team', 'favorites.sync'), ('team', 'batch.process'),
  ('team', 'pipeline.save'), ('team', 'ads.disable'), ('team', 'workspace.share'),
  ('team', 'members.manage');

INSERT INTO feature_flags (code, enabled) VALUES
  ('advertising.enabled', false), ('ai.enabled', false), ('payment.enabled', false);

INSERT INTO system_settings (key, value) VALUES
  ('platform.locale', '"vi"'), ('platform.currency', '"VND"'), ('privacy.input.retention', '0');
