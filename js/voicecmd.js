/* ===== voicecmd.js — talk to the app itself =====
   Say things like:
     "pronounce beautiful" · "spell cat" · "explore river"
     "home" · "practice" · "next" · "check" · "again" · "slow"
     "say it" (microphone test) · "help" · "stop listening"
*/

const VoiceCmd = (function () {

  const SR = (typeof window !== 'undefined') &&
             (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supported = !!SR;

  const HELP = 'Try: “pronounce cat”, “spell dog”, “explore river”, “sound out at”, “real voices”, ' +
               '“home”, “next”, “check”, “again”, “slow”, “help”, “stop listening”.';

  let on = false, rec = null, paused = 0;

  /* ---------- command parsing (pure — unit tested) ---------- */
  function matchCommand(raw) {
    let t = String(raw).toLowerCase()
      .replace(/[.,!?;:'"’]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!t) return null;
    let m;

    /* exact actions first (so "say it" / "say again" are not read as words) */
    if (/^(?:again|repeat|say\s+again|one\s+more\s+time|play\s+again)$/.test(t))
      return { cmd: 'again', arg: '' };
    if (/^(?:slow|slowly|say\s+slowly|more\s+slowly)$/.test(t))
      return { cmd: 'slow', arg: '' };
    if (/^(?:spell\s+it|spell\s+that|how\s+do\s+you\s+spell)$/.test(t))
      return { cmd: 'spellit', arg: '' };
    if (/^(?:say\s+it|microphone|mic|my\s+turn|test\s+my\s+pronunciation|listen\s+to\s+me)$/.test(t))
      return { cmd: 'mic', arg: '' };
    if (/^(?:real\s+voices?|real\s+people|hear\s+real\s+people|hear\s+people\s+say\s+it|real\s+pronunciation)$/.test(t))
      return { cmd: 'real', arg: '' };
    if (/^(?:next|next\s+one|continue|go\s+on)$/.test(t))
      return { cmd: 'next', arg: '' };
    if (/^(?:check|check\s+it|check\s+my\s+answer|submit|i(?:'|’)m\s+done)$/.test(t))
      return { cmd: 'check', arg: '' };
    if (/^(?:listen|hear\s+it|play|play\s+the\s+word|say\s+the\s+word)$/.test(t))
      return { cmd: 'listen', arg: '' };
    if (/^(?:help|what\s+can\s+i\s+say|commands)$/.test(t))
      return { cmd: 'help', arg: '' };
    if (/^(?:stop\s+listening|stop|silence|that(?:'|’)s\s+enough|turn\s+off)$/.test(t))
      return { cmd: 'off', arg: '' };

    /* commands that take a word */
    if ((m = t.match(/^(?:say|pronounce|speak|tell me)\s+(?:the\s+(?:word\s+|meaning\s+of\s+)|word\s+)?(.+)$/)))
      return { cmd: 'pronounce', arg: m[1].trim() };
    if ((m = t.match(/^spell\s+(?:the\s+word\s+|word\s+)?(.+)$/)) && m[1].trim())
      return { cmd: 'spell', arg: m[1].trim() };
    if ((m = t.match(/^(?:explore|look\s+up|search|define|what\s+is|what's|what\s+does|meaning\s+of)\s+(?:the\s+(?:word\s+|meaning\s+of\s+))?(.+)$/)))
      return { cmd: 'explore', arg: m[1].trim() };
    if ((m = t.match(/^(?:sound\s+out|blend|say\s+the\s+sounds(?:\s+of)?)\s+(?:the\s+(?:word\s+)?)?(.+)$/)))
      return { cmd: 'soundout', arg: m[1].trim() };

    /* navigation */
    const nav = {
      home: 'home', pronounce: 'pronounce', pronunciation: 'pronounce',
      spelling: 'spell', quiz: 'practice', game: 'practice', games: 'practice',
      practice: 'practice', explorer: 'explorer', 'word explorer': 'explorer',
      words: 'explorer', menu: 'home'
    };
    if (nav[t]) return { cmd: 'go', arg: nav[t] };

    return null;
  }

  function currentView() {
    const el = document.querySelector('.view.active');
    return el ? el.dataset.view : 'home';
  }

  /* ---------- execution ---------- */
  function run(c) {
    const view = currentView();
    switch (c.cmd) {
      case 'go':
        App.go(c.arg);
        break;
      case 'pronounce':
        Pronounce.show(c.arg);
        App.go('pronounce');
        break;
      case 'spell':
        Spell.loadWord(c.arg);
        App.go('spell');
        break;
      case 'explore':
        Explorer.open(c.arg);
        break;
      case 'soundout':
        App.go('pronounce');
        setTimeout(() => Letters.soundOut(c.arg), 350);
        break;
      case 'again':
      case 'listen':
        if (view === 'practice') Practice.replay();
        else if (view === 'spell') Spell.hear();
        else Pronounce.repeat();
        break;
      case 'slow':
        Pronounce.slow();
        break;
      case 'spellit':
        Pronounce.spellIt();
        break;
      case 'mic':
        if (view === 'pronounce') Pronounce.mic();
        else { App.go('pronounce'); setTimeout(() => Pronounce.mic(), 350); }
        break;
      case 'real':
        App.go('pronounce');
        setTimeout(() => RealVoices.play(Pronounce.word() || 'hello'), 350);
        break;
      case 'next':
        if (view === 'practice') Practice.voiceNext();
        else if (view === 'spell') Spell.nextWord();
        else App.toast('“Next” works on the Spell or Practice screen 🙂');
        break;
      case 'check':
        if (view === 'spell') Spell.checkAnswer();
        else App.toast('“Check” works on the Spell screen 🙂');
        break;
      case 'help':
        App.toast(HELP);
        break;
      case 'off':
        stop();
        App.toast('🎙️ Voice commands off');
        break;
    }
  }

  function handle(say) {
    /* ignore our own text-to-speech echoing back into the mic */
    if (Date.now() < (window.__speechUntil || 0)) return;
    const c = matchCommand(say);
    if (!c) return;
    App.toast('🎙️ “' + String(say).trim() + '”');
    run(c);
  }

  /* ---------- recognition loop ---------- */
  function listen() {
    if (!on || paused > 0 || rec) return;
    const r = new SR();
    r.lang = (typeof Listen !== 'undefined' && Listen.preferredLang)
      ? Listen.preferredLang() : 'en-US';
    r.continuous = true;
    r.interimResults = false;
    r.maxAlternatives = 3;

    r.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) handle(e.results[i][0].transcript);
      }
    };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        stop();
        App.toast('😕 Voice commands need microphone permission');
      } else if (e.error === 'network') {
        stop();
        App.toast('🌐 Voice commands need an internet connection');
      }
      /* 'no-speech' and friends: onend will restart us */
    };
    r.onend = () => {
      rec = null;
      if (on && paused === 0) setTimeout(listen, 350);
    };
    try {
      r.start();
      rec = r;
    } catch (err) {
      rec = null;
      if (on) setTimeout(listen, 800);
    }
  }

  function start() {
    if (!supported) { App.toast('🎤 Voice commands need Chrome or Edge'); return; }
    on = true;
    paint();
    App.toast('🎙️ Voice commands ON — say “help” anytime');
    listen();
  }

  function stop() {
    on = false;
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    paint();
  }

  /* pause while the single-shot microphone practice is running */
  function pause() {
    paused++;
    if (rec) { try { rec.stop(); } catch (e) {} }
  }
  function resume() {
    paused = Math.max(0, paused - 1);
    if (on && paused === 0 && !rec) setTimeout(listen, 250);
  }

  function paint() {
    const btn = document.getElementById('vcBtn');
    if (!btn) return;
    btn.classList.toggle('live', on);
    btn.title = on ? 'Voice commands: ON (click to turn off)'
                   : 'Voice commands: OFF (click to turn on)';
  }

  function init() {
    const btn = document.getElementById('vcBtn');
    if (!btn) return;
    if (!supported) { btn.hidden = true; return; }
    btn.addEventListener('click', () => (on ? stop() : start()));
    paint();
  }

  return { supported, init, start, stop, pause, resume, matchCommand,
           isOn: () => on };
})();
