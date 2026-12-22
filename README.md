# ABC: Learning Games for Kids

**Learn it. Say it. Spell it. Understand it.**

A friendly English pronunciation & spelling practice app for children, beginners,
and teachers to use in class. Runs in any browser — computer or phone.

**Live demo:** https://abc-learning-games.vercel.app

## How to run

No build step, no install:

```
Just double-click  index.html
```

or serve the folder (nicer for the online dictionary lookup):

```
npx serve .        # or:  python -m http.server
```

Then open http://localhost:3000 (or the port shown).

> **Voice:** pronunciation uses your device's built-in English voice (Web Speech API).
> Chrome / Edge on Windows and Safari on iPhone speak best.

## The five sections (MVP v1)

| Section | What it does |
|---|---|
| 🏠 **Home** | Welcome screen, Word of the Day, level picker, your stars & progress |
| 🔊 **Pronounce** | Type *any* word → hear it, see its syllables (beau-ti-ful), letter chips (B E A U…), meaning & example — and **🎤 say it yourself** to get a pronunciation score |
| ✏️ **Spell** | Three modes: See & type, Hear & type, Fill the blanks — with hints, not punishment |
| 🎮 **Practice** | Listen-and-choose quiz: 10 questions, near-miss wrong answers, stars for correct answers |
| 🔍 **Word Explorer** | Look up any word: IPA, syllables, definitions, example sentences (online dictionary, offline fallback) |

### 🎤 Microphone practice

On the Pronounce screen, press **Say it** — the app listens, compares what it heard
with the target word (Levenshtein similarity against every speech alternative), and
shows a percentage with an encouraging message:

- 95%+ 🌟 Perfect · 80%+ ⭐ Great · 65%+ 👏 Good try · below 💪 Keep practicing
- 80%+ earns a star and counts as a correct answer
- Needs Chrome/Edge (Web Speech Recognition) and an internet connection

**Correction display** — after every attempt:

- **Letter chips**: every letter of the word turns green ✅ (heard right) or red ❌
  (missed/wrong), based on edit-distance alignment with what was actually said
- **Syllable chips**: ✅/❌ per syllable — tap any chip to hear just that part
- **Tip**: names the exact syllable to focus on, e.g. *Focus on “ti” — tap a syllable
  to hear it on its own*
- **🔈 Syllable by syllable**: plays the whole word one piece at a time with pauses

### 🌍 Accent (Nigerian English by default)

On the Pronounce screen, the **🌍 Accent** dropdown sets both the speaking voice and
the language the microphone listens for:

- 🇳🇬 Nigerian English (default) · 🇺🇸 American · 🇬🇧 British · 🇦🇺 Australian · 🌐 Auto

If the device has no Nigerian voice, the app uses the closest English voice for
speaking, but the microphone still listens for Nigerian English (`en-NG`).
Voice commands and all microphone features follow the chosen accent.

### 🎬 Hear real people say it (YouGlish idea)

