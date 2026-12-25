import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        mistu: resolve(__dirname, 'mistu/index.html')
      }
    }
  },
  plugins: [
    {
      name: 'mistu-subpath-redirect',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/mistu') {
            res.writeHead(302, { Location: '/mistu/' });
            res.end();
            return;
          }
          next();
        });
      }
    }
  ],
  server: {
    port: 5173,
    headers: {
      'Cache-Control': 'no-store'
    }
  }
});
