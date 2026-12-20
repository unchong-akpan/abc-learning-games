/* ===== main.js — router, progress storage, app wiring ===== */

const App = (function () {

  const KEY_STARS   = 'abc_stars';
  const KEY_WORDS   = 'abc_words_practised';
  const KEY_CORRECT = 'abc_correct_answers';

  /* ---------- storage ---------- */
  function read(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }

  function stats() {
    return {
      stars:   read(KEY_STARS, 0),
      words:   read(KEY_WORDS, []).length,
      correct: read(KEY_CORRECT, 0)
    };
  }

  function addStars(n) {
    write(KEY_STARS, read(KEY_STARS, 0) + n);
    updateBadges();
  }

  function markPracticed(word) {
    const list = read(KEY_WORDS, []);
    const w = String(word).toLowerCase();
    if (!list.includes(w)) { list.push(w); write(KEY_WORDS, list); }
    updateBadges();
  }

  function markCorrect() {
    write(KEY_CORRECT, read(KEY_CORRECT, 0) + 1);
    updateBadges();
  }

  function updateBadges() {
    const s = stats();
    const star = document.getElementById('starCount');
    if (star) star.textContent = s.stars;
    if (document.querySelector('.view[data-view="home"]').classList.contains('active')) {
      Home.renderStats();
    }
  }

  /* ---------- router ---------- */
  function go(route) {
    const views = document.querySelectorAll('.view');
    let found = false;
    views.forEach(v => {
      const active = v.dataset.view === route;
      v.classList.toggle('active', active);
      if (active) found = true;
    });
    if (!found) return;
    document.querySelectorAll('.tab').forEach(t =>
      t.classList.toggle('active', t.dataset.route === route));
    if (route === 'home') Home.renderStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startLevel(level) {
    Practice.setLevel(level);
    go('practice');
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ---------- boot ---------- */
  function init() {
    document.querySelectorAll('.tab').forEach(t =>
      t.addEventListener('click', () => go(t.dataset.route)));

    Home.init();
    Letters.init();
    Pronounce.init();
    RealVoices.init();
    Spell.init();
    Practice.init();
    Explorer.init();
    VoiceCmd.init();

    updateBadges();

    if (!Speech.supported) {
      toast('Your browser has no speech voice — spelling and quizzes still work! 🔇');
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { go, startLevel, stats, addStars, markPracticed, markCorrect, toast };
})();
