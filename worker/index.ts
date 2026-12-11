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
      // Second test: developer credentials only (no member login), to tell the two apart
      const devOnly = new URL('https://api.screenscraper.fr/api2/systemesListe.php')
      devOnly.search = new URLSearchParams({ devid: env.SS_DEVID!, devpassword: env.SS_DEVPASSWORD!, softname: 'MDPALArchive', output: 'json' }).toString()
      const dres = await fetch(devOnly)
      const devCheck = { status: dres.status, message: dres.ok ? 'developer credentials OK' : (await dres.text()).slice(0, 120) }
      const lengths = { SS_USER: env.SS_USER!.length, SS_PASSWORD: env.SS_PASSWORD!.length, userHasSpaces: /\s/.test(env.SS_USER!), passwordHasEdgeSpaces: env.SS_PASSWORD!.trim() !== env.SS_PASSWORD }
      try {
        const u = JSON.parse(text).response.ssuser
        return json({ ok: true, user: u.id, maxThreads: u.maxthreads, requestsToday: u.requeststoday, maxRequestsPerDay: u.maxrequestsperday })
      } catch {
        return json({ ok: false, status: res.status, message: text.slice(0, 200), devCheck, lengths }, 502)
      }
    }

    // Looks up one game on ScreenScraper (Mega Drive = system 1), with or without the member login.
    if (url.pathname === '/api/screenscraper/game') {
      const api = new URL('https://api.screenscraper.fr/api2/jeuInfos.php')
      const p: Record<string, string> = { devid: env.SS_DEVID!, devpassword: env.SS_DEVPASSWORD!, softname: 'MDPALArchive', output: 'json',
        systemeid: '1', romtype: 'rom', romnom: (url.searchParams.get('name') || 'Streets of Rage 2') + ' (Europe).md' }
      if (url.searchParams.get('member') === '1') { p.ssid = env.SS_USER!; p.sspassword = env.SS_PASSWORD! }
      api.search = new URLSearchParams(p).toString()
      const res = await fetch(api)
      const text = await res.text()
      try {
        const r = JSON.parse(text).response
        const g = r.jeu
        const en = (arr: any[] | undefined) => arr?.find((x) => x.langue === 'en')?.text ?? arr?.[0]?.text
        return json({ ok: true, quota: r.ssuser ?? null, id: g.id, name: g.noms?.find((n: any) => n.region === 'eu')?.text ?? g.noms?.[0]?.text,
          players: g.joueurs?.text, publisher: g.editeur?.text, developer: g.developpeur?.text, synopsis: en(g.synopsis)?.slice(0, 300),
          mediaTypes: [...new Set((g.medias ?? []).map((m: any) => m.type))] })
      } catch {
        return json({ ok: false, status: res.status, message: text.slice(0, 200) }, 502)
      }
    }

    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
