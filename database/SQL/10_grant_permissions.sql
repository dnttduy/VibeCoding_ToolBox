GRANT USAGE ON SCHEMA devtoolbox TO devtoolbox_app;
GRANT SELECT ON
  schema_migrations, roles, permissions, role_permissions, tool_categories,
  tool_category_translations, tools, tool_translations, subscription_plans, plan_features,
  subscriptions, payments, system_settings, feature_flags
TO devtoolbox_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  users, sessions, account_tokens, user_preferences, user_consents, user_favorites, user_recent_tools,
  teams, team_members, team_invitations, templates, workflows, workflow_steps, workflow_versions
TO devtoolbox_app;
GRANT SELECT, INSERT ON feedback TO devtoolbox_app;
GRANT SELECT, INSERT, UPDATE ON tool_usage_daily TO devtoolbox_app;
GRANT INSERT ON audit_logs TO devtoolbox_app;
-- Initial role assignments are append-only via the service. Grant privileged roles out of band.
GRANT SELECT ON user_roles TO devtoolbox_app;
GRANT UPDATE (enabled) ON tools, feature_flags TO devtoolbox_app;
