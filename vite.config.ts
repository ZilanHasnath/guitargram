import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

function siteUrl(): string {
  const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env
  const url = SITE_URL ?? (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : '')
  return url.replace(/\/+$/, '')
}

function seo(url: string): Plugin {
  return {
    name: 'seo',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url),
    generateBundle() {
      const sitemap = url ? `Sitemap: ${url}/sitemap.xml\n` : ''
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n${sitemap}` })
      if (!url) return

      const pages = ['/', '/play/'].map((path) => `<url><loc>${url}${path}</loc></url>`).join('')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages}</urlset>`,
      })
    },
  }
}

const page = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [seo(siteUrl())],
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    rolldownOptions: {
      input: {
        home: page('./index.html'),
        play: page('./play/index.html'),
      },
    },
  },
})
