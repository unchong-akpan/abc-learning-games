/* Tests for the microphone pronunciation scoring (node test-scoring.js) */
const fs = require('fs');

global.window = { speechSynthesis: { getVoices: () => [], cancel() {}, speak() {} } };
global.SpeechSynthesisUtterance = function () {};

function loadGlobal(path, from, to) {
  let code = fs.readFileSync(path, 'utf8');
  if (from) code = code.replace(from, to);
  (0, eval)(code);
}
loadGlobal('js/speech.js', 'const Speech = (function', 'global.Speech = (function');
loadGlobal('js/data.js', 'const WORD_BANK =', 'global.WORD_BANK =');
/* pronounce.js needs DOM stubs for init(); we only use scoreSpeech */
global.document = { getElementById: () => ({ addEventListener() {}, appendChild() {} }), addEventListener() {} };
loadGlobal('js/pronounce.js', 'const Pronounce = (function', 'global.Pronounce = (function');

const score = Pronounce.scoreSpeech;
let pass = 0, fail = 0;
function expect(name, got, want) {
  if (got === want) { pass++; }
  else { fail++; console.log('FAIL ' + name + ': got ' + got + ', want ' + want); }
}

/* exact match → 100 */
expect('exact', score('beautiful', ['beautiful']).score, 100);
expect('case/ punctuation', score('Beautiful!', ['beautiful']).score, 100);
expect('phrase contains word', score('beautiful', ['the word is beautiful']).score, 100);

/* one letter missing → high but not perfect */
const near = score('beautiful', ['beautful']).score;
expect('near miss under 100', near < 100 && near >= 80, true);

/* completely wrong word → low */
expect('wrong word low', score('beautiful', ['cat']).score < 50, true);

/* extra syllable/hesitation still recognises */
expect('with hesitation', score('rabbit', ['a rabbit']).score, 100);

/* near-miss word of same length */
const swap = score('happy', ['hapy']).score;
expect('missing letter >=80', swap >= 80, true);

/* empty input → 0 */
expect('empty', score('cat', ['']).score, 0);

/* heard text is the best alternative */
expect('heard', score('cat', ['I think it is a cat']).heard, 'I think it is a cat');

/* correction: the matched attempt is captured for letter diffing */
expect('attempt near miss', score('beautiful', ['beautful']).attempt, 'beautful');
expect('attempt in phrase', score('cat', ['I think it is a cat']).attempt, 'cat');

/* correction: letter alignment */
expect('align substitution', JSON.stringify(Pronounce.align('cat', 'cot')),
       JSON.stringify(['ok', 'bad', 'ok']));
expect('align perfect', Pronounce.align('sun', 'sun').every(m => m === 'ok'), true);
expect('align extra letter', Pronounce.align('dog', 'dogs').every(m => m === 'ok'), true);
expect('align missing letter', JSON.stringify(Pronounce.align('happy', 'hapy')),
       JSON.stringify(['ok', 'ok', 'ok', 'bad', 'ok']));

console.log('scoring tests: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
