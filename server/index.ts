import { serve } from '@hono/node-server';
import { createApp } from './app.js';

const app = createApp();
const port = Number.parseInt(process.env.PORT ?? '3001', 10);

console.log(`RehabMed API server listening on http://127.0.0.1:${port}`);
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' });
