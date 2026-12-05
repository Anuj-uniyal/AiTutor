import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TUTOR_ROOT = path.resolve(__dirname, '../binary-search-socratic-tutor');

const API_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
  'Cross-Origin-Opener-Policy': 'same-origin'
};

const PROD_CSP_HEADER =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

/**
 * Attaches security headers to all HTTP responses and routes /api/start, /api/turn,
 * and /api/solution to the guarded serverless handlers during dev and preview.
 */
function createTutorMiddleware(includeProdCsp = false) {
  return async (req, res, next) => {
    for (const [key, val] of Object.entries(API_SECURITY_HEADERS)) {
      res.setHeader(key, val);
    }
    if (includeProdCsp) {
      res.setHeader('Content-Security-Policy', PROD_CSP_HEADER);
    }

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
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Tutor API temporarily unavailable.', code: 'INTERNAL_ERROR' }));
    }
  };
}

function tutorApiPlugin() {
  return {
    name: 'cortexa-tutor-api-middleware',
    configureServer(server) {
      server.middlewares.use(createTutorMiddleware(false));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createTutorMiddleware(true));
    }
  };
}

export default defineConfig({
  plugins: [react(), tutorApiPlugin()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-three': ['three'],
          'vendor-motion': ['gsap', '@gsap/react']
        }
      }
    }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true
      }
    }
  }
});
