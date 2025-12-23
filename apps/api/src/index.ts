import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { parseRoute } from './routes/parse.js';
import { transformRoute } from './routes/transform.js';
import { subscribeRoute } from './routes/subscribe.js';
import { mcpRoute } from './routes/mcp.js';
import { rateLimit } from './middleware/rateLimit.js';

type Bindings = {
  ENVIRONMENT: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// Middleware
app.use('*', logger());
app.use('*', prettyJSON());
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate limiting for API routes
app.use('/api/*', rateLimit({ limit: 100, windowMs: 60 * 1000 }));

// Health check
app.get('/', (c) => {
  return c.json({
    name: 'FeedFlow API',
    version: '0.1.0',
    status: 'ok',
    endpoints: {
      parse: 'POST /api/parse',
      transform: 'POST /api/transform',
      subscribe: 'POST /api/subscribe',
      mcp: 'GET /api/mcp',
    },
  });
});

app.get('/health', (c) => c.json({ status: 'ok' }));

// Routes
app.route('/api', parseRoute);
app.route('/api', transformRoute);
app.route('/api', subscribeRoute);
app.route('/api', mcpRoute);

// Error handling
app.onError((err, c) => {
  console.error('Error:', err);
  return c.json(
    {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err.message || 'An unexpected error occurred',
      },
    },
    500
  );
});

// 404 handler
app.notFound((c) => {
  return c.json(
    {
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested endpoint does not exist',
      },
    },
    404
  );
});

export default app;
