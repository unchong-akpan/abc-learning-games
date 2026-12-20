/* Static check: every DOM id/selector the JS relies on exists in index.html */
const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const jsFiles = ['data.js','speech.js','listen.js','voicecmd.js','home.js','letters.js','pronounce.js','realvoices.js','spell.js','practice.js','explorer.js','main.js'];

let problems = 0;

/* ids used by JS */
jsFiles.forEach(f => {
  const code = fs.readFileSync('js/' + f, 'utf8');
  const re = /getElementById\('([^']+)'\)/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    if (!html.includes('id="' + m[1] + '"')) {
      console.log('MISSING id #' + m[1] + '  (used in ' + f + ')');
      problems++;
    }
  }
});

/* selectors used by JS that must exist */
const selectors = [
  '.quick-card[data-route]', '.level-card', '.tab', '.view',
  '#spellModes .chip', '#spellLevels .chip', '#pracLevels .chip',
  '#pChips', '#xChips'
];
selectors.forEach(sel => {
  const probe = sel.replace(/\[([^\]]+)\]/g, '').replace(/^[#.]([A-Za-z0-9_-]+)/, '$1')
                   .replace(/ .*/, '');
  const exists = sel.startsWith('#') ? html.includes('id="' + probe + '"')
    : html.includes(probe);
  if (!exists) { console.log('MISSING selector ' + sel); problems++; }
});

/* script/style files exist */
['css/styles.css','js/data.js','js/speech.js','js/listen.js','js/voicecmd.js','js/home.js','js/letters.js','js/pronounce.js','js/realvoices.js',
 'js/spell.js','js/practice.js','js/explorer.js','js/main.js'].forEach(p => {
  if (!fs.existsSync(p)) { console.log('MISSING file ' + p); problems++; }
});

console.log(problems === 0 ? 'All DOM references check out ✓' : problems + ' problem(s)');
