/* ===== spell.js — spelling practice (see & type / hear & type / fill blanks) ===== */

const Spell = (function () {

  let mode    = 'see';      // see | hear | blanks
  let level   = 0;          // 0 = all
  let word    = null;       // current WORD_BANK entry (or {w})
  let forced  = null;       // word forced from the Pronounce screen
  let round   = 1;
  let stars   = 0;
  let lastWord = '';

  const CHEERS = ['Great job! 🎉', 'Excellent! ⭐', 'Well done! 👏', 'Amazing! 🌟', 'Perfect! 💪'];
  const TRIES  = ['Almost! Try again 💪', 'Not quite — listen once more 👂', 'Close! Check the letters 🔤'];

  function pool() {
    return level === 0 ? WORD_BANK : WORD_BANK.filter(e => e.lv === level);
  }

  function pick() {
    if (forced) { const f = forced; forced = null; return f; }
    const list = pool();
    let choice;
    do { choice = list[Math.floor(Math.random() * list.length)]; }
    while (list.length > 1 && choice.w === lastWord);
    lastWord = choice.w;
    return choice;
  }

  /* Hide some middle letters: "c _ t" (first and last letter stay visible) */
  function blanks(word) {
    const chars = word.split('');
    const hideable = [];
    for (let i = 1; i < chars.length - 1; i++) hideable.push(i);
    if (!hideable.length && chars.length > 1) hideable.push(1);
    const n = Math.max(1, Math.round(hideable.length * 0.5));
    const hidden = hideable.sort(() => Math.random() - 0.5).slice(0, n);
    return chars.map((c, i) => (hidden.includes(i) ? '_' : c)).join(' ');
  }

  function renderPrompt() {
    const el = document.getElementById('sPrompt');
    el.classList.remove('hidden-word');
    if (mode === 'see') {
      el.textContent = word.w;
      Speech.speak(word.w);
    } else if (mode === 'hear') {
      el.textContent = '👂 Listen, then type…';
      Speech.speak(word.w);
    } else {
      el.textContent = blanks(word.w.toLowerCase());
      Speech.speak(word.w);
    }
    document.getElementById('sHint').textContent =
      mode === 'blanks' ? 'Type the full word to fill the blanks.' : '';
  }

  function next() {
    word = pick();
    document.getElementById('sInput').value = '';
    document.getElementById('sFeedback').textContent = '';
    document.getElementById('sFeedback').className = 'feedback';
    document.getElementById('sRound').textContent = 'Round ' + round;
    document.getElementById('sScore').textContent = '⭐ ' + stars + ' this session';
    renderPrompt();
    document.getElementById('sInput').focus();
  }

  /* Judge an answer — typed or spoken. source: 'typed' | 'spoken' */
  function judge(raw, source) {
    if (!word) return;
    const input = String(raw).trim().toLowerCase().replace(/[\s-]/g, '');
    const answer = word.w.toLowerCase().replace(/[\s-]/g, '');
    const fb = document.getElementById('sFeedback');

    if (!input) {
      App.toast(source === 'spoken' ? 'I didn’t hear anything 🙂' : 'Type the word first 🙂');
      return;
    }

    /* spoken answers may carry filler words: “um restaurant” still counts */
    const correct = (source === 'spoken')
      ? (input === answer || input.includes(answer))
      : input === answer;

    if (correct) {
      fb.textContent = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      fb.className = 'feedback good';
      stars++;
      App.addStars(1);
      App.markPracticed(word.w);
      App.markCorrect();
      document.getElementById('sScore').textContent = '⭐ ' + stars + ' this session';
      setTimeout(next, 1400);
    } else {
      fb.textContent = (source === 'spoken')
        ? 'I heard “' + String(raw).trim() + '” — listen once more 👂'
        : TRIES[Math.floor(Math.random() * TRIES.length)];
      fb.className = 'feedback bad';
      document.getElementById('sHint').textContent =
        'Hint: it starts with "' + word.w[0].toUpperCase() + '" and has ' +
        Speech.syllableCount(word.w) + ' syllable(s).';
      Speech.speak(word.w, { rate: 0.78 });
    }
  }

  function check() {
    if (!word) return;
    judge(document.getElementById('sInput').value, 'typed');
  }

  /* ---------- say the answer instead of typing ---------- */
  function startMic() {
    if (!word) return;
    if (!Listen.supported) { App.toast('🎤 Spoken answers need Chrome or Edge'); return; }

    const btn  = document.getElementById('sMic');
    const hint = document.getElementById('sHint');
    btn.disabled = true;
    btn.classList.add('listening');
    hint.textContent = '🎤 Listening… say “' + word.w + '”';
    VoiceCmd.pause();                     // don't compete with the continuous listener

    let done = false, released = false;
    const release = () => { if (!released) { released = true; VoiceCmd.resume(); } };

    Listen.start({
      onResult(alts) {
        done = true;
        judge(alts[0] || '', 'spoken');
      },
      onError(err) {
        if (done) return;
        done = true;
        hint.textContent =
          err === 'no-speech'   ? '😶 I didn’t hear anything — press the mic and try again.'
          : err === 'not-allowed' || err === 'service-not-allowed'
                                ? '😕 Allow the microphone (🔒 in the address bar), then try again.'
          : err === 'network'  ? '🌐 Spoken answers need an internet connection.'
          : '😕 I couldn’t hear that — please try again.';
      },
      onEnd() {
        btn.disabled = false;
        btn.classList.remove('listening');
        if (!done) hint.textContent = '😶 I didn’t hear anything — press the mic and try again.';
        release();
      }
    });
  }

  function loadWord(w) {
    forced = WORD_BANK.find(e => e.w.toLowerCase() === String(w).toLowerCase()) || { w: String(w), lv: 0 };
    mode = 'see';
    document.querySelectorAll('#spellModes .chip').forEach(c =>
      c.classList.toggle('active', c.dataset.mode === 'see'));
    next();
  }

  function init() {
    document.querySelectorAll('#spellModes .chip').forEach(chip =>
      chip.addEventListener('click', () => {
        document.querySelectorAll('#spellModes .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        mode = chip.dataset.mode;
        next();
      }));

    document.querySelectorAll('#spellLevels .chip').forEach(chip =>
      chip.addEventListener('click', () => {
        document.querySelectorAll('#spellLevels .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        level = parseInt(chip.dataset.level, 10);
        next();
      }));

    document.getElementById('sHear').addEventListener('click', () =>
      word && Speech.speak(word.w));
    document.getElementById('sCheck').addEventListener('click', check);
    document.getElementById('sNext').addEventListener('click', next);
    document.getElementById('sMic').addEventListener('click', startMic);
    document.getElementById('sInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') check();
    });

    next();
  }

  return {
    init, loadWord,
    /* voice-command hooks */
    hear:       () => word && Speech.speak(word.w),
    checkAnswer: () => check(),
    nextWord:   () => next()
  };
})();
