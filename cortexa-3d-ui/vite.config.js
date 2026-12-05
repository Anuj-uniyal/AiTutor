import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TUTOR_ROOT = path.resolve(__dirname, '../binary-search-socratic-tutor');

/**
 * Serves /api/start, /api/turn, and /api/solution in-process during Vite dev
 * using the existing Binary Search Socratic Tutor serverless handlers (avoids proxy socket issues).
 */
function tutorApiPlugin() {
  return {
    name: 'cortexa-tutor-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        if (!pathname.startsWith('/api/')) {
          return next();
        }
        try {
          const { loadLocalEnv } = await import(path.join(TUTOR_ROOT, 'src/server.js'));
          loadLocalEnv(path.join(TUTOR_ROOT, '.env'));

          if (pathname === '/api/start') {
            const { default: startHandler } = await import(path.join(TUTOR_ROOT, 'api/start.js'));
            await startHandler(req, res);
            return;
          }
          if (pathname === '/api/turn') {
            const { default: turnHandler } = await import(path.join(TUTOR_ROOT, 'api/turn.js'));
            await turnHandler(req, res);
            return;
          }
          if (pathname === '/api/solution') {
            const { default: solutionHandler } = await import(path.join(TUTOR_ROOT, 'api/solution.js'));
            await solutionHandler(req, res);
            return;
          }
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Unknown API route', code: 'NOT_FOUND' }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || 'Tutor API error', code: 'INTERNAL_ERROR' }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tutorApiPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      }
    }
  }
});
