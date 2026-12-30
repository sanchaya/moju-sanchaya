// Moju Sanchaya: points, the day streak and the link to the answers service, shared by every game.
const Moju = (() => {
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const day = (t = Date.now()) => new Date(t - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  let player = get('moju:player', '');
  if (!player) { player = Math.random().toString(36).slice(2, 12); set('moju:player', player); }
  function streak() {  // days in a row played, ending today or yesterday
    const days = new Set(get('moju:days', [])); let n = 0, t = Date.now();
    if (!days.has(day(t))) t -= 864e5;
    while (days.has(day(t))) { n++; t -= 864e5; }
    return n;
  }
  function add(points) {
    set('moju:points', get('moju:points', 0) + points);
    const days = get('moju:days', []); if (!days.includes(day())) { days.push(day()); set('moju:days', days.slice(-400)); }
    show();
  }
  function show() {
    document.querySelectorAll('[data-moju="points"]').forEach(e => e.textContent = get('moju:points', 0));
    document.querySelectorAll('[data-moju="streak"]').forEach(e => e.textContent = streak());
  }
  // the answers service runs only on moju.sanchaya.net; anywhere else /api/config is missing and answers stay in the browser
  const api = fetch('/api/config').then(r => r.ok ? r.json() : null).catch(() => null);
  // one finished round of a game, counted on moju.sanchaya.net for the stats page (only the game and this browser's random id)
  const played = game => api.then(c => c && fetch('/api/play', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game, player }) })).catch(() => {});
  document.addEventListener('DOMContentLoaded', show);
  // a word cut into aksharas: a consonant cluster with its vowel sign, or a vowel, each with any ಂ ಃ that follows
  const AK = /(?:[\u0C95-\u0CB9\u0CDE]\u0CBC?(?:\u0CCD\u200D?[\u0C95-\u0CB9\u0CDE]\u0CBC?)*(?:[\u0CBE-\u0CCC\u0CD5\u0CD6\u0CE2\u0CE3]|\u0CCD(?![\u0C95-\u0CB9]))?|[\u0C85-\u0C94\u0CE0\u0CE1])[\u0C81-\u0C83\u0CF3]*|[^]/gu;
  const aksharas = w => w.match(AK) || [];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const WORDS = 'https://sanchaya.github.io/kannada-line-ocr/wordcheck/words.json';  // one list for Pages and moju.sanchaya.net
  const words = () => fetch(WORDS + '?v=' + Math.floor(Date.now() / 864e5), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  return { get, set, add, show, streak, player, api, played, aksharas, shuffle, words };
})();
