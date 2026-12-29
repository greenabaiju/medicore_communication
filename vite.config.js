import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';

function localVercelApiPlugin() {
  return {
    name: 'local-vercel-api-middleware',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!(k in process.env)) {
          process.env[k] = v;
        }
      }

      const routes = {
        '/api/manage-staff': './api/manage-staff.js',
        '/api/whatsapp-webhook': './api/whatsapp-webhook.js',
        '/api/whatsapp-send': './api/whatsapp-send.js',
        '/api/whatsapp-media': './api/whatsapp-media.js',
        '/api/call-webhook': './api/call-webhook.js',
      };

      server.middlewares.use(async (req, res, next) => {
        const pathname = String(req.url || '').split('?')[0];
        const target = routes[pathname];
        if (!target) return next();

        try {
          const mod = await server.ssrLoadModule(target);
          await mod.default(req, res);
        } catch (err) {
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                ok: false,
                error: err?.message || 'Local API handler error.',
              })
            );
          }
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localVercelApiPlugin()],
});
