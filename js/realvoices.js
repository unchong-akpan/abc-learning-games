/* ===== realvoices.js — "Hear real people say it" (YouGlish widget) =====
   Borrows the YouGlish idea: instead of only a synthetic voice, play a
   real human clip from YouTube at the exact moment the word is spoken.
   Uses the official embed: https://youglish.com/public/emb/widget.js
   Restricted Mode is always ON (kid-safe). Needs an internet connection. */

const RealVoices = (function () {

  const SCRIPT_SRC = 'https://youglish.com/public/emb/widget.js';

  let ready = false, loading = null, widget = null, currentWord = '';

  /* Map our accent picker → YouGlish accent codes.
     There is no Nigerian filter on YouGlish, so en-NG (and auto) listens
     to all English accents. */
  function accentParam(accent) {
    switch (accent) {
      case 'en-US': return 'us';
      case 'en-GB': return 'uk';
      case 'en-AU': return 'aus';
      default:     return null;      // en-NG / auto → all English accents
    }
  }

  function status(msg, cls) {
    const el = document.getElementById('rvStatus');
    if (!el) return;
    el.textContent = msg;
    el.className = 'rv-status' + (cls ? ' ' + cls : '');
  }

  function showError() {
    status('😕 Real voices could not load — you need an internet connection. ' +
           'Use the 🔊 voice above, or open YouGlish directly.', 'bad');
  }

  function loadScript() {
    if (ready) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      window.onYouglishAPIReady = () => { ready = true; resolve(); };
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onerror = () => { loading = null; reject(new Error('load failed')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function ensureWidget() {
    if (widget) return widget;
    const host = document.getElementById('rvWidget');
    const width = Math.max(280, Math.min(760, (host && host.clientWidth) || 640));
    widget = new YG.Widget('rvWidget', {
      width: width,
      components: 1 + 4 + 8 + 16 + 64,   // search · title · caption · speed · controls
      autoStart: 1,
      restrictionMode: 1,                // kids: Restricted Mode ON
      captionSize: 26,
      backgroundColor: '#ffffff',
      titleColor: '#3b2a6b',
      captionColor: '#2d2250',
      markerColor: '#ffe066',
      queryColor: '#6c4cf1',
      events: {
        onFetchDone(e) {
          if (!e.totalResult) {
            status('No real-person clips found for “' + currentWord + '”. ' +
                   'Try the 🐢 slow voice above.', 'bad');
          } else {
            status('🎬 ' + e.totalResult + ' real clips found — listen and repeat!', 'ok');
          }
        },
        onVideoChange(e) {
          const c = document.getElementById('rvCount');
          if (c) c.textContent = 'Clip ' + ((e.trackNumber || 0) + 1);
        },
        onError() { showError(); }
      }
    });
    return widget;
  }

  /* Find and play real-person clips of a word */
  function play(word) {
    word = String(word || '').trim();
    if (!word) { App.toast('Type a word first 🙂'); return; }
    currentWord = word;

    const card = document.getElementById('rvCard');
    if (card) { card.hidden = false; card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    document.getElementById('rvWord').textContent = word;
    const c = document.getElementById('rvCount');
    if (c) c.textContent = '';
    status('🎬 Finding real people saying “' + word + '”…');

    loadScript().then(() => {
      try {
        const w = ensureWidget();
        const acc = accentParam(typeof Speech !== 'undefined' && Speech.accent ? Speech.accent() : 'en-NG');
        if (acc) w.fetch(word, 'english', acc);
        else     w.fetch(word, 'english');
      } catch (err) { showError(); }
    }).catch(showError);
  }

  function control(fn) {
    return () => { if (widget) { try { fn(widget); } catch (e) { /* ignore */ } } };
  }

  function init() {
    const btn = document.getElementById('pReal');
    if (btn) btn.addEventListener('click', () => play(Pronounce.word()));
    const $ = id => document.getElementById(id);
    if ($('rvPrev'))   $('rvPrev').addEventListener('click', control(w => w.previous()));
    if ($('rvNext'))   $('rvNext').addEventListener('click', control(w => w.next()));
    if ($('rvReplay')) $('rvReplay').addEventListener('click', control(w => w.replay()));
    if ($('rvSlow'))   $('rvSlow').addEventListener('click', control(w => w.setSpeed(0.7)));
    if ($('rvNormal')) $('rvNormal').addEventListener('click', control(w => w.setSpeed(1)));
  }

  return { init, play, accentParam };
})();
