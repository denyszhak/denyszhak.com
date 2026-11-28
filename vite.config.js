import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { routeMetadata, siteUrl } from './src/siteMetadata.js'

const servePrerenderedRoutes = () => ({
  name: 'serve-prerendered-routes',
  configurePreviewServer(server) {
    const prerenderedPaths = new Set(
      routeMetadata
        .map((route) => route.path)
        .filter((routePath) => routePath !== '/'),
    )

    server.middlewares.use((request, _response, next) => {
      if (!request.url) return next()

      const url = new URL(request.url, 'http://localhost')
      const pathname = url.pathname.replace(/\/$/, '')
      if (prerenderedPaths.has(pathname)) {
        request.url = `${pathname}/index.html${url.search}`
      }

      next()
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), servePrerenderedRoutes()],
  server: {
    proxy: {
      // `npm run dev` has no serverless functions, so read the real view and
      // like counts from the live site. Only reads go through: views and likes
      // sent from local development get a 404 and never reach the real stats.
      '/api/stats': {
        target: siteUrl,
        changeOrigin: true,
        bypass: (request) => (request.method === 'GET' ? undefined : false),
      },
    },
  },
})
