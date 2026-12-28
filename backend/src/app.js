import express from 'express';
import { env } from './config/env.js';
import { query } from './db/pool.js';
import authRoutes from './routes/auth.js';
import organizerRoutes from './routes/organizer.js';
import organizerEventsRoutes from './routes/organizerEvents.js';
import eventsRoutes from './routes/events.js';
import registrationRoutes from './routes/registrations.js';
import userRoutes from './routes/users.js';
import adminRoutes from './routes/admin.js';
import { uploadsRoot } from './lib/uploads.js';

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Small CORS allow-list for the configured frontend origin.
// In development the Vite proxy makes this unnecessary, but it helps
// when VITE_API_URL points straight at this server.
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && origin === env.clientOrigin) {
    res.setHeader('Access-Control-Allow-Origin', env.clientOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
  }

  return next();
});

// Service info
app.get('/', (req, res) => {
  res.json({
    name: 'EventSphere API',
    stage: 'admin',
    status: 'ok',
  });
});

// Health check used by the frontend status pill and uptime monitors
app.get('/api/health', async (req, res) => {
  let database = 'down';

  try {
    await query('SELECT 1');
    database = 'up';
  } catch {
    database = 'down';
  }

  res.json({
    status: 'ok',
    service: 'eventsphere-backend',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Uploaded event images. Only the uploads folder is exposed, never other
// backend folders. If the folder does not exist yet, static() calls next()
// and the request falls through to the JSON 404 handler.
app.use(
  '/uploads',
  express.static(uploadsRoot, {
    index: false,
    dotfiles: 'deny',
    redirect: false,
    fallthrough: true,
    maxAge: '7d',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/organizer/events', organizerEventsRoutes);
app.use('/api/organizer', organizerRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/events', registrationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler. Log only the message, never request bodies or tokens.
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  if (['ECONNREFUSED', '28P01', '3D000', '57P01', '57P03'].includes(err?.code)) {
    console.error('[EventSphere API] Database unavailable:', err.code);
    return res.status(503).json({ error: 'The database is not available. Try again later.' });
  }

  console.error('[EventSphere API] Unhandled error:', err?.message || 'unknown error');
  return res.status(500).json({ error: 'Internal server error' });
});

export default app;
