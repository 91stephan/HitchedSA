import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Local preview only: Netlify functions do not run under `npm run dev`, so this
// answers the Wedding Builder quick-fill lookup straight from Google using the
// key in .env. It is never part of the production build (apply: 'serve').
function devPlacesLookup(env) {
  return {
    name: 'dev-places-lookup',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/.netlify/functions/places-search', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        let raw = ''
        for await (const chunk of req) raw += chunk
        let body = {}
        try { body = JSON.parse(raw) } catch { /* ignore */ }
        if (body.action !== 'lookup') return next()

        const request = { textQuery: String(body.textQuery || '').slice(0, 200), maxResultCount: 5 }
        if (body.regionCode === 'za') request.regionCode = 'za'
        const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': env.GOOGLE_PLACES_SERVER_KEY || env.VITE_GOOGLE_MAPS_KEY,
            'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri',
          },
          body: JSON.stringify(request),
        })
        const data = await r.json().catch(() => ({}))
        const results = (data.places || []).map((p) => ({
          id: p.id,
          name: p.displayName?.text || '',
          address: p.formattedAddress || '',
          phone: p.nationalPhoneNumber || p.internationalPhoneNumber || '',
          website: p.websiteUri || '',
        }))
        res.setHeader('content-type', 'application/json')
        res.statusCode = r.ok ? 200 : 502
        res.end(JSON.stringify(r.ok ? { results } : { message: `Search is temporarily unavailable (${r.status}).` }))
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), devPlacesLookup(env)],
    server: {
      port: 5173,
      open: true,
    },
  }
})
