import { loadEnv, type Plugin } from 'vite';

/** Runs the functions in api/ inside `npm run dev`. On Vercel they run on their own. */
export const devApi = (): Plugin => ({
  name: 'dev-api',
  apply: 'serve',
  configureServer(server) {
    const env = loadEnv(server.config.mode, server.config.root, '');
    for (const key of ['DATABASE_URL', 'ADMIN_PASSWORD', 'GOOGLE_CLIENT_ID']) process.env[key] ??= env[key] ?? '';

    server.middlewares.use(async (req, res, next) => {
      const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
      if (!/^\/api\/[a-z/]+$/.test(url.pathname)) return next();

      try {
        const functions = await server.ssrLoadModule(`${url.pathname}.ts`);
        const handler = functions[req.method ?? 'GET'];
        if (!handler) {
          res.statusCode = 405;
          return res.end();
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk);

        const response: Response = await handler(
          new Request(url, {
            method: req.method,
            headers: Object.entries(req.headers).map(([key, value]): [string, string] => [key, String(value)]),
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          }),
        );
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        next(error);
      }
    });
  },
});
