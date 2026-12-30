// Moju Sanchaya on moju.sanchaya.net. The game pages live in docs/ on this repository's GitHub Pages and are passed through from there,
// so every push to main shows up here; the other fun names (aata, padaata, ...) redirect to moju.sanchaya.net.
//   GET  /api/config        {turnstile: site key} so the pages know the service is here
//   POST /api/round         {game, player, round: {at, items: [{w, real, tag, fix?}]}, token}: one round, after Turnstile
//   POST /api/play          {game, player}: one finished round of any game, for the stats
//   GET  /api/stats         plays, today's plays and players for each game, and the word-list rounds
//   GET  /api/answers?after=ID   rounds as a wordcheck.py answers file; open, as rounds carry only a random browser id
//        (set the EXPORT_TOKEN secret to require Authorization: Bearer EXPORT_TOKEN)
const MAIN = 'moju.sanchaya.net';
const LICENCE = 'CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/): released to build an open Kannada corpus';
export const GAMES = ['pada'];  // games whose rounds feed the word lists (ಪದದ ಬಗೆ sends its rounds as pada)
export const PLAYS = ['pada', 'bage', 'jodane', 'ottu', 'sarapali'];
const PLAYER = /^[a-z0-9]{6,32}$/;
const FIX = /^[\u0C80-\u0CFF\u200C\u200D]{1,40}( [\u0C80-\u0CFF\u200C\u200D]{1,40}){0,2}$/;  // the right word for a misread one
const TAGS = ['', 'noun', 'name', 'pronoun', 'verb', 'adjective', 'adverb', 'other', 'unsure'];
const REAL = ['yes', 'no', 'unsure'];
let checks = null, checksAt = 0;

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });

async function loadChecks(env) {  // the check words, kept here so a page can't claim a round it got wrong was right
  if (!checks || Date.now() - checksAt > 36e5) {
    const d = await (await fetch(env.WORDS_URL)).json();
    checks = { real: new Set(d.real), fake: new Set(d.fake) }; checksAt = Date.now();
  }
  return checks;
}

// a round as the page sends it, or null if anything in it is off
export function clean(b) {
  if (!b || !GAMES.includes(b.game) || !PLAYER.test(b.player ?? '')) return null;
  const items = b.round?.items;
  if (!Array.isArray(items) || !items.length || items.length > 10) return null;
  const out = [];
  for (const i of items) {
    if (typeof i?.w !== 'string' || !/^[\u0C80-\u0CFF\u200C\u200D]{1,40}$/.test(i.w) || !REAL.includes(i.real) || !TAGS.includes(i.tag ?? '')) return null;
    const fix = typeof i.fix === 'string' ? i.fix.trim() : '';
    out.push({ w: i.w, real: i.real, tag: i.real === 'yes' ? i.tag ?? '' : '', ...(i.real === 'no' && FIX.test(fix) && fix !== i.w ? { fix } : {}) });
  }
  return out;
}

export const judge = (items, c) => {
  const k = items.filter(i => c.real.has(i.w) || c.fake.has(i.w));
  return k.length >= 2 && k.every(i => i.real === (c.real.has(i.w) ? 'yes' : 'no'));
};

async function human(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;  // shortcut: no secret set means no check; set one before sharing the address
  const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', token || ''); if (ip) f.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f });
  return (await r.json()).success === true;
}

async function page(url, env) {  // a game page, passed through from GitHub Pages
  const r = await fetch(env.PAGES_URL + url.pathname + url.search, { cf: { cacheTtl: 300, cacheEverything: true } });
  const out = new Response(r.body, r), loc = r.headers.get('Location');
  if (loc?.startsWith(env.PAGES_URL)) out.headers.set('Location', loc.slice(env.PAGES_URL.length) || '/');
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== MAIN && url.hostname.endsWith('.sanchaya.net'))
      return Response.redirect('https://' + MAIN + url.pathname + url.search, 301);
    if (!url.pathname.startsWith('/api/')) return page(url, env);
    if (url.pathname === '/api/config') return json({ turnstile: env.TURNSTILE_SITEKEY || '' });
    if (url.pathname === '/api/round' && request.method === 'POST') {
      const b = await request.json().catch(() => null), items = clean(b);
      if (!items) return json({ error: 'bad round' }, 400);
      if (!(await human(env, b.token, request.headers.get('CF-Connecting-IP')))) return json({ error: 'check failed' }, 403);
      const ok = judge(items, await loadChecks(env));
      await env.DB.prepare('INSERT INTO rounds (game, player, at, ok, items) VALUES (?, ?, ?, ?, ?)')
        .bind(b.game, b.player, new Date().toISOString(), ok ? 1 : 0, JSON.stringify(items)).run();
      return json({ ok });
    }
    if (url.pathname === '/api/play' && request.method === 'POST') {
      // shortcut: no bot check, so the counts can be pushed up; capped per browser per day; add Turnstile if they get gamed
      const b = await request.json().catch(() => null);
      if (!PLAYS.includes(b?.game) || !PLAYER.test(b?.player ?? '')) return json({ error: 'bad play' }, 400);
      await env.DB.prepare('INSERT INTO plays (day, game, player, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, game, player) DO UPDATE SET n = MIN(n + 1, 200)')
        .bind(new Date().toISOString().slice(0, 10), b.game, b.player).run();
      return json({ ok: true });
    }
    if (url.pathname === '/api/stats') {
      const today = new Date().toISOString().slice(0, 10);
      const [p, t, r] = await env.DB.batch([
        env.DB.prepare('SELECT game, SUM(n) AS plays, SUM(CASE WHEN day = ? THEN n ELSE 0 END) AS today, COUNT(DISTINCT player) AS players, MIN(day) AS since FROM plays GROUP BY game').bind(today),
        env.DB.prepare('SELECT COUNT(DISTINCT player) AS players FROM plays'),
        env.DB.prepare('SELECT COUNT(*) AS rounds, COALESCE(SUM(ok), 0) AS counted, COUNT(DISTINCT player) AS players FROM rounds')]);
      return new Response(JSON.stringify({ today, games: PLAYS.map(g => ({ game: g, plays: 0, today: 0, players: 0, ...p.results.find(x => x.game === g) })),
        players: t.results[0]?.players ?? 0, wordlists: r.results[0] }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=60' } });
    }
    if (url.pathname === '/api/answers') {
      if (env.EXPORT_TOKEN && request.headers.get('Authorization') !== 'Bearer ' + env.EXPORT_TOKEN) return json({ error: 'not allowed' }, 401);
      const after = Number(url.searchParams.get('after') || 0), game = url.searchParams.get('game') || 'pada';
      const { results } = await env.DB.prepare('SELECT id, player, at, items FROM rounds WHERE game = ? AND id > ? ORDER BY id LIMIT 50000')
        .bind(game, after).all();
      return json({ format: 'kannada-word-check answers 1', licence: LICENCE, player: 'moju', last: results.at(-1)?.id ?? after,
                    rounds: results.map(r => ({ player: r.player, at: r.at, items: JSON.parse(r.items) })) });
    }
    return json({ error: 'not found' }, 404);
  },
};
