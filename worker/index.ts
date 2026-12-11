interface Env {
  ASSETS: Fetcher
  DB: D1Database
  SS_DEVID?: string
  SS_DEVPASSWORD?: string
  SS_USER?: string
  SS_PASSWORD?: string
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 2), { status, headers: { 'content-type': 'application/json' } })

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/health') {
      const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM collection').first<{ n: number }>()
      return json({ ok: true, owned: row?.n ?? 0 })
    }

    // Checks the ScreenScraper secrets work, without ever returning them.
    if (url.pathname === '/api/screenscraper/check') {
      const missing = ['SS_DEVID', 'SS_DEVPASSWORD', 'SS_USER', 'SS_PASSWORD'].filter((k) => !env[k as keyof Env])
      if (missing.length) return json({ ok: false, missing }, 500)
      const api = new URL('https://api.screenscraper.fr/api2/ssuserInfos.php')
      api.search = new URLSearchParams({
        devid: env.SS_DEVID!, devpassword: env.SS_DEVPASSWORD!, softname: 'MDPALArchive', output: 'json',
        ssid: env.SS_USER!, sspassword: env.SS_PASSWORD!,
      }).toString()
      const res = await fetch(api)
      const text = await res.text()
      try {
        const u = JSON.parse(text).response.ssuser
        return json({ ok: true, user: u.id, maxThreads: u.maxthreads, requestsToday: u.requeststoday, maxRequestsPerDay: u.maxrequestsperday })
      } catch {
        return json({ ok: false, status: res.status, message: text.slice(0, 200) }, 502)
      }
    }

    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
