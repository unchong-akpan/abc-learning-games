/* ===== letters.js — letter sounds (phonics) + sounding out short words =====
   Sound data follows evidence-based phonics guidance:
   - stop sounds are clipped and NEVER given an added "uh" (schwa):
     /b/ not "buh", /t/ not "tuh"   (FCRR 2022; IES/REL practice guide)
   - continuous sounds are held: /m/ "mmm", /s/ "sss"
   - vowels are SHORT: a as in apple /æ/ (not "ah" as in father), o as in hot /ɒ/
   - c and k = /k/, q = /kw/, x = /ks/
   Audio: bundled pure-sound clips (US English, CC0 "Open Letter Sounds",
   purplecomputerorg/openlettersounds). TTS is only a fallback. */

const Letters = (function () {

  /* ch: letter · ipa: phoneme · kind: stop|hold|vowel|glide
     w: example word shown to the child (same as the clip's reference word) */
  const SOUNDS = [
    { ch: 'a', ipa: '/æ/',  kind: 'vowel', w: 'apple'   },
    { ch: 'b', ipa: '/b/',  kind: 'stop',  w: 'ball'    },
    { ch: 'c', ipa: '/k/',  kind: 'stop',  w: 'cat'     },
    { ch: 'd', ipa: '/d/',  kind: 'stop',  w: 'dog'     },
    { ch: 'e', ipa: '/ɛ/',  kind: 'vowel', w: 'egg'     },
    { ch: 'f', ipa: '/f/',  kind: 'hold',  w: 'fish',   say: 'fff' },
    { ch: 'g', ipa: '/ɡ/',  kind: 'stop',  w: 'goat'    },
    { ch: 'h', ipa: '/h/',  kind: 'stop',  w: 'hat'     },
    { ch: 'i', ipa: '/ɪ/',  kind: 'vowel', w: 'itch'    },
    { ch: 'j', ipa: '/dʒ/', kind: 'stop',  w: 'jam'     },
    { ch: 'k', ipa: '/k/',  kind: 'stop',  w: 'kite'    },
    { ch: 'l', ipa: '/l/',  kind: 'hold',  w: 'lip',    say: 'lll' },
    { ch: 'm', ipa: '/m/',  kind: 'hold',  w: 'moon',   say: 'mmm' },
    { ch: 'n', ipa: '/n/',  kind: 'hold',  w: 'nest',   say: 'nnn' },
    { ch: 'o', ipa: '/ɒ/',  kind: 'vowel', w: 'octopus' },
    { ch: 'p', ipa: '/p/',  kind: 'stop',  w: 'pig'     },
    { ch: 'q', ipa: '/kw/', kind: 'glide', w: 'queen'   },
    { ch: 'r', ipa: '/r/',  kind: 'hold',  w: 'red',    say: 'rrr' },
    { ch: 's', ipa: '/s/',  kind: 'hold',  w: 'sun',    say: 'sss' },
    { ch: 't', ipa: '/t/',  kind: 'stop',  w: 'top'     },
    { ch: 'u', ipa: '/ʌ/',  kind: 'vowel', w: 'up'      },
    { ch: 'v', ipa: '/v/',  kind: 'hold',  w: 'van',    say: 'vvv' },
    { ch: 'w', ipa: '/w/',  kind: 'glide', w: 'web'     },
    { ch: 'x', ipa: '/ks/', kind: 'glide', w: 'fox'     },
    { ch: 'y', ipa: '/j/',  kind: 'glide', w: 'yes'     },
    { ch: 'z', ipa: '/z/',  kind: 'hold',  w: 'zoo',    say: 'zzz' }
  ];

  /* short words shown as blending suggestions */
  const TWO = ['an','at','am','in','is','it','if','on','ox','up','us',
               'go','do','no','so','we','me','he','be','my'];

  const CLIP_DIR = 'assets/letters/';

  let run = 0;                    // cancels any sequence in progress
  let audio = null;

  function entryOf(ch) {
    return SOUNDS.find(l => l.ch === String(ch).toLowerCase());
  }
  function exampleOf(ch) {
    const e = entryOf(ch);
    return e ? e.w : '';
  }
  function ipaOf(ch) {
    const e = entryOf(ch);
    return e ? e.ipa : '';
  }
  /* legacy helper: spoken approximation used by the TTS fallback only */
  function soundOf(ch) {
    const e = entryOf(ch);
    return e ? (e.say || e.w) : ch;
  }

  function stop() {
    run++;
    if (audio) {
      try { audio.onended = null; audio.onerror = null; audio.pause(); } catch (e) {}
      audio = null;
    }
    if (typeof Speech !== 'undefined' && Speech.stop) Speech.stop();
  }

  function wait(ms) { return new Promise(res => setTimeout(res, ms)); }

  /* Play the pure-sound clip for one letter. Resolves true when played,
     false when the clip is missing / could not play (caller falls back). */
  function playClip(ch) {
    return new Promise(resolve => {
      let a;
      try { a = new Audio(CLIP_DIR + ch + '.wav'); } catch (e) { resolve(false); return; }
      audio = a;
      let settled = false;
      const done = ok => {
        if (settled) return;
        settled = true;
        if (audio === a) audio = null;
        resolve(ok);
      };
      a.onended = () => done(true);
      a.onerror = () => done(false);
      try {
        const p = a.play();
        if (p && p.catch) p.catch(() => done(false));
      } catch (e) { done(false); }
    });
  }

  /* Fallback only (bundled clips missing): TTS approximation, or the keyword */
  function speakFallback(ch) {
    const e = entryOf(ch);
    if (e && e.say) Speech.speak(e.say, { rate: 0.85 });
    else if (e) Speech.speak(e.w, { rate: 0.85 });
  }

  /* one letter → pure sound, pure sound, example word   ("b … b … ball") */
  async function sayLetter(ch) {
    ch = String(ch).toLowerCase();
    if (!entryOf(ch)) return;
    stop();
    const r = run;

    let ok = await playClip(ch);
    if (run !== r) return;
    if (!ok) { speakFallback(ch); return; }

    await wait(280);
    if (run !== r) return;
    ok = await playClip(ch);
    if (run !== r) return;

    await wait(320);
    if (run !== r) return;
    Speech.speak(exampleOf(ch), { rate: 0.85 });
  }

  /* blend a short word: each letter's pure sound, then the whole word.
     Clips play back-to-back so blending is smooth with no TTS restarts. */
  async function soundOut(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) { App.toast('Type a short word to sound out 🙂'); return; }
    if (w.length > 10) { App.toast('Try a short word — up to 10 letters 🙂'); return; }

    stop();
    const r = run;

    for (const ch of w.split('')) {
      if (run !== r) return;
      const ok = await playClip(ch);
      if (run !== r) return;
      if (!ok) {
        /* fallback: one TTS utterance for this sound */
        await new Promise(res => {
          const e = entryOf(ch);
          if (e && e.say) Speech.speak(e.say, { rate: 0.8, onend: res });
          else res();
        });
      }
      await wait(320);
    }
    if (run !== r) return;
    await wait(150);
    if (run !== r) return;
    Speech.speak(w);
  }

  function init() {
    const grid = document.getElementById('letterGrid');
    if (grid) {
      SOUNDS.forEach(l => {
        const b = document.createElement('button');
        b.className = 'letter-chip';
        b.innerHTML = '<b>' + l.ch.toUpperCase() + '</b>' +
                      '<span class="lc-ipa">' + l.ipa + '</span>' +
                      '<span class="lc-word">' + l.w + '</span>';
        b.title = 'Letter ' + l.ch.toUpperCase() + ' — sound ' + l.ipa +
                  ' as in “' + l.w + '”';
        b.setAttribute('aria-label', b.title);
        b.addEventListener('click', () => sayLetter(l.ch));
        grid.appendChild(b);
      });
    }

    const input = document.getElementById('blendInput');
    const go = document.getElementById('blendGo');
    if (go && input) {
      go.addEventListener('click', () => soundOut(input.value));
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') soundOut(input.value);
      });
    }

    const chips = document.getElementById('blendChips');
    if (chips) {
      TWO.forEach(w => {
        const b = document.createElement('button');
        b.className = 'chip';
        b.textContent = w;
        b.addEventListener('click', () => {
          if (input) input.value = w;
          soundOut(w);
        });
        chips.appendChild(b);
      });
    }
  }

  return { init, soundOut, sayLetter, soundOf, ipaOf, exampleOf,
           SOUNDS, TWO, stop };
})();
