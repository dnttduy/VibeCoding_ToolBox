import pg from 'pg';
import { createPlatformServer } from './http.ts';
import { loadConfig } from './config.ts';

const config = loadConfig(process.env);
const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  options: '-c search_path=devtoolbox,pg_catalog -c statement_timeout=5000 -c idle_in_transaction_session_timeout=8000',
  max: 10,
  connectionTimeoutMillis: 3000,
  application_name: 'devtoolbox-platform',
});

pool.on('error', () => console.error('platform_db_idle_connection_failed'));
const server = createPlatformServer(pool, config);
server.on('error', () => {
  console.error('platform_start_failed');
  void pool.end().finally(() => { process.exitCode = 1; });
});
server.listen(config.port, config.host, () => {
  console.log(`DevToolBox Platform listening on ${config.host}:${config.port}`);
});

function shutdown() {
  const timeout = setTimeout(() => process.exit(1), 8000);
  timeout.unref();
  server.close(() => {
    void pool.end().finally(() => clearTimeout(timeout));
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
