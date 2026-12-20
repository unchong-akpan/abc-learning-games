/* ===== explorer.js — look up any word: syllables, meaning, example ===== */

const Explorer = (function () {

  let currentWord = '';
  let currentEntry = null;   // {w, m, ex} if known locally or from the dictionary

  function bankEntry(word) {
    return WORD_BANK.find(e => e.w.toLowerCase() === word.toLowerCase());
  }

  function renderLetters(word) {
    const box = document.getElementById('xLetters');
    box.innerHTML = '';
    word.replace(/[^A-Za-z]/g, '').toUpperCase().split('').forEach(ch => {
      const s = document.createElement('span');
      s.className = 'letter';
      s.textContent = ch;
      box.appendChild(s);
    });
  }

  function showLocal(entry) {
    document.getElementById('xWord').textContent = entry.w;
    document.getElementById('xIpa').textContent = '';
    document.getElementById('xSyl').textContent = Speech.hyphenate(entry.w);
    renderLetters(entry.w);
    document.getElementById('xNote').textContent =
      entry.lv ? LEVELS[entry.lv].name + ' word · ' + LEVELS[entry.lv].hint : '';
    const defs = document.getElementById('xDefs');
    defs.innerHTML = '';
    if (entry.m) {
      defs.innerHTML =
        '<div class="def"><div class="pos">meaning</div>' +
        '<div class="text">' + escapeHtml(entry.m) + '</div>' +
        (entry.ex ? '<div class="ex">“' + escapeHtml(entry.ex) + '”</div>' : '') +
        '</div>';
    }
    currentEntry = entry;
  }

  function showLoading(word) {
    document.getElementById('xResult').hidden = false;
    document.getElementById('xWord').textContent = word;
    document.getElementById('xIpa').textContent = '';
    document.getElementById('xSyl').textContent = Speech.hyphenate(word);
    renderLetters(word);
    document.getElementById('xNote').textContent = '';
    document.getElementById('xDefs').innerHTML = '<p class="loading">🔎 Looking up the meaning…</p>';
  }

  function showNotFound(word) {
    currentEntry = { w: word, m: '', ex: '' };
    document.getElementById('xNote').textContent =
      'We could not find a definition for “' + word + '”. It may be a name, a place or a very rare word — ' +
      'but you can still hear it and see how it is spelled and syllabified above. 👆';
    document.getElementById('xDefs').innerHTML = '';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function fetchDictionary(word) {
    const res = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' +
      encodeURIComponent(word.toLowerCase()), { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) return null;

    const ipa = data[0].phonetic ||
      (data[0].phonetics || []).map(p => p.text).find(Boolean) || '';

    const defs = [];
    (data[0].meanings || []).slice(0, 3).forEach(meaning => {
      (meaning.definitions || []).slice(0, 2).forEach(d => {
        defs.push({ pos: meaning.partOfSpeech, text: d.definition, ex: d.example || '' });
      });
    });
    if (!defs.length) return null;
    return { ipa, defs };
  }

  async function open(word) {
    word = String(word || '').trim();
    if (!word) { App.toast('Type a word to explore 🔎'); return; }
    const local = bankEntry(word);
    if (local) word = local.w;          // proper capitalisation (February)
    currentWord = word;
    document.getElementById('xInput').value = word;
    App.go('explorer');
    showLoading(word);

    if (local) { showLocal(local); Speech.speak(word); return; }

    try {
      const remote = await fetchDictionary(word);
      if (!remote) { showNotFound(word); return; }
      document.getElementById('xIpa').textContent = remote.ipa;
      currentEntry = { w: word, m: '', ex: '' };
      const defs = document.getElementById('xDefs');
      defs.innerHTML = remote.defs.map(d =>
        '<div class="def"><div class="pos">' + escapeHtml(d.pos) + '</div>' +
        '<div class="text">' + escapeHtml(d.text) + '</div>' +
        (d.ex ? '<div class="ex">“' + escapeHtml(d.ex) + '”</div>' : '') +
        '</div>').join('');
      document.getElementById('xNote').textContent =
        'Not in our built-in list, but found in the online dictionary. 🌍';
      Speech.speak(word);
    } catch (err) {
      document.getElementById('xNote').textContent =
        'No internet connection, so we could not look up the meaning. ' +
        'You can still hear the word and see its syllables above. 📡';
      document.getElementById('xDefs').innerHTML = '';
      currentEntry = { w: word, m: '', ex: '' };
    }
  }

  function init() {
    const chips = document.getElementById('xChips');
    SAMPLE_WORDS.forEach(w => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = w;
      b.addEventListener('click', () => open(w));
      chips.appendChild(b);
    });

    document.getElementById('xGo').addEventListener('click', () =>
      open(document.getElementById('xInput').value));
    document.getElementById('xInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') open(e.target.value);
    });

    document.getElementById('xHear').addEventListener('click', () =>
      currentWord && Speech.speak(currentWord));
    document.getElementById('xSlow').addEventListener('click', () =>
      currentWord && Speech.speak(currentWord, { rate: 0.72 }));
    document.getElementById('xSpellOut').addEventListener('click', () =>
      currentWord && Speech.spellOut(currentWord));
  }

  return { init, open };
})();
