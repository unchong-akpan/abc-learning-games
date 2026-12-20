/* ===== pronounce.js — type any word and hear it ===== */

const Pronounce = (function () {

  let currentWord = '';

  function bankEntry(word) {
    return WORD_BANK.find(e => e.w.toLowerCase() === word.toLowerCase());
  }

  function show(word) {
    word = String(word).trim();
    if (!word) { App.toast('Type a word first 🙂'); return; }

    const entry = bankEntry(word);
    if (entry) word = entry.w;          // show the proper capitalisation (February)
    currentWord = word;

    document.getElementById('pWord').textContent = word;
    document.getElementById('pSyl').textContent = Speech.hyphenate(word);

    /* letter chips: B E A U T I F U L */
    const letters = document.getElementById('pLetters');
    letters.innerHTML = '';
    word.replace(/[^A-Za-z]/g, '').toUpperCase().split('').forEach(ch => {
      const span = document.createElement('span');
      span.className = 'letter';
      span.textContent = ch;
      letters.appendChild(span);
    });

    const meaning = document.getElementById('pMeaning');
    const example = document.getElementById('pExample');
    const note = document.getElementById('pNote');

    if (entry) {
      meaning.textContent = entry.m || '';
      example.textContent = entry.ex ? '“' + entry.ex + '”' : '';
      note.textContent = '';
    } else {
      meaning.textContent = '';
      example.textContent = '';
      note.textContent = 'Not in our built-in word list — but you can still hear it! ' +
        'Open 🔍 Word Explorer for the full meaning.';
    }

    document.getElementById('pResult').hidden = false;
    document.getElementById('micBox').hidden = true;   // fresh word → reset mic panel
    stopSyl();
    Speech.speak(word);
  }

  /* ---------- microphone practice ---------- */
  function normalize(s) {
    return String(s).toLowerCase().replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function similarity(target, candidate) {
    if (!candidate) return 0;
    if (candidate === target) return 100;
    const d = levenshtein(target, candidate);
    return Math.round((1 - d / Math.max(target.length, candidate.length)) * 100);
  }

  /* Score the best interpretation of what the child said.
     Also returns `attempt` — the exact word/phrase that matched best,
     used for the letter-by-letter correction. */
  function scoreSpeech(target, alternatives) {
    const t = normalize(target);
    let best = 0, heard = alternatives[0] || '', attempt = '';
    alternatives.forEach(alt => {
      const n = normalize(alt);
      let s = 0, a = '';
      if (n === t || n.includes(t)) {
        s = 100; a = t;
      } else {
        [n].concat(n.split(' ').filter(Boolean)).forEach(c => {
          const v = similarity(t, c);
          if (v > s) { s = v; a = c; }
        });
      }
      if (s > best) { best = s; heard = alt; attempt = a; }
    });
    return { score: Math.min(100, best), heard: heard.trim(), attempt };
  }

  function lettersOnly(s) { return String(s).toLowerCase().replace(/[^a-z]/g, ''); }

  /* Align the attempt against the target word; returns one mark per
     target letter: 'ok' (heard correctly) or 'bad' (missed/wrong). */
  function align(target, attempt) {
    const m = target.length, n = attempt.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j - 1] + (target[i - 1] === attempt[j - 1] ? 0 : 1),
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1);
      }
    }
    const marks = new Array(m).fill('bad');
    let i = m, j = n;
    while (i > 0 || j > 0) {
      const diag = (i > 0 && j > 0)
        ? dp[i - 1][j - 1] + (target[i - 1] === attempt[j - 1] ? 0 : 1)
        : Infinity;
      const up = i > 0 ? dp[i - 1][j] + 1 : Infinity;      // letter missed
      const left = j > 0 ? dp[i][j - 1] + 1 : Infinity;    // extra letter said
      if (dp[i][j] === up && up <= diag) {
        i--;                                              // mark the LATER letter missed
      } else if (i > 0 && j > 0 && dp[i][j] === diag) {
        if (target[i - 1] === attempt[j - 1]) marks[i - 1] = 'ok';
        i--; j--;
      } else {
        j--;
      }
    }
    return marks;
  }

  const PRAISE = [
    [95, '🌟 Perfect! You said it like a star!'],
    [80, '⭐ Great job — very close!'],
    [65, '👏 Good try! Listen once more, then try again.'],
    [0,  '💪 Keep practicing! You will get it!']
  ];

  function micError(err) {
    switch (err) {
      case 'not-allowed':
      case 'service-not-allowed':
        return '😕 I need the microphone! Click the 🔒 in the address bar and allow the mic.';
      case 'no-speech':
        return '😶 I didn’t hear anything — press 🎤 Try again and speak clearly.';
      case 'audio-capture':
        return '🎧 No microphone found on this device.';
      case 'network':
        return '🌐 Voice checking needs an internet connection.';
      case 'unsupported':
        return '🎤 This browser can’t listen — try Chrome or Edge.';
      default:
        return '😕 I couldn’t hear that — please try again.';
    }
  }

  function renderResult(r) {
    document.getElementById('micStatus').textContent = 'Here’s how you said it:';
    document.getElementById('micPct').textContent = r.score + '%';
    const fill = document.getElementById('micFill');
    requestAnimationFrame(() => { fill.style.width = r.score + '%'; });
    const tier = PRAISE.find(t => r.score >= t[0]);
    document.getElementById('micMsg').textContent = tier[1];
    const heard = normalize(r.heard);
    document.getElementById('micHeard').textContent =
      (heard && heard !== normalize(currentWord)) ? 'I heard: “' + r.heard + '”' : '';

    renderCorrection(r);

    App.markPracticed(currentWord);
    if (r.score >= 80) { App.addStars(1); App.markCorrect(); }
  }

  /* ---------- correction display ---------- */
  let lastSegs = [];
  let sylRun = 0;
  function stopSyl() { sylRun++; }

  function targetSegments() {
    const target = lettersOnly(currentWord);
    const hy = Speech.hyphenate(currentWord);
    return lettersOnly(hy) === target ? hy.split('-') : Speech.chunk(target);
  }

  function playSyllables(segs) {
    stopSyl();
    const run = sylRun;
    const step = i => {
      if (run !== sylRun || i >= segs.length) return;
      Speech.speak(segs[i], {
        rate: 0.7,
        onend: () => { if (run === sylRun) setTimeout(() => step(i + 1), 400); }
      });
    };
    step(0);
  }

  function renderCorrection(r) {
    const diffBox = document.getElementById('micDiff');
    const sylBox = document.getElementById('micSyls');
    const tip = document.getElementById('micTip');
    diffBox.innerHTML = ''; diffBox.hidden = true;
    sylBox.innerHTML = ''; sylBox.hidden = true;
    tip.textContent = '';

    const target = lettersOnly(currentWord);
    const attempt = lettersOnly(r.attempt || '');
    lastSegs = targetSegments();

    /* very low score → the transcript is unreliable, just advise listening */
    if (r.score < 40 || !attempt) {
      if (r.score >= 95) tip.textContent = '🎉 Every letter matched — perfect!';
      else if (attempt) tip.textContent =
        'I heard “' + r.attempt + '”. Listen to the word once more, then try again.';
      return;
    }

    const marks = align(target, attempt);

    /* letter chips: green = heard right, red = missed or wrong */
    diffBox.hidden = false;
    target.split('').forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch.toUpperCase();
      s.className = 'mic-letter ' + (marks[i] === 'ok' ? 'd-ok' : 'd-bad');
      diffBox.appendChild(s);
    });

    /* syllable chips — click one to hear that part alone */
    let idx = 0, firstBad = null;
    lastSegs.forEach(seg => {
      let bad = false;
      for (let k = 0; k < seg.length; k++) if (marks[idx + k] !== 'ok') bad = true;
      const b = document.createElement('button');
      b.className = 'syl-chip ' + (bad ? 'bad' : 'ok');
      b.textContent = (bad ? '❌ ' : '✅ ') + seg;
      b.title = 'Hear this part';
      b.addEventListener('click', () => { stopSyl(); Speech.speak(seg, { rate: 0.7 }); });
      sylBox.appendChild(b);
      if (bad && !firstBad) firstBad = seg;
      idx += seg.length;
    });
    sylBox.hidden = false;

    if (r.score >= 95) {
      tip.textContent = '🎉 Every letter matched — perfect!';
    } else if (firstBad) {
      tip.textContent = 'Focus on “' + firstBad +
        '” — tap a syllable to hear it on its own, then say the whole word again.';
    } else {
      tip.textContent = 'Almost there — say the whole word again with me.';
    }
  }

  function startMic() {
    if (!currentWord) { App.toast('Type a word first 🙂'); return; }
    if (!Listen.supported) { App.toast('🎤 Microphone practice needs Chrome or Edge'); return; }

    const box    = document.getElementById('micBox');
    const status = document.getElementById('micStatus');
    const btn    = document.getElementById('pMic');
    box.hidden = false;
    stopSyl();
    VoiceCmd.pause();                       // don't compete with the mic practice
    document.getElementById('micPct').textContent = '';
    document.getElementById('micMsg').textContent = '';
    document.getElementById('micHeard').textContent = '';
    document.getElementById('micTip').textContent = '';
    document.getElementById('micDiff').hidden = true;
    document.getElementById('micSyls').hidden = true;
    document.getElementById('micFill').style.width = '0%';
    status.textContent = '🎤 Listening… say “' + currentWord + '”';
    status.classList.add('listening');
    btn.classList.add('listening');
    btn.disabled = true;

    let done = false, released = false;
    const release = () => { if (!released) { released = true; VoiceCmd.resume(); } };
    Listen.start({
      onResult(alts) {
        done = true;
        renderResult(scoreSpeech(currentWord, alts));
      },
      onError(err) {
        if (done) return;
        done = true;
        status.classList.remove('listening');
        status.textContent = micError(err);
        release();
      },
      onEnd() {
        status.classList.remove('listening');
        btn.classList.remove('listening');
        btn.disabled = false;
        if (!done) status.textContent = '😶 I didn’t hear anything — press 🎤 Try again.';
        release();
      }
    });
  }

  function init() {
    /* accent picker (Nigerian English by default) */
    const accentSel = document.getElementById('pAccent');
    if (accentSel && Speech.ACCENTS) {
      Speech.ACCENTS.forEach(a => {
        const o = document.createElement('option');
        o.value = a.id;
        o.textContent = a.label;
        accentSel.appendChild(o);
      });
      accentSel.value = Speech.accent();
      accentSel.addEventListener('change', () => {
        Speech.setAccent(accentSel.value);
        const w = document.getElementById('pInput').value.trim();
        Speech.speak(w || 'Hello! This is how I sound.');
        if (accentSel.value !== 'auto' && !Speech.hasAccentVoice(accentSel.value)) {
          App.toast('No ' + accentSel.value + ' voice on this device — using the closest English voice. ' +
                    'The microphone is still listening for ' + accentSel.value + '.');
        }
      });
    }

    /* voice picker */
    const sel = document.getElementById('pVoice');
    const hint = document.getElementById('pVoiceHint');
    function fillVoices() {
      const list = Speech.englishVoices();
      const cur = Speech.currentVoice();
      sel.innerHTML = '';
      list.forEach(v => {
        const o = document.createElement('option');
        o.value = v.name;
        o.textContent = v.name + ' (' + v.lang + ')';
        sel.appendChild(o);
      });
      if (cur) sel.value = cur;
      hint.textContent = list.length
        ? 'Tip: “Natural” or “Google” voices sound the smoothest.'
        : 'No English voice found on this device.';
    }
    fillVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', fillVoices);
    }
    sel.addEventListener('change', () => {
      Speech.setVoice(sel.value);
      const w = document.getElementById('pInput').value.trim();
      Speech.speak(w || 'Hello! This is how I sound.');
    });

    /* sample word chips */
    const chips = document.getElementById('pChips');
    SAMPLE_WORDS.forEach(w => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = w;
      b.addEventListener('click', () => {
        document.getElementById('pInput').value = w;
        show(w);
      });
      chips.appendChild(b);
    });

    document.getElementById('pGo').addEventListener('click', () =>
      show(document.getElementById('pInput').value));

    document.getElementById('pInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') show(e.target.value);
    });

    document.getElementById('pHear').addEventListener('click', () =>
      Speech.speak(currentWord));
    document.getElementById('pSlow').addEventListener('click', () =>
      Speech.speak(currentWord, { rate: 0.72 }));
    document.getElementById('pSpellOut').addEventListener('click', () =>
      Speech.spellOut(currentWord));

    /* microphone practice */
    const micBtn = document.getElementById('pMic');
    if (!Listen.supported) {
      micBtn.hidden = true;
      document.getElementById('pMicNote').textContent =
        '🎤 Microphone practice needs Chrome or Edge — spelling and quizzes work everywhere.';
    }
    micBtn.addEventListener('click', startMic);
    document.getElementById('pMicAgain').addEventListener('click', startMic);
    document.getElementById('pMicHear').addEventListener('click', () => {
      stopSyl();
      Speech.speak(currentWord);
    });
    document.getElementById('pMicSyl').addEventListener('click', () => {
      if (lastSegs.length) playSyllables(lastSegs);
    });

    document.getElementById('pToSpell').addEventListener('click', () => {
      Spell.loadWord(currentWord);
      App.go('spell');
    });
  }

  return {
    init, show, scoreSpeech, align,
    /* voice-command hooks */
    word:    () => currentWord,
    repeat:  () => currentWord && Speech.speak(currentWord),
    slow:    () => currentWord && Speech.speak(currentWord, { rate: 0.72 }),
    spellIt: () => currentWord && Speech.spellOut(currentWord),
    mic:     () => startMic()
  };
})();
