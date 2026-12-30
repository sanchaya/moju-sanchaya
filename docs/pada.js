// Pada patte (word check): each round shows three corpus words nobody has settled and two check words whose answer is
// known (one real, one made up). wordcheck.py tally counts the answers and grows the word lists in docs/words/.
(() => {
  const WORDS = 'https://sanchaya.github.io/kannada-line-ocr/wordcheck/words.json';  // one list for Pages and moju.sanchaya.net
  const PER_ROUND = 3;
  const TAGS = [['noun', 'ನಾಮಪದ', 'noun'], ['name', 'ವ್ಯಕ್ತಿ / ಸ್ಥಳದ ಹೆಸರು', 'name of a person or place'],
    ['pronoun', 'ಸರ್ವನಾಮ', 'pronoun'], ['verb', 'ಕ್ರಿಯಾಪದ', 'verb'], ['adjective', 'ಗುಣವಾಚಕ', 'adjective'],
    ['adverb', 'ಕ್ರಿಯಾವಿಶೇಷಣ', 'adverb'], ['other', 'ಅವ್ಯಯ / ಇತರೆ', 'other (and, but, also…)'], ['unsure', 'ಗೊತ್ತಿಲ್ಲ', 'not sure']];
  const REAL = [['yes', 'ಹೌದು, ಕನ್ನಡ ಪದ', 'yes, a word'], ['no', 'ಅಲ್ಲ', 'no: misread, or a piece of a word'], ['unsure', 'ಗೊತ್ತಿಲ್ಲ', 'not sure']];
  const FIX = /^[\u0C80-\u0CFF\u200C\u200D]+( [\u0C80-\u0CFF\u200C\u200D]+)*$/;  // Kannada letters, a space between words
  const $ = id => document.getElementById(id);
  const store = Moju, player = Moju.player;
  let data, round = [], api = null, widget = null, step = 0;  // one word on screen at a time, so a round fits a phone
  const pick = (a, n, avoid) => { const out = []; while (out.length < n && out.length < a.length) { const w = a[Math.floor(Math.random() * a.length)]; if (!out.includes(w) && !avoid.has(w)) out.push(w); } return out; };

  function newRound() {
    const seen = new Set(store.get('wordcheck:rounds', []).flatMap(r => r.items.map(i => i.w)));
    // most picks from the commonest unsettled words, so they reach three answers sooner; some from further down the list
    const ask = Math.random() < 0.8 ? data.ask.slice(0, 3000) : data.ask;
    const words = [...pick(ask, PER_ROUND, seen), ...pick(data.real, 1, new Set()), ...pick(data.fake, 1, new Set())];
    round = words.sort(() => Math.random() - .5).map(w => ({ w, real: '', tag: '' }));
    $('wc-words').innerHTML = round.map((it, i) => `<li data-i="${i}">
      <p class="wc-w" lang="kn">${it.w}</p>
      <p class="wc-q">ಇದು ಕನ್ನಡ ಪದವೇ? · Is this a Kannada word?</p>
      <div class="wc-row wc-real" role="group" aria-label="Is ${it.w} a Kannada word?">${REAL.map(([v, kn, en]) => `<button type="button" data-real="${v}" aria-pressed="false"><span lang="kn">${kn}</span><small>${en}</small></button>`).join('')}</div>
      <div class="wc-fix" hidden><label class="wc-q" for="wc-fix-${i}">ಸರಿಯಾದ ಪದ ಯಾವುದು? · What should it be? Type the right word if you know it (you can skip this)</label>
        <input type="text" id="wc-fix-${i}" lang="kn" autocomplete="off" spellcheck="false" maxlength="40"></div>
      <div class="wc-tags" hidden><p class="wc-q">ಯಾವ ಬಗೆಯ ಪದ? · What kind of word? (you can skip this)</p>
        <div class="wc-row" role="group" aria-label="What kind of word is ${it.w}?">${TAGS.map(([v, kn, en]) => `<button type="button" data-tag="${v}" aria-pressed="false"><span lang="kn">${kn}</span><small>${en}</small></button>`).join('')}</div></div>
    </li>`).join('');
    $('wc-status').textContent = '';
    $('wc-next').disabled = true;
    step = 0; show();
  }

  function show() {
    const last = step === round.length - 1;
    $('wc-words').querySelectorAll('li').forEach((li, i) => li.hidden = i !== step);
    $('wc-step-n').textContent = `ಪದ ${step + 1} / ${round.length} · word ${step + 1} of ${round.length}`;
    $('wc-back').hidden = step === 0; $('wc-step').hidden = last; $('wc-next').hidden = !last;
    $('wc-step').disabled = !round[step].real;
    $('wc-check').hidden = !last;
    if (last) turn();
  }

  function turn() {  // Cloudflare's check that a person, not a bot, is answering: shown with the round's last word
    if (!api?.turnstile || !window.turnstile) return;
    if (widget === null) widget = turnstile.render('#wc-check', { sitekey: api.turnstile }); else turnstile.reset(widget);
  }
  $('wc-step').addEventListener('click', () => { step++; show(); });
  $('wc-back').addEventListener('click', () => { step--; show(); });

  $('wc-words').addEventListener('click', e => {
    const b = e.target.closest('button'), li = e.target.closest('li');
    if (!b || !li) return;
    const it = round[li.dataset.i], key = b.dataset.real ? 'real' : 'tag';
    it[key] = b.dataset[key];
    b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (key === 'real') {
      li.querySelector('.wc-tags').hidden = it.real !== 'yes'; if (it.real !== 'yes') it.tag = '';
      li.querySelector('.wc-fix').hidden = it.real !== 'no';
    }
    $('wc-next').disabled = round.some(i => !i.real);
    $('wc-step').disabled = !round[step].real;
  });

  $('wc-words').addEventListener('input', e => {  // the word as it should read, for a misread word
    const li = e.target.closest('li'); if (li) round[li.dataset.i].fix = e.target.value.trim();
  });

  $('wc-next').addEventListener('click', async () => {
    let token = '';
    if (api?.turnstile) {
      token = window.turnstile?.getResponse(widget) || '';
      if (!token) { $('wc-status').textContent = 'Please finish the check above the button first; it keeps bots out.'; return; }
    }
    const checks = round.filter(i => data.real.includes(i.w) || data.fake.includes(i.w));
    const ok = checks.every(i => i.real === (data.real.includes(i.w) ? 'yes' : 'no'));
    const r = { at: new Date().toISOString(), items: round.map(({ w, real, tag, fix }) => ({ w, real, tag, ...(real === 'no' && FIX.test(fix || '') ? { fix } : {}) })) };
    const rounds = store.get('wordcheck:rounds', []); rounds.push(r); store.set('wordcheck:rounds', rounds);
    // the service and wordcheck.py tally check the check words again; telling the player here helps honest mistakes
    if (api) {
      fetch('/api/round', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: 'pada', player, round: r, token }) })
        .then(x => { if (!x.ok) $('wc-status').textContent = "That round couldn't be sent, so it is kept in this browser only."; }).catch(() => {});
    }
    Moju.played?.('pada');
    if (ok) Moju.add(round.length - checks.length);
    count();
    newRound();
    $('wc-status').textContent = ok ? 'ಧನ್ಯವಾದ! Thank you, that round counts.'
      : "One of the check words got a different answer from the one we know, so that round won't be counted. Take your time with the next one.";
  });

  function count() {
    const rounds = store.get('wordcheck:rounds', []), n = rounds.reduce((s, r) => s + r.items.length, 0);
    $('wc-count').textContent = rounds.length ? `${rounds.length} round${rounds.length > 1 ? 's' : ''} and ${n} words answered in this browser.` : 'No answers yet.';
  }

  Moju.api.then(c => {
    api = c; if (!api) return;
    $('wc-send-note').textContent = 'Each round is sent to Sanchaya to be counted, and also kept in this browser.';
    if (!api.turnstile) return;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => { if (round.length && step === round.length - 1) turn(); };
    document.head.append(s);
  });
  count();
  fetch(WORDS + '?v=' + Math.floor(Date.now() / 864e5), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { data = d; newRound(); })
    .catch(e => { $('wc-status').textContent = `The word list couldn't load (${e.message || e}). Try again later.`; });
})();
