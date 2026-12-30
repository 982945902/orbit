import { snapshot } from './observer';

const host = '127.0.0.1:48731';
const build = await Bun.build({
  entrypoints: [import.meta.dir + '/main.ts'],
  target: 'browser',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
if (!build.success) throw new AggregateError(build.logs, 'Orbit build failed');
const files: Record<string, Blob> = {
  '/': Bun.file(import.meta.dir + '/index.html'),
  '/orbit.css': Bun.file(import.meta.dir + '/orbit.css'),
  '/main.js': build.outputs[0],
};
const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};
Bun.serve({
  hostname: '127.0.0.1',
  port: 48731,
  async fetch(req) {
    if (req.headers.get('host') !== host || req.method !== 'GET') return new Response(null, { status: 403 });
    const path = new URL(req.url).pathname;
    if (path === '/snapshot') {
      if (
        req.headers.get('x-orbit') !== '1' ||
        (req.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin'
      ) {
        return new Response(null, { status: 403 });
      }
      return Response.json(await snapshot(), { headers });
    }
    const file = files[path];
    return file ? new Response(file, { headers }) : new Response(null, { status: 404 });
  },
});
console.log(`Orbit · http://${host}/`);
