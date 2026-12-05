/**
 * Requirements: R1, R10, S7
 * Tiny local Node HTTP server for `npm start`, serving /api/* serverless handlers and /public static assets.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import startHandler from '../api/start.js';
import turnHandler from '../api/turn.js';
import solutionHandler from '../api/solution.js';
import { SECURITY_HEADERS, sendJson } from './api/pipeline.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
});

/**
 * Loads key=value pairs from .env into process.env if not already defined.
 * @param {string} [envPath]
 */
export function loadLocalEnv(envPath = path.join(ROOT_DIR, '.env')) {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

/**
 * Serves static files from /public with security headers and path-traversal protection.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];
  const relative = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, relative);

  if (
    path.basename(resolved).startsWith('.') ||
    (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== path.join(PUBLIC_DIR, 'index.html'))
  ) {
    sendJson(res, 403, { error: 'Forbidden', code: 'FORBIDDEN' });
    return;
  }

  if (!fs.existsSync(resolved)) {
    sendJson(res, 404, { error: 'Not found', code: 'NOT_FOUND' });
    return;
  }

  const realPublic = fs.realpathSync(PUBLIC_DIR);
  const realTarget = fs.realpathSync(resolved);
  if (!realTarget.startsWith(realPublic + path.sep) && realTarget !== path.join(realPublic, 'index.html')) {
    sendJson(res, 403, { error: 'Forbidden', code: 'FORBIDDEN' });
    return;
  }

  if (fs.statSync(realTarget).isDirectory()) {
    sendJson(res, 404, { error: 'Not found', code: 'NOT_FOUND' });
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(k, v);
  }
  res.setHeader('Content-Type', contentType);
  res.statusCode = 200;

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(resolved).pipe(res);
}

/**
 * Creates the local Node HTTP server wrapping the /api handlers and /public files.
 * @param {{ provider?: object, secret?: string }} [deps]
 * @returns {import('node:http').Server}
 */
export function createAppServer(deps = {}) {
  return http.createServer(async (req, res) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/api/start') {
      await startHandler(req, res, deps);
      return;
    }
    if (pathname === '/api/turn') {
      await turnHandler(req, res, deps);
      return;
    }
    if (pathname === '/api/solution') {
      await solutionHandler(req, res, deps);
      return;
    }
    serveStatic(req, res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  loadLocalEnv();
  const port = Number(process.env.PORT || 3000);
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`Binary Search Socratic Tutor listening at http://localhost:${port}`);
  });
}
