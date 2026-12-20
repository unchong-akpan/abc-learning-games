/* Tests for the letter-sound (phonics) data (node test-letters.js)
   Sound labels follow FCRR / IES phonics guidance:
   short vowels, clipped stops (no "uh"), held continuous sounds. */
const fs = require('fs');

global.window = {};
global.App = { toast() {} };
global.Speech = { speak() {}, stop() {} };

let code = fs.readFileSync('js/letters.js', 'utf8')
  .replace('const Letters = (function', 'global.Letters = (function');
(0, eval)(code);

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) pass++;
  else { fail++; console.log('FAIL ' + name); }
}

const S = Letters.SOUNDS;

ok('26 letters', S.length === 26);
ok('covers a-z in order', S.map(l => l.ch).join('') === 'abcdefghijklmnopqrstuvwxyz');
ok('no duplicate letters', new Set(S.map(l => l.ch)).size === 26);
ok('every letter has an IPA sound', S.every(l => /^\/.+\/$/.test(l.ipa)));
ok('every letter has a valid kind',
   S.every(l => ['stop', 'hold', 'vowel', 'glide'].includes(l.kind)));
ok('every letter has an example word', S.every(l => l.w && l.w.trim().length > 0));
ok('example words start with their letter (x → fox)',
   S.every(l => l.w.startsWith(l.ch) || l.ch === 'x'));

/* Reliable-source corrections: no schwa respellings, short vowels, pure consonants */
ok('no "buh/tuh/duh" style respellings anywhere in data',
   !S.some(l => /uh\b/.test(l.w) || /uh\b/.test(l.ipa)));
ok('A is short /æ/ as in apple (not "ah")', Letters.ipaOf('a') === '/æ/' && Letters.exampleOf('a') === 'apple');
ok('O is short /ɒ/ as in octopus (not "oh")', Letters.ipaOf('o') === '/ɒ/');
ok('C and K both /k/', Letters.ipaOf('c') === '/k/' && Letters.ipaOf('k') === '/k/');
ok('Q is /kw/ (queen)', Letters.ipaOf('q') === '/kw/' && Letters.exampleOf('q') === 'queen');
ok('X is /ks/ (fox)', Letters.ipaOf('x') === '/ks/' && Letters.exampleOf('x') === 'fox');
ok('G is hard /ɡ/ (goat)', Letters.ipaOf('g') === '/ɡ/' && Letters.exampleOf('g') === 'goat');
ok('stop letters: b c d g h j k p t',
   S.filter(l => l.kind === 'stop').map(l => l.ch).join('') === 'bcdghjkpt');
ok('hold letters are held (mmm/sss style TTS fallback)',
   S.filter(l => l.kind === 'hold').every(l => /^(f|l|m|n|r|s|v|z)\1\1$/.test(l.say || '')));
ok('unknown letter falls back to itself', Letters.soundOf('!') === '!');

/* Every letter has a bundled pure-sound clip (local, works offline) */
ok('26 wav clips exist in assets/letters',
   'abcdefghijklmnopqrstuvwxyz'.split('').every(c => fs.existsSync('assets/letters/' + c + '.wav')));

/* Two-letter suggestion chips are all real 2-letter words */
ok('TWO chips are 2 letters', Letters.TWO.every(w => w.length === 2));
ok('TWO has at least 15 words', Letters.TWO.length >= 15);

console.log('letter sound tests: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
