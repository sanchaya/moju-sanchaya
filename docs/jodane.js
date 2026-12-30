// Pada jodane (word scramble): put the mixed-up aksharas of a common word back in order. Ten words a round.
(() => {
  const PER_ROUND = 10, $ = s => document.querySelector(s), box = $('#game');
  let words, real, word, parts, picked, n = 0, got = 0, hinted = false;

  function next() {
    if (n === PER_ROUND) return done();
    do word = words[Math.floor(Math.random() * words.length)]; while (!word);
    parts = Moju.aksharas(word); picked = []; hinted = false;
    let mixed; do mixed = Moju.shuffle(parts.map((a, i) => ({ a, i }))); while (mixed.map(m => m.a).join('') === word);
    box.innerHTML = `<p class="msg">ಪದ ${n + 1} / ${PER_ROUND} · word ${n + 1} of ${PER_ROUND}</p>
      <div class="tiles answer" id="answer" aria-label="Your word"></div>
      <div class="tiles" id="pool" aria-label="Aksharas to place">${mixed.map(m => `<button type="button" data-i="${m.i}">${m.a}</button>`).join('')}</div>
      <p class="msg" id="say"></p>
      <div class="row2"><button type="button" class="quiet" id="hint">ಸುಳಿವು · Hint</button><button type="button" class="quiet" id="skip">ಬಿಡಿ · Skip</button></div>`;
    $('#pool').onclick = e => { const b = e.target.closest('button'); if (b) { picked.push(b); $('#answer').append(b); check(); } };
    $('#answer').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { picked.splice(picked.indexOf(b), 1); $('#pool').append(b); } };
    $('#hint').onclick = () => {  // put the first akshara in place
      hinted = true; picked.forEach(b => $('#pool').append(b)); picked = [];
      const b = $(`#pool button[data-i="0"]`); picked.push(b); $('#answer').append(b); b.disabled = true; check();
    };
    $('#skip').onclick = () => finish(false, `ಉತ್ತರ · The word was <b lang="kn">${word}</b>.`);
  }

  function check() {
    if (picked.length < parts.length) return;
    const w = picked.map(b => b.textContent).join('');
    if (w === word || real.has(w)) finish(true, w === word ? 'ಸರಿ! Right.' : `ಸರಿ! <b lang="kn">${w}</b> is a word too; we were thinking of <b lang="kn">${word}</b>.`);
    else { picked.forEach(b => b.classList.add('wrong')); $('#say').textContent = 'ಇನ್ನೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ · Not quite: tap a letter to take it back.';
      setTimeout(() => picked.forEach(b => b.classList.remove('wrong')), 700); }
  }

  function finish(ok, say) {
    n++; if (n === PER_ROUND) Moju.played?.('jodane');  // counted at the last answer, as many stop there without pressing Next
    if (ok) { got++; Moju.add(hinted ? 1 : 2); }
    box.querySelectorAll('button').forEach(b => b.disabled = true);
    picked.forEach(b => b.classList.add(ok ? 'right' : 'wrong'));
    $('#say').innerHTML = say;
    box.querySelector('.row2').innerHTML = '<button type="button" id="go">ಮುಂದೆ · Next</button>';
    $('#go').onclick = next; $('#go').focus();
  }

  function done() {
    const best = Math.max(Moju.get('jodane:best', 0), got); Moju.set('jodane:best', best);
    box.innerHTML = `<p class="q">${got} / ${PER_ROUND}</p><p>You made ${got} of ${PER_ROUND} words. Your best round: ${best}.</p>
      <div class="row2"><button type="button" id="again">ಮತ್ತೆ ಆಡಿ · Play again</button></div>`;
    $('#again').onclick = () => { n = got = 0; next(); };
  }

  Moju.words().then(d => {
    real = new Set(d.real);
    words = d.real.filter(w => { const a = Moju.aksharas(w); return a.length >= 3 && a.length <= 6 && new Set(a).size > 1; });
    next();
  }).catch(e => { box.innerHTML = `<p class="msg">The word list couldn't load (${e.message || e}). Try again later.</p>`; });
})();
