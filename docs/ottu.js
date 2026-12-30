// Ottakshara puzzle: one conjunct akshara is missing from a common word; pick it from four that differ in the ottu.
(() => {
  const PER_ROUND = 10, $ = s => document.querySelector(s), box = $('#game');
  const CONS = [...'ಕಗಚಜಟಡತದನಪಬಮಯರಲವಶಷಸಳಣ'], VIRAMA = '\u0CCD';
  let items, real, n = 0, got = 0, run = 0;

  // other aksharas like this conjunct, with a different consonant after the virama, that make no word we know
  function others(word, parts, k) {
    const a = parts[k], at = a.lastIndexOf(VIRAMA), base = a.slice(0, at + 1), c = a[at + 1], rest = a.slice(at + 2);
    const out = Moju.shuffle(CONS.filter(x => x !== c)).map(x => base + x + rest)
      .filter(x => !real.has(parts.slice(0, k).join('') + x + parts.slice(k + 1).join('')));
    return out.slice(0, 3);
  }

  function next() {
    if (n === PER_ROUND) return done();
    const { word, parts, k } = items[Math.floor(Math.random() * items.length)];
    const choices = Moju.shuffle([parts[k], ...others(word, parts, k)]);
    box.innerHTML = `<p class="msg">ಪದ ${n + 1} / ${PER_ROUND} · word ${n + 1} of ${PER_ROUND}${run > 1 ? ` · ${run} in a row` : ''}</p>
      <p class="q" lang="kn">${parts.slice(0, k).join('')}<span class="blank">?</span>${parts.slice(k + 1).join('')}</p>
      <div class="tiles" id="pick" role="group" aria-label="Which akshara is missing?">${choices.map(c => `<button type="button">${c}</button>`).join('')}</div>
      <p class="msg" id="say"></p><div class="row2"></div>`;
    $('#pick').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const ok = b.textContent === parts[k]; n++;
      if (n === PER_ROUND) Moju.played?.('ottu');  // counted at the last answer, as many stop there without pressing Next
      if (ok) { got++; run++; Moju.add(1 + (run >= 5 ? 1 : 0)); } else run = 0;
      $('#pick').querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === parts[k]) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      box.querySelector('.q').innerHTML = word;
      $('#say').textContent = ok ? 'ಸರಿ! Right.' : 'ಸರಿಯಾದ ಉತ್ತರ ಹಸಿರಿನಲ್ಲಿದೆ · The right one is in green.';
      box.querySelector('.row2').innerHTML = '<button type="button" id="go">ಮುಂದೆ · Next</button>';
      $('#go').onclick = next; $('#go').focus();
    };
  }

  function done() {
    const best = Math.max(Moju.get('ottu:best', 0), got); Moju.set('ottu:best', best);
    box.innerHTML = `<p class="q">${got} / ${PER_ROUND}</p><p>You got ${got} of ${PER_ROUND}. Your best round: ${best}. Five right in a row earns double points.</p>
      <div class="row2"><button type="button" id="again">ಮತ್ತೆ ಆಡಿ · Play again</button></div>`;
    $('#again').onclick = () => { n = got = 0; next(); };
  }

  Moju.words().then(d => {
    real = new Set(d.real); items = [];
    for (const word of d.real) {
      const parts = Moju.aksharas(word);
      // conjuncts of two consonants whose second is one we can swap; leave out the word's last akshara if it ends in a virama
      parts.forEach((a, k) => { const m = a.match(/^[\u0C95-\u0CB9]\u0CCD([\u0C95-\u0CB9])[^\u0CCD]*$/); if (m && CONS.includes(m[1]) && parts.length > 1) items.push({ word, parts, k }); });
    }
    next();
  }).catch(e => { box.innerHTML = `<p class="msg">The word list couldn't load (${e.message || e}). Try again later.</p>`; });
})();
