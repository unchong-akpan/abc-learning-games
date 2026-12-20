/* ===== listen.js — microphone speech recognition (Web Speech API) ===== */

const Listen = (function () {

  const SR = (typeof window !== 'undefined') &&
             (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supported = !!SR;

  let rec = null;
  let timer = null;

  /* Language code for the microphone / recognition.
     Uses the chosen accent (Nigerian English by default), falling back
     to the device language when the accent is "auto". */
  function preferredLang() {
    if (typeof Speech !== 'undefined' && Speech.accent) {
      const a = Speech.accent();
      if (a && a !== 'auto') return a;
    }
    const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en-US';
    return /^en(-|_|$)/i.test(nav) ? nav : 'en-US';
  }

  /* Start listening once.
     opts: { onResult(alternatives[]), onError(code), onEnd(), timeout } */
  function start(opts) {
    opts = opts || {};
    if (!supported) { if (opts.onError) opts.onError('unsupported'); return false; }

    stop();
    rec = new SR();
    rec.lang = opts.lang || preferredLang();
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.continuous = false;

    let delivered = false;
    let errored = false;

    rec.onresult = e => {
      delivered = true;
      const alts = [];
      const results = e.results[0];
      for (let i = 0; i < results.length; i++) alts.push(results[i].transcript);
      if (opts.onResult) opts.onResult(alts);
    };
    rec.onerror = e => {
      errored = true;
      if (opts.onError) opts.onError(e.error || 'unknown');
    };
    rec.onend = () => {
      clearTimeout(timer);
      if (!delivered && !errored && opts.onError) opts.onError('no-speech');
      if (opts.onEnd) opts.onEnd();
      rec = null;
    };

    try {
      rec.start();
    } catch (err) {
      rec = null;
      if (opts.onError) opts.onError('busy');
      return false;
    }

    /* safety stop so the mic never stays open forever */
    timer = setTimeout(() => { try { rec && rec.stop(); } catch (e) {} },
                      opts.timeout || 7000);
    return true;
  }

  function stop() {
    clearTimeout(timer);
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
  }

  return { supported, start, stop, preferredLang };
})();
