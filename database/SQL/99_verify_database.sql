\set ON_ERROR_STOP on
SET search_path TO devtoolbox, pg_catalog;

DO $$
BEGIN
  IF current_setting('server_encoding') <> 'UTF8' THEN
    RAISE EXCEPTION 'Database encoding must be UTF8';
  END IF;
  IF NOT EXISTS (SELECT FROM schema_migrations WHERE version = 1) THEN
    RAISE EXCEPTION 'Migration 1 missing';
  END IF;
  IF (SELECT count(*) FROM tool_categories WHERE id BETWEEN 1 AND 15) <> 15 OR
     (SELECT count(*) FROM tools WHERE id BETWEEN 1 AND 245) <> 245 OR
     (SELECT count(*) FROM tool_translations WHERE locale='en' AND tool_id BETWEEN 1 AND 245) <> 245 OR
     (SELECT count(*) FROM roles WHERE code IN ('GUEST','USER','PRO_USER','TEAM_MEMBER','TEAM_ADMIN','ADMIN','SUPER_ADMIN')) <> 7 OR
     (SELECT count(*) FROM subscription_plans WHERE code IN ('free','pro','team')) <> 3 THEN
    RAISE EXCEPTION 'Required master data missing';
  END IF;
  IF NOT has_schema_privilege('devtoolbox_app', 'devtoolbox', 'USAGE') OR
     has_schema_privilege('devtoolbox_app', 'devtoolbox', 'CREATE') OR
     has_table_privilege('devtoolbox_app', 'devtoolbox.user_roles', 'UPDATE') OR
     has_table_privilege('devtoolbox_app', 'devtoolbox.audit_logs', 'DELETE') OR
     has_column_privilege('devtoolbox_app', 'devtoolbox.tools', 'slug', 'UPDATE') THEN
    RAISE EXCEPTION 'Application role privileges do not match policy';
  END IF;
END $$;

SELECT version, description, applied_at FROM schema_migrations ORDER BY version;
SELECT (SELECT count(*) FROM tools) AS tools,
       (SELECT count(*) FROM tool_categories) AS categories,
       (SELECT count(*) FROM tool_translations) AS tool_translations,
       (SELECT count(*) FROM information_schema.tables WHERE table_schema='devtoolbox' AND table_type='BASE TABLE') AS tables;
