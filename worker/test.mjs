// node test.mjs: the service's checks, with a stand-in for the database and the network
import assert from 'node:assert';
import worker, { clean, judge } from './src/index.js';
const rows = [];
const DB = { prepare: sql => ({ bind: (...a) => ({
  run: async () => rows.push({ id: rows.length + 1, game: a[0], player: a[1], at: a[2], ok: a[3], items: a[4] }),
  all: async () => ({ results: rows.filter(r => r.game === a[0] && r.id > a[1]) }) }) }) };
globalThis.fetch = async url => String(url).startsWith('https://pages') ? new Response('page ' + url, { status: 200 }) : ({ json: async () => (String(url).includes('siteverify') ? { success: true } : { real: ['ಮನೆ'], fake: ['ನೆಮ'] }) });
const env = { DB, WORDS_URL: 'x', EXPORT_TOKEN: 't', PAGES_URL: 'https://pages/moju' };
const post = body => worker.fetch(new Request('https://moju.sanchaya.net/api/round', { method: 'POST', body: JSON.stringify(body) }), env);
const good = { game: 'pada', player: 'abc123', round: { items: [{ w: 'ಮನೆ', real: 'yes' }, { w: 'ನೆಮ', real: 'no' }, { w: 'ಇಬ್ಬರ', real: 'yes', tag: 'pronoun' }] } };
assert.deepEqual(await (await post(good)).json(), { ok: true });
const bad = structuredClone(good); bad.round.items[1].real = 'yes';
assert.deepEqual(await (await post(bad)).json(), { ok: false });
assert.equal((await post({ ...good, player: 'x' })).status, 400);
assert.equal((await post({ ...good, round: { items: [{ w: '<script>', real: 'yes' }] } })).status, 400);
assert.equal(clean({ ...good, round: { items: [{ w: 'ಮನೆ', real: 'no', tag: 'noun' }] } })[0].tag, '');
assert.equal(clean({ ...good, round: { items: [{ w: 'ಮನೆ', real: 'no', tag: '', fix: ' ಮನೆಗೆ ' }] } })[0].fix, 'ಮನೆಗೆ');
assert.equal(clean({ ...good, round: { items: [{ w: 'ಮನೆ', real: 'no', tag: '', fix: '<b>x' }] } })[0].fix, undefined);  // a bad fix is dropped, the round kept
assert.equal(clean({ ...good, round: { items: [{ w: 'ಮನೆ', real: 'yes', tag: '', fix: 'ಮನೆಗೆ' }] } })[0].fix, undefined);
assert.equal(judge([{ w: 'ಮನೆ', real: 'yes' }], { real: new Set(['ಮನೆ']), fake: new Set(['ನೆಮ']) }), false);
const ex = req => worker.fetch(new Request('https://moju.sanchaya.net/api/answers', { headers: req }), env);
assert.equal((await ex({})).status, 401);
assert.equal((await worker.fetch(new Request('https://moju.sanchaya.net/api/answers'), { ...env, EXPORT_TOKEN: '' })).status, 200);
const e = await (await ex({ Authorization: 'Bearer t' })).json();
assert.match(e.licence, /CC BY-SA 4.0/); assert.equal(e.rounds.length, 2); assert.equal(e.rounds[0].player, 'abc123'); assert.equal(e.last, 2);
const go = u => worker.fetch(new Request(u), env);
const r = await go('https://aata.sanchaya.net/pada.html?x=1');
assert.equal(r.status, 301); assert.equal(r.headers.get('Location'), 'https://moju.sanchaya.net/pada.html?x=1');
assert.equal(await (await go('https://moju.sanchaya.net/pada.html')).text(), 'page https://pages/moju/pada.html');
assert.equal((await go('https://moju.sanchaya.net/api/nope')).status, 404);
console.log('worker tests ok');
