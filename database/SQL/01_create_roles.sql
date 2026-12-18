-- Run as an administrator allowed to create roles. Login credentials are configured separately.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'devtoolbox_app') THEN
    CREATE ROLE devtoolbox_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (
    SELECT FROM pg_roles WHERE rolname = 'devtoolbox_app' AND
    (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
  ) THEN
    RAISE EXCEPTION 'Existing devtoolbox_app role has unexpected privileges';
  END IF;
  IF EXISTS (
    SELECT FROM pg_auth_members membership
    JOIN pg_roles member ON member.oid = membership.member
    WHERE member.rolname = 'devtoolbox_app'
  ) THEN
    RAISE EXCEPTION 'Existing devtoolbox_app role must not inherit another role';
  END IF;
END $$;
