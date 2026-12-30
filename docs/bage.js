// Padada bage (word kinds): say what kind of word each common word is. A round is five words: four known real words
// and one made-up word to spot. Rounds go to the answers service as game 'pada', so wordcheck.py tally counts the tags.
(() => {
  const PER_ROUND = 5, $ = s => document.querySelector(s), box = $('#game');
  const TAGS = [['noun', 'ನಾಮಪದ', 'noun'], ['name', 'ವ್ಯಕ್ತಿ / ಸ್ಥಳದ ಹೆಸರು', 'name of a person or place'],
    ['pronoun', 'ಸರ್ವನಾಮ', 'pronoun'], ['verb', 'ಕ್ರಿಯಾಪದ', 'verb'], ['adjective', 'ಗುಣವಾಚಕ', 'adjective'],
    ['adverb', 'ಕ್ರಿಯಾವಿಶೇಷಣ', 'adverb'], ['other', 'ಅವ್ಯಯ / ಇತರೆ', 'other (and, but, also…)'], ['unsure', 'ಗೊತ್ತಿಲ್ಲ', 'not sure']];
  let data, fake, round, n, api = null, widget = null, note = '';

  function newRound() {
    const real = Moju.shuffle([...data.real]).slice(0, PER_ROUND - 1);
    round = Moju.shuffle([...real, data.fake[Math.floor(Math.random() * data.fake.length)]]).map(w => ({ w, real: '', tag: '' }));
    n = 0; show();
  }

  function show() {
    if (n === PER_ROUND) return send();
    const it = round[n];
    box.innerHTML = `${note && !n ? `<p class="msg">${note}</p>` : ''}<p class="msg">ಪದ ${n + 1} / ${PER_ROUND} · word ${n + 1} of ${PER_ROUND}</p>
      <p class="q" lang="kn">${it.w}</p>
      <p class="msg">ಯಾವ ಬಗೆಯ ಪದ? · What kind of word is it?</p>
      <div class="wc-row" id="pick" role="group" aria-label="What kind of word is ${it.w}?">${TAGS.map(([v, kn, en]) =>
        `<button type="button" data-tag="${v}"><span lang="kn">${kn}</span><small>${en}</small></button>`).join('')}
        <button type="button" data-tag="" class="quiet"><span lang="kn">ಇದು ಪದವಲ್ಲ</span><small>not a word</small></button></div>`;
    $('#pick').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      Object.assign(it, b.dataset.tag ? { real: 'yes', tag: b.dataset.tag } : { real: 'no', tag: '' });
      n++; show();
    };
  }

  function renderCheck() {  // Cloudflare's check that a person, not a bot, is answering; one token for each round sent
    if (api?.turnstile && window.turnstile && widget === null && $('#bage-check')) widget = turnstile.render('#bage-check', { sitekey: api.turnstile });
  }

  function send() {
    const checks = round.filter(i => data.real.includes(i.w) || fake.has(i.w));
    const ok = checks.every(i => i.real === (fake.has(i.w) ? 'no' : 'yes'));
    const spotted = round.find(i => fake.has(i.w));
    box.innerHTML = `<p class="q">${ok ? 'ಧನ್ಯವಾದ!' : 'ಅಯ್ಯೋ!'}</p>
      <p>${ok ? `Thank you, that round counts. You spotted the made-up word, ${spotted.w}.`
        : `The made-up word was ${spotted.w}, and every other word was a real one, so this round won't be counted.`}</p>
      <p class="msg" id="say"></p><div id="bage-check"></div>
      <div class="row2"><button type="button" id="again">ಮುಂದಿನ ಸುತ್ತು · Next round</button></div>`;
    widget = null; renderCheck();
    Moju.played?.('bage');
    if (ok) Moju.add(PER_ROUND - 1);
    const r = { at: new Date().toISOString(), items: round.map(({ w, real, tag }) => ({ w, real, tag })) };
    const rounds = Moju.get('bage:rounds', []); rounds.push(r); Moju.set('bage:rounds', rounds.slice(-200));
    $('#again').onclick = () => post(r).then(newRound, () => {});
  }

  async function post(r) {  // sent when the player moves on, after the check has had time to finish
    if (!api) return;
    const token = api.turnstile ? window.turnstile?.getResponse(widget) || '' : '';
    if (api.turnstile && !token) { $('#say').textContent = 'Please finish the check above first; it keeps bots out.'; throw new Error('no token'); }
    const x = await fetch('/api/round', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: 'pada', player: Moju.player, round: r, token }) }).catch(() => null);
    widget = null; note = x?.ok ? '' : "The last round couldn't be sent, so it is kept in this browser only.";
  }

  Moju.api.then(c => {
    api = c; if (!api?.turnstile) return;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = renderCheck; document.head.append(s);
  });
  Moju.words().then(d => { data = d; fake = new Set(d.fake); newRound(); })
    .catch(e => { box.innerHTML = `<p class="msg">The word list couldn't load (${e.message || e}). Try again later.</p>`; });
})();
