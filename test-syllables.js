const fs = require('fs');
global.window = { speechSynthesis: { getVoices: () => [], cancel() {}, speak() {} } };
global.SpeechSynthesisUtterance = function () {};

function load(openSingle) {
  let code = fs.readFileSync('js/speech.js', 'utf8');
  code = code.replace('const OPEN_SINGLE = true;', 'const OPEN_SINGLE = ' + openSingle + ';');
  code = code.replace('const Speech = (function', 'global.Speech = (function');
  (0, eval)(code);
  return global.Speech;
}
function loadBank() {
  let code = fs.readFileSync('js/data.js', 'utf8');
  code = code.replace('const WORD_BANK =', 'global.WORD_BANK =');
  (0, eval)(code);
}
loadBank();

const cases = {
  beautiful: 'beau-ti-ful', baby: 'ba-by', after: 'af-ter', apple: 'ap-ple',
  table: 'ta-ble', little: 'lit-tle', smile: 'smile', make: 'make',
  blue: 'blue', tree: 'tree', water: 'wa-ter', river: 'ri-ver',
  chicken: 'chick-en', everyone: 'ev-ery-one',
  refrigerator: 're-frig-er-a-tor',
  pronunciation: 'pro-nun-ci-a-tion', library: 'li-brar-y',
  february: 'feb-ru-ar-y', wednesday: 'wednes-day', mississippi: 'mis-sis-sip-pi',
  rhythm: 'rhy-thm', through: 'through', thought: 'thought', knight: 'knight',
  knowledge: 'knowl-edge', temperature: 'tem-per-a-ture',
  interesting: 'in-ter-est-ing', different: 'dif-fer-ent', definitely: 'def-in-ite-ly',
  australia: 'aus-tra-li-a', nigeria: 'ni-ge-ri-a', christmas: 'christ-mas',
  school: 'school', morning: 'mor-ning', listening: 'lis-te-ning',
  monkey: 'mon-key', doctor: 'doc-tor', garden: 'gar-den', family: 'fam-i-ly',
  elephant: 'el-e-phant', birthday: 'birth-day', people: 'peo-ple',
  yellow: 'yel-low', yesterday: 'yes-ter-day', breakfast: 'break-fast',
  kitchen: 'kit-chen', teacher: 'teach-er', picture: 'pic-ture',
  bottle: 'bot-tle', circle: 'cir-cle', vegetable: 've-ge-ta-ble'
};

for (const open of [true]) {
  const S = load(open);
  console.log('\n================ OPEN_SINGLE = ' + open + ' ================');
  let pass = 0, fails = [];
  for (const [word, expected] of Object.entries(cases)) {
    const got = S.hyphenate(word);
    if (got === expected) pass++;
    else fails.push(word + ': expected ' + expected + '  got ' + got);
  }
  console.log('tests: ' + pass + '/' + Object.keys(cases).length + ' passed');
  fails.forEach(f => console.log('  FAIL ' + f));

  console.log('--- built-in word bank ---');
  const seen = new Set();
  WORD_BANK.forEach(e => {
    if (seen.has(e.w)) return;
    seen.add(e.w);
    const h = S.hyphenate(e.w);
    console.log('  ' + e.w.padEnd(16) + h);
  });
}
