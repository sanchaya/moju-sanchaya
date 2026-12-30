// Pada sarapali (word chain): pick the word that starts with the last akshara of the one before, ten links a round.
// When no common word starts with that akshara, the next word starts with its first letter instead (ಲ್ಲಿ → ಲ).
(() => {
  const PER_ROUND = 10, $ = s => document.querySelector(s), box = $('#game');
  let byAk = {}, byLetter = {}, words, word, used, n = 0, got = 0, run = 0;
  const first = w => Moju.aksharas(w)[0], last = w => Moju.aksharas(w).at(-1);
  const add = (m, k, w) => (m[k] ||= []).push(w);
  // the words that may follow w, and the start they share
  function nexts(w) {
    const a = last(w), exact = (byAk[a] || []).filter(x => !used.has(x));
    return exact.length ? { start: a, ok: exact } : { start: a[0], ok: (byLetter[a[0]] || []).filter(x => !used.has(x)) };
  }

  function start() { n = got = 0; used = new Set(); do word = words[Math.floor(Math.random() * words.length)]; while (!nexts(word).ok.length); used.add(word); next(); }

  function next() {
    const { start: s, ok } = nexts(word);
    if (n === PER_ROUND || !ok.length) return done();
    const right = ok[Math.floor(Math.random() * ok.length)];
    const wrong = Moju.shuffle(words.filter(x => !x.startsWith(s[0]) && !used.has(x))).slice(0, 3);
    const parts = Moju.aksharas(word);
    box.innerHTML = `<p class="msg">ಕೊಂಡಿ ${n + 1} / ${PER_ROUND} · link ${n + 1} of ${PER_ROUND}${run > 1 ? ` · ${run} in a row` : ''}</p>
      <p class="q" lang="kn">${parts.slice(0, -1).join('')}<span class="last">${parts.at(-1)}</span></p>
      <p class="msg">ಯಾವ ಪದ <b lang="kn">${s}</b> ಇಂದ ಶುರುವಾಗುತ್ತದೆ? · Which word starts with <b lang="kn">${s}</b>?</p>
      <div class="tiles" id="pick" role="group" aria-label="Which word starts with ${s}?">${Moju.shuffle([right, ...wrong]).map(c => `<button type="button">${c}</button>`).join('')}</div>
      <p class="msg" id="say"></p><div class="row2"></div>`;
    $('#pick').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const ok = b.textContent === right; n++;
      if (n === PER_ROUND) Moju.played?.('sarapali');  // counted at the last answer, as many stop there without pressing Next
      if (ok) { got++; run++; Moju.add(1 + (run >= 5 ? 1 : 0)); } else run = 0;
      $('#pick').querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === right) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('#say').textContent = ok ? 'ಸರಿ! Right.' : 'ಸರಿಯಾದ ಪದ ಹಸಿರಿನಲ್ಲಿದೆ · The right word is in green.';
      word = right; used.add(right);  // the chain goes on from the right word either way
      box.querySelector('.row2').innerHTML = '<button type="button" id="go">ಮುಂದೆ · Next</button>';
      $('#go').onclick = next; $('#go').focus();
    };
  }

  function done() {
    if (n < PER_ROUND) Moju.played?.('sarapali');  // a chain that ran out of links early
    const best = Math.max(Moju.get('sarapali:best', 0), got); Moju.set('sarapali:best', best);
    box.innerHTML = `<p class="q">${got} / ${n}</p><p>You got ${got} of ${n} links. Your best round: ${best}. Five right in a row earns double points.</p>
      <div class="row2"><button type="button" id="again">ಮತ್ತೆ ಆಡಿ · Play again</button></div>`;
    $('#again').onclick = start;
  }

  Moju.words().then(d => {
    words = d.real.filter(w => Moju.aksharas(w).length >= 2);
    for (const w of words) { add(byAk, first(w), w); add(byLetter, first(w)[0], w); }
    start();
  }).catch(e => { box.innerHTML = `<p class="msg">The word list couldn't load (${e.message || e}). Try again later.</p>`; });
})();
