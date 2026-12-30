/** The page and its two addresses. Only this PC, and only this page, may use them: it can publish. */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)));
const FONTS = {
  '/fonts/b612-400.woff2': '../../node_modules/@fontsource/b612/files/b612-latin-400-normal.woff2',
  '/fonts/b612-700.woff2': '../../node_modules/@fontsource/b612/files/b612-latin-700-normal.woff2',
  '/fonts/big-shoulders-800.woff2': '../../node_modules/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-800-normal.woff2',
};
const MAX_BODY = 10_000;

const lastText = (iso) => (iso ? `Last published ${new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).replace(/^(\w+), /, '$1, ')}.` : '');

export function createServer(runner) {
  return http.createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
      res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    try {
      const port = req.socket.localPort, hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
      if (!hosts.includes(req.headers.host)) return send(403, {});
      if (req.method === 'GET') {
        if (req.url === '/') return send(200, file('../page.html'), 'text/html; charset=utf-8');
        if (Object.hasOwn(FONTS, req.url)) return send(200, file(FONTS[req.url]), 'font/woff2');
        if (req.url === '/api/state') {
          const s = runner.state();
          return send(200, { view: runner.view(), autoPublish: s.autoPublish, last: lastText(s.lastPublished),
            schedules: s.schedules.map(({ id, days, times, on }) => ({ id, days, times, on })) });
        }
        if (req.url === '/api/runs') return send(200, await runner.runs());
        const added = req.url.startsWith('/api/runs/') ? await runner.added(req.url.slice(10)) : null;
        return added ? send(200, added) : send(404, {});
      }
      if (req.method !== 'POST' || req.url !== '/api/act') return send(404, {});
      if (!hosts.some((h) => req.headers.origin === `http://${h}`)) return send(403, {});
      if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return send(415, {});
      let text = '';
      for await (const c of req) { text += c; if (text.length > MAX_BODY) return send(413, {}); }
      let body;
      try { body = JSON.parse(text); } catch { return send(400, {}); }
      if (!body || typeof body !== 'object') return send(400, {});
      return send(200, await runner.act(body.action, body));
    } catch (err) {
      console.error(err);
      if (!res.headersSent) send(500, { ok: false, message: 'Something went wrong. See the scheduler window.' });
    }
  });
}
