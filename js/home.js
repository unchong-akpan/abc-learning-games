/* ===== home.js — welcome screen, word of the day, stats ===== */

const Home = (function () {

  function wordOfTheDay() {
    const day = Math.floor(Date.now() / 86400000); // changes once a day
    return WORD_BANK[day % WORD_BANK.length];
  }

  let current = null;

  function renderWotd() {
    current = wordOfTheDay();
    document.getElementById('wotdWord').textContent = current.w;
    document.getElementById('wotdSyl').textContent = Speech.hyphenate(current.w);
    document.getElementById('wotdMeaning').textContent = current.m
      ? current.m + ' “' + current.ex + '”'
      : '';
  }

  function renderStats() {
    const s = App.stats();
    document.getElementById('statStars').textContent = s.stars;
    document.getElementById('statWords').textContent = s.words;
    document.getElementById('statCorrect').textContent = s.correct;
    document.getElementById('starCount').textContent = s.stars;
  }

  function init() {
    renderWotd();
    renderStats();

    document.getElementById('wotdHear').addEventListener('click', () =>
      Speech.speak(current.w));
    document.getElementById('wotdSlow').addEventListener('click', () =>
      Speech.speak(current.w, { rate: 0.72 }));
    document.getElementById('wotdExplore').addEventListener('click', () =>
      Explorer.open(current.w));

    /* quick action cards + level cards (tabs are wired in main.js) */
    document.querySelectorAll('.quick-card[data-route]').forEach(el =>
      el.addEventListener('click', () => App.go(el.dataset.route)));

    document.querySelectorAll('.level-card').forEach(el =>
      el.addEventListener('click', () => App.startLevel(parseInt(el.dataset.level, 10))));
  }

  return { init, renderStats, renderWotd };
})();
