\set ON_ERROR_STOP on
BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('devtoolbox:schema_migrations', 0));
SELECT to_regnamespace('devtoolbox') IS NOT NULL AS schema_exists \gset

\if :schema_exists
  DO $$
  BEGIN
    IF NOT EXISTS (SELECT FROM devtoolbox.schema_migrations WHERE version = 1) THEN
      RAISE EXCEPTION 'Schema already exists without migration 1. Investigate before retrying.';
    END IF;
  END $$;
\else
  \ir ../SQL/01_create_roles.sql
  \ir ../SQL/02_create_schema.sql
  \ir ../SQL/03_create_tables.sql
  \ir ../SQL/04_create_constraints.sql
  \ir ../SQL/05_create_indexes.sql
  \ir ../SQL/07_create_functions.sql
  \ir ../SQL/08_create_triggers.sql
  \ir ../SQL/09_seed_master_data.sql
  \ir ../SQL/10_grant_permissions.sql

  INSERT INTO schema_migrations (version, description) VALUES (1, 'Initial schema, permissions and catalog');
\endif
COMMIT;
