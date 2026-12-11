/**
 * Azure Functions entry point. Each route forwards to the shared handlers in ../lib/handlers.js.
 * Azure Static Web Apps serves these under /api/... automatically.
 */
import { app } from '@azure/functions';
import { handle } from '../lib/handlers.js';
import { getStore } from '../lib/store.js';

const ROUTES = [
  ['signup', ['POST']],
  ['login', ['POST']],
  ['username', ['GET']],
  ['me', ['GET', 'PATCH']],
  ['progress', ['PUT']],
];

for (const [route, methods] of ROUTES) {
  app.http(route, {
    route,
    methods,
    authLevel: 'anonymous',
    handler: async (request) => {
      let body = null;
      if (request.method !== 'GET') {
        try {
          body = await request.json();
        } catch {
          body = null;
        }
      }
      const store = await getStore();
      const result = await handle(
        {
          route,
          method: request.method,
          body,
          token: request.headers.get('x-mathhub-token'),
          query: Object.fromEntries(request.query.entries()),
        },
        store,
      );
      return { status: result.status, jsonBody: result.body, headers: { 'Cache-Control': 'no-store' } };
    },
  });
}
