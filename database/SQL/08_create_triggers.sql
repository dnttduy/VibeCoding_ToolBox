DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'users', 'user_preferences', 'tools', 'teams', 'templates', 'workflows',
    'subscription_plans', 'subscriptions', 'payments', 'feedback', 'system_settings', 'feature_flags'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER track_update BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      table_name
    );
  END LOOP;
END $$;
