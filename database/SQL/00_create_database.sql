\set ON_ERROR_STOP on
-- Run as the PostgreSQL bootstrap administrator, connected to postgres.
-- Set -v db_name=... for a non-default database name.
\if :{?db_name}
\else
\set db_name devtoolbox
\endif
SELECT format('CREATE DATABASE %I ENCODING %L TEMPLATE template0', :'db_name', 'UTF8')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name') \gexec
SELECT format('ALTER DATABASE %I SET timezone TO %L', :'db_name', 'UTC') \gexec
