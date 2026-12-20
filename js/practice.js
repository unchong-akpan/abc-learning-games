/* ===== practice.js — listen and choose the correct spelling ===== */

const Practice = (function () {

  const ROUND_SIZE = 10;
  let level = 0;
  let questions = [];      // words in this round
  let index = 0;
  let score = 0;
  let answered = false;
  let current = null;

  const CHEERS = ['Correct! 🎉', 'You got it! ⭐', 'Excellent! 👏', 'Yes! Well done 🌟'];

  function pool() {
    return level === 0 ? WORD_BANK : WORD_BANK.filter(e => e.lv === level);
  }

  /* Wrong answers that look almost right: swap / drop / replace a letter */
  function mutate(word) {
    const w = word.split('');
    const kind = Math.floor(Math.random() * 3);
    const i = 1 + Math.floor(Math.random() * Math.max(1, w.length - 1));
    if (kind === 0 && i < w.length - 1) {                 // swap neighbours
      [w[i], w[i + 1]] = [w[i + 1], w[i]];
    } else if (kind === 1 && w.length > 3) {              // drop a letter
      w.splice(i, 1);
    } else {                                              // replace a letter
      const abc = 'abcdefghijklmnopqrstuvwxyz';
      w[i] = abc[Math.floor(Math.random() * 26)];
    }
    const out = w.join('');
    return out.toLowerCase() === word.toLowerCase() ? mutate(word) : out;
  }

  function optionsFor(word) {
    const opts = new Set([word]);
    let guard = 0;
    while (opts.size < 4 && guard++ < 60) opts.add(mutate(word));
    while (opts.size < 4) {                               // fallback: other bank words
      const list = pool();
      opts.add(list[Math.floor(Math.random() * list.length)].w);
    }
    return Array.from(opts).sort(() => Math.random() - 0.5);
  }

  function newRound() {
    const list = pool().slice();
    questions = [];
    for (let i = 0; i < ROUND_SIZE; i++) {
      questions.push(list.splice(Math.floor(Math.random() * list.length), 1)[0] ||
                     pool()[Math.floor(Math.random() * pool().length)]);
    }
    index = 0; score = 0; answered = false;
    document.getElementById('qAnswer').textContent = '';
    showQuestion();
  }

  function showQuestion() {
    answered = false;
    current = questions[index];
    document.getElementById('qProgress').textContent =
      'Question ' + (index + 1) + ' / ' + ROUND_SIZE;
    document.getElementById('qScore').textContent = 'Score: ' + score;
    document.getElementById('qFeedback').textContent = '';
    document.getElementById('qFeedback').className = 'feedback';
    document.getElementById('qAnswer').textContent = '';
    document.getElementById('qNext').disabled = true;

    const box = document.getElementById('qOptions');
    box.innerHTML = '';
    optionsFor(current.w).forEach(opt => {
      const b = document.createElement('button');
      b.className = 'q-option';
      b.textContent = opt;
      b.addEventListener('click', () => choose(b, opt));
      box.appendChild(b);
    });

    /* auto-play the word (unless the user muted this round) */
    if (!Practice.muted) Speech.speak(current.w);
  }

  function choose(btn, opt) {
    if (answered) return;
    answered = true;
    const correct = opt.toLowerCase() === current.w.toLowerCase();
    document.querySelectorAll('.q-option').forEach(b => { b.disabled = true; });

    const fb = document.getElementById('qFeedback');
    if (correct) {
      btn.classList.add('correct');
      fb.textContent = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      fb.className = 'feedback good';
      score++;
      App.addStars(1);
      App.markPracticed(current.w);
      App.markCorrect();
      document.getElementById('qScore').textContent = 'Score: ' + score;
    } else {
      btn.classList.add('wrong');
      document.querySelectorAll('.q-option').forEach(b => {
        if (b.textContent.toLowerCase() === current.w.toLowerCase()) b.classList.add('correct');
      });
      fb.textContent = 'The right answer is highlighted 👆';
      fb.className = 'feedback bad';
      App.markPracticed(current.w);
    }
    document.getElementById('qAnswer').innerHTML =
      '<b>' + current.w + '</b> — ' + (current.m || '');
    document.getElementById('qNext').disabled = false;
    Speech.speak(current.w, { rate: 0.82 });
  }

  function next() {
    if (index >= ROUND_SIZE - 1) {
      const fb = document.getElementById('qFeedback');
      fb.className = 'feedback good';
      fb.textContent = score >= 8 ? 'Round complete! Amazing work 🏆'
                     : score >= 5 ? 'Round complete! Good effort 🌟'
                     : 'Round complete! Practice makes perfect 💪';
      document.getElementById('qNext').disabled = true;
      document.getElementById('qAnswer').textContent =
        'You scored ' + score + ' out of ' + ROUND_SIZE + '.';
      setTimeout(newRound, 2600);
      return;
    }
    index++;
    showQuestion();
  }

  function setLevel(lv) {
    level = lv;
    document.querySelectorAll('#pracLevels .chip').forEach(c =>
      c.classList.toggle('active', parseInt(c.dataset.level, 10) === lv));
    newRound();
  }

  function init() {
    document.querySelectorAll('#pracLevels .chip').forEach(chip =>
      chip.addEventListener('click', () =>
        setLevel(parseInt(chip.dataset.level, 10))));

    document.getElementById('qAudio').addEventListener('click', e => {
      if (current) {
        Speech.speak(current.w);
        const b = e.currentTarget;
        b.classList.add('playing');
        setTimeout(() => b.classList.remove('playing'), 700);
      }
    });
    document.getElementById('qNext').addEventListener('click', next);
    document.getElementById('qRestart').addEventListener('click', newRound);

    newRound();
  }

  return {
    init, setLevel, muted: false,
    /* voice-command hooks */
    replay: () => current && Speech.speak(current.w),
    voiceNext: () => {
      if (answered) next();
      else App.toast('Pick an answer first 🙂');
    }
  };
})();