After pronouncing a word, press **🎬 Hear real people say it** on the Pronounce
screen. Inspired by [YouGlish](https://youglish.com/): instead of only the synthetic
voice, the app plays **real human YouTube clips** that jump to the exact moment the
word is spoken.

- Uses the official YouGlish embed (`youglish.com/public/emb/widget.js`) — no API key
- **Restricted Mode is always ON** (kid-safe filter)
- Controls: ◀ Previous clip · 🔁 Replay · Next clip ▶ · 🐢 Slower (0.7×) · ▶ Normal
- Follows the 🌍 Accent choice: 🇺🇸 → US clips · 🇬🇧 → UK clips · 🇦🇺 → Australian clips ·
  🇳🇬 / Auto → all English accents (YouGlish has no Nigerian-only filter)
- Needs an internet connection; if clips can't load, a clear message points back to
  the 🔊 voice above
- Voice command: say **“real voices”** or **“real people”**
- Credits shown on the card: Powered by YouGlish.com · YouTube Terms · Google Privacy

### 🔤 Letter sounds (phonics) & sounding out

On the Pronounce screen:

- **Letter grid** — all 26 letters with their true sound (IPA) and example word:
  **A /æ/ apple · B /b/ ball · C /k/ cat …**
- Tap a letter to hear its **pure sound** twice, then the example word:
  *“b … b … ball”*
- **Sound it out** — type a short word (up to 10 letters) or tap a suggestion
  chip (*an, at, in, is, go, we…*); the app blends it: each letter's sound,
  then the whole word — *“a … t … at”*

**Accuracy (why the old labels changed):** the first version used TTS
respelling such as *“buh”, “tuh”, “ah”*. Phonics guidance from the
Florida Center for Reading Research (2022), the IES/REL practice guide and the
USU TEAL phoneme guide is explicit that **stop sounds must not add a schwa**
(say /b/, never “buh”), that continuous sounds are held (/mmm/, /sss/), and that
letter **a** is the short vowel /æ/ as in *apple* (not “ah” as in *father*).
So the card now:

- shows the correct IPA + keyword instead of invented respellings
- plays bundled **pure-sound clips** (CC0, *Open Letter Sounds*, US English) —
  stops clipped with no “uh”, vowels short, Q = /kw/ (queen), X = /ks/ (fox)
- uses TTS only as a fallback if a clip cannot play

### 🎙️ Voice commands (talk to the app)

Press the 🎙️ button in the header (turns red and pulses when live), then just speak:

| Say | Does |
|---|---|
| “pronounce beautiful” / “say elephant” | opens the word on Pronounce and speaks it |
| “spell cat” | loads *cat* into Spelling practice |
| “explore river” / “what is the meaning of water” | looks the word up |
| “home” · “practice” · “spelling” · “word explorer” | navigate |
| “again” · “slow” · “spell it” · “say it” | repeat / slow down / spell / mic test |
| “next” · “check” | next question, check the spelling answer |
| “help” | lists the commands · “stop listening” | turns it off |

Safety details: the app ignores its own speaker output (echo suppression), pauses
voice commands while the pronunciation mic is running, restarts itself if the
browser stops the stream, and only reacts to final recognised phrases.

Three levels — **Beginner** (cat, sun), **Intermediate** (water, before),
**Advanced** (February, Mississippi, pronunciation) — but you can jump
straight to any word at any time. Nothing is locked.

## Project structure

```
abc-learning-games/
├── index.html          # all five screens
├── css/styles.css      # kid-friendly responsive design
├── assets/letters/     # 26 pure-sound WAV clips (CC0, Open Letter Sounds, US English)
├── js/
│   ├── data.js         # built-in word bank (words, meanings, examples, levels)
│   ├── speech.js       # text-to-speech + rule-based syllable engine
│   ├── listen.js       # single-shot microphone recognition (pronunciation scoring)
│   ├── voicecmd.js     # continuous microphone → voice commands
│   ├── home.js         # home screen, word of the day, stats
│   ├── letters.js      # 🔤 letter sounds (phonics) + sounding out short words
│   ├── pronounce.js    # pronounce anything + 🎤 scoring + letter/syllable correction
│   ├── realvoices.js   # 🎬 "Hear real people say it" (YouGlish / YouTube clips)
│   ├── spell.js        # spelling practice
│   ├── practice.js     # listening quiz
│   ├── explorer.js     # word lookup (local bank → online dictionary)
│   └── main.js         # router, stars/progress in localStorage
├── test-syllables.js   # 51 syllable-splitting tests  (node test-syllables.js)
├── test-scoring.js     # 15 microphone scoring/alignment tests (node test-scoring.js)
├── test-voicecmd.js    # 29 voice command parsing tests (node test-voicecmd.js)
├── test-letters.js     # 20 letter-sound data + clip tests (node test-letters.js)
├── test-realvoices.js  # 6 accent-mapping tests        (node test-realvoices.js)
└── check-dom.js        # verifies every DOM id the JS uses exists (node check-dom.js)
```

### The syllable engine (`js/speech.js`)

Rule-based, no dictionary needed:

1. vowel runs split into graphemes (`ea`, `oo` stay together; `ua`, `io` split apart)
2. silent trailing **e** dropped — unless syllabic **…le** (table, little) or a digraph (tree, blue)
3. **…tion / …sion / …cian** = one syllable
4. boundaries: no consonant → split between vowels; one consonant → open syllable (ba-by);
   a cluster → keep a legal onset (af-ter, mor-ning) and never split **ck, sh, ch, th, ph, wh, qu**
5. hand-checked overrides (`s:` field) in the word bank for words rules can't crack

Run `node test-syllables.js` after touching it — 51 cases must pass.

## Roadmap — version 2

- 👩‍🏫 **Teacher mode**: enter a class word list, generate spelling tests, demo pronunciation
- 📊 **Progress dashboard**: mistakes book, streaks, per-word accuracy
- 🖼️ **Picture learning**: show a picture, guess the word
- 🗣️ **Dictation mode**: hear a sentence, write it out
- 🌍 **More accents**: UK/US/AU voice choice, accent-aware scoring
- 📱 Wrap as an Android app (Capacitor / TWA) once the web version is proven

## Design principles

- Mistakes are never punished — feedback says *"Almost! Try again 💪"*
- Everything is audible: every screen has a 🔊 button
- No locked content: jump to any word, any level, any time
- Works offline for the built-in word list; only Word Explorer needs internet
