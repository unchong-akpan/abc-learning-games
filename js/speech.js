/* ===== speech.js — text-to-speech + syllable engine ===== */

const Speech = (function () {

  /* ---------- Voices ---------- */
  let voices = [];
  function loadVoices() {
    if ('speechSynthesis' in window) voices = window.speechSynthesis.getVoices();
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  /* Rank English voices: natural/neural voices first, robotic ones last.
     Voices matching the chosen accent rise to the top. */
  function voiceScore(v) {
    const n = String(v.name || '').toLowerCase();
    const l = String(v.lang || '').toLowerCase();
    if (!l.startsWith('en')) return -1;
    let s = 0;
    const acc = accent();
    if (acc !== 'auto' && l.startsWith(acc)) s += 90;   // accent match wins
    else if (l.startsWith('en-ng'))          s += 15;   // Nigerian voices always favoured a little
    if (/natural|neural/.test(n))        s += 100;   // Edge/Chrome online voices
    if (/google (us english|uk english)/.test(n)) s += 70;
    if (/aria|jenny|guy|ava|sonny|mia|ryan|amara|natalie|chizaram|olusegun|abeo/.test(n)) s += 40;
    if (/samantha|karen|moira|tessa|fiona|serena|victoria|allison/.test(n)) s += 30;
    if (/zira|hazel|david|mark|fred|luke|heather/.test(n)) s -= 25;  // older robotic SAPI
    if (/compact/.test(n))               s -= 50;
    if (/en-us/.test(l))                 s += 10;
    else if (/en-gb/.test(l))            s += 5;
    return s;
  }

  function englishVoices() {
    return voices
      .filter(v => /^en(-|_|$)/i.test(v.lang || ''))
      .slice()
      .sort((a, b) => voiceScore(b) - voiceScore(a));
  }

  const VOICE_KEY = 'abc_voice';
  const ACCENT_KEY = 'abc_accent';

  /* ---------- Accent (Nigerian English by default) ----------
     The accent picks which voices rise to the top and which language
     the microphone listens for. Falls back gracefully when the device
     has no voice for that accent. */
  const ACCENTS = [
    { id: 'en-NG', label: '🇳🇬 Nigerian English' },
    { id: 'en-US', label: '🇺🇸 American English' },
    { id: 'en-GB', label: '🇬🇧 British English' },
    { id: 'en-AU', label: '🇦🇺 Australian English' },
    { id: 'auto',  label: '🌐 Auto (device default)' }
  ];

  function accent() {
    try {
      const a = localStorage.getItem(ACCENT_KEY);
      if (a && ACCENTS.some(x => x.id === a)) return a;
    } catch (e) { /* private mode */ }
    return 'en-NG';                       // default: Nigerian English
  }

  function setAccent(id) {
    try { localStorage.setItem(ACCENT_KEY, id); } catch (e) { /* private mode */ }
    /* drop the hand-picked voice so the new accent can choose its own */
    try { localStorage.removeItem(VOICE_KEY); } catch (e) { /* ignore */ }
  }

  function pickVoice() {
    const saved = (() => { try { return localStorage.getItem(VOICE_KEY); } catch (e) { return null; } })();
    const en = englishVoices();
    if (saved) {
      const match = en.find(v => v.name === saved);
      if (match) return match;
    }
    return en[0] || null;
  }

  function setVoice(name) {
    try { localStorage.setItem(VOICE_KEY, name); } catch (e) { /* private mode */ }
  }

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  /* Chrome sometimes pauses synthesis mid-sentence — nudge it back. */
  let watchdog = null;
  function startWatchdog(u) {
    stopWatchdog();
    const prevEnd = u.onend, prevErr = u.onerror;
    u.onend = () => { stopWatchdog(); if (prevEnd) prevEnd(); };
    u.onerror = () => { stopWatchdog(); if (prevErr) prevErr(); };
    let ticks = 0;
    watchdog = setInterval(() => {
      ticks++;
      if (ticks > 40) { stopWatchdog(); return; }          // safety: 20s max
      if (supported && window.speechSynthesis.paused) window.speechSynthesis.resume();
    }, 500);
  }
  function stopWatchdog() {
    if (watchdog) { clearInterval(watchdog); watchdog = null; }
  }

  /* Speak text aloud. opts: {rate, pitch, onend}
     Default pace is a calm 0.92 — not too fast, not stuttery-slow. */
  function speak(text, opts) {
    opts = opts || {};
    if (!supported) { if (opts.onend) opts.onend(); return false; }

    const u = new SpeechSynthesisUtterance(String(text));
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v && v.lang ? v.lang : 'en-US';
    u.rate = opts.rate != null ? opts.rate : 0.92;
    u.pitch = opts.pitch != null ? opts.pitch : 1.0;
    u.volume = 1;
    if (opts.onend) {
      u.onend = opts.onend;
      u.onerror = opts.onend;
    }
    startWatchdog(u);

    /* tell the voice-command listener to ignore our own audio for a moment
       (otherwise it would hear the app's voice and "obey" itself) */
    if (typeof window !== 'undefined') {
      window.__speechUntil = Date.now() +
        Math.max(900, Math.round(String(text).length * 85 / u.rate) + 350);
    }

    /* cancel → tiny gap → speak: avoids the clipped/choppy restart */
    window.speechSynthesis.cancel();
    setTimeout(() => {
      window.speechSynthesis.speak(u);
    }, 70);
    return true;
  }

  /* Stop any speech in progress (also used before playing letter-sound clips). */
  function stop() {
    stopWatchdog();
    if (supported) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  }

  /* Spell a word letter by letter: "B, E, A, U…" */
  function spellOut(word, opts) {
    const letters = String(word).replace(/[^A-Za-z]/g, '').toUpperCase().split('');
    return speak(letters.join(', '), Object.assign({ rate: 0.85 }, opts || {}));
  }

  /* ============================================================
     Syllable engine (lightweight, rule-based — no dictionary).

     1. Vowel runs are split into graphemes (ea, oo, … stay together;
        "ua", "io" split apart — hiatus).
     2. A silent trailing "e" is dropped, unless it forms a syllabic
        "…le" (table, little) or a vowel digraph (tree, blue).
     3. The suffix …tion / …sion / …cian / …tious … counts as one
        syllable.
     4. Boundaries between vowel cores:
        - no consonants between  → split right between them
        - one consonant          → OPEN_SINGLE ? ba-by : bab-y
        - two or more            → keep a legal onset for the next
                                   syllable; never split ck / sh / ch /
                                   th / ph / wh / qu digraphs.
     5. A syllable is never a single letter if it can be closed instead.

     The built-in word bank may override any result with an `s` field.
     ============================================================ */

  const OPEN_SINGLE = true;   // true: ba-by, wa-ter  ·  false: bab-y, wat-er

  const DIPH = new Set([
    'ea','ee','ei','eu','ie','oa','oe','oi','oo','ou','oy',
    'ai','ay','au','aw','ew','ue','ui','ey','uy','eo','ye'
  ]);

  const NEVER_SPLIT = ['ck','sh','ch','th','ph','wh','qu'];   // keep together

  const ONSET2 = new Set([
    'bl','br','cl','cr','dr','fl','fr','gl','gr','pl','pr',
    'sc','sk','sl','sm','sn','sp','st','sw','tr','tw',
    'ch','sh','wh','th','qu','gn','kn','wr','pn','sf'
  ]);
  const ONSET3 = new Set(['str','spr','scr','shr','spl','squ','thr','chr','sch']);

  function legalOnset(s) {
    if (s.length <= 1) return true;
    if (s.length === 2) return ONSET2.has(s);
    if (s.length === 3) return ONSET3.has(s);
    return false;
  }

  function chunk(input) {
    let word = String(input).toLowerCase().replace(/[^a-z]/g, '');
    if (word.length <= 3) return [word];

    /* 1. vowel runs → graphemes */
    let groups = [];
    const re = /[aeiouy]+/g;
    let m;
    while ((m = re.exec(word)) !== null) {
      const str = m[0], s = m.index;
      let start = 0;
      for (let i = 1; i < str.length; i++) {
        if (!DIPH.has(str[i - 1] + str[i])) {
          groups.push([s + start, s + i]);
          start = i;
        }
      }
      groups.push([s + start, s + str.length]);
    }
    if (!groups.length) return [word];

    /* 2. silent trailing e */
    let syllabicLe = false;
    const last = groups[groups.length - 1];
    const trailingE = word.endsWith('e') && last[0] === word.length - 1 &&
                      last[1] - last[0] === 1 && groups.length > 1;
    if (trailingE) {
      syllabicLe = /[^aeiouy]le$/.test(word);
      const digraphEnd = /(ee|ae|ie|oe|ue|ye)$/.test(word);
      if (!syllabicLe && !digraphEnd) groups = groups.slice(0, -1);
    }
    if (!groups.length) groups = [[0, word.length]];

    /* 3. …tion / …sion / …cian / …tious suffix = one syllable */
    const sm = word.match(/(?:tion|sion|cian|cial|tial|tious|sious|cious)$/);
    if (sm) {
      const from = word.length - sm[0].length;
      let i = groups.length;
      while (i > 0 && groups[i - 1][0] >= from) i--;
      if (i > 0 && i < groups.length) {
        groups = groups.slice(0, i)
          .concat([[groups[i][0], groups[groups.length - 1][1]]]);
      }
    }

    /* 4. boundaries */
    const bounds = [0];
    for (let i = 0; i < groups.length - 1; i++) {
      const gapStart = groups[i][1], nextStart = groups[i + 1][0];
      const span = nextStart - gapStart;
      const syllabicPair = syllabicLe && i === groups.length - 2;
      let b;

      if (span <= 0) {
        b = nextStart;                                     // radio: ra-di-o
      } else if (syllabicPair) {
        /* …Cle: lit-tle, ap-ple, ta-ble, peo-ple */
        const gap = word.slice(gapStart, nextStart);
        b = (span === 2 && legalOnset(gap)) ? gapStart : gapStart + 1;
      } else if (span === 1) {
        b = OPEN_SINGLE ? gapStart : gapStart + 1;          // ba-by / bab-y
      } else {
        const two = word.slice(gapStart, gapStart + 2);
        if (NEVER_SPLIT.includes(two)) {
          b = Math.min(gapStart + 2, nextStart);            // chick-en, teach-er
        } else {
          b = gapStart + 1;                                 // af-ter, mor-ning
          while (b < nextStart && !legalOnset(word.slice(b, nextStart))) b++;
        }
      }

      /* 5. never leave a one-letter syllable if it can be closed */
      if (span >= 1 && b - bounds[bounds.length - 1] < 2) {
        const closed = gapStart + 1;
        if (closed > b && closed <= nextStart) b = closed;
      }

      if (b > bounds[bounds.length - 1]) bounds.push(b);
    }
    bounds.push(word.length);

    const segs = [];
    for (let i = 0; i < bounds.length - 1; i++) {
      const s = word.slice(bounds[i], bounds[i + 1]);
      if (s) segs.push(s);
    }
    return segs.length ? segs : [word];
  }

  /* Built-in words may carry a hand-checked syllable string (`s` field). */
  function hyphenate(input) {
    const w = String(input);
    if (typeof WORD_BANK !== 'undefined') {
      const e = WORD_BANK.find(x => x.w.toLowerCase() === w.toLowerCase());
      if (e && e.s) return e.s;
    }
    return chunk(w).join('-');
  }

  function syllableCount(input) { return hyphenate(input).split('-').length; }

  return {
    supported, speak, stop, spellOut, chunk, hyphenate, syllableCount,
    englishVoices, setVoice, accent, setAccent, ACCENTS,
    currentVoice: () => { const v = pickVoice(); return v ? v.name : ''; },
    hasAccentVoice: (id) => voices.some(v =>
      /^en(-|_|$)/i.test(v.lang || '') && String(v.lang || '').toLowerCase().startsWith(id || 'en-ng'))
  };
})();
