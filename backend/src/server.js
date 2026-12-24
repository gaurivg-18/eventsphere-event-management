import app from './app.js';
import { assertServerConfig, env } from './config/env.js';
import { closePool } from './db/pool.js';

try {
  assertServerConfig();
} catch (error) {
  console.error(`[EventSphere API] ${error.message}`);
  process.exit(1);
}

const server = app.listen(env.port, '127.0.0.1', () => {
  console.log(`EventSphere API running at http://127.0.0.1:${env.port} (${env.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`\n${signal} received. Closing server...`);
  server.close(() => {
    closePool()
      .catch(() => {})
      .finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
