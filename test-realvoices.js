/* Tests for RealVoices accent mapping (node test-realvoices.js) */
const fs = require('fs');
global.window = {};
global.document = { getElementById: () => null, head: { appendChild() {} } };
global.App = { toast() {} };
let code = fs.readFileSync('js/realvoices.js', 'utf8')
  .replace('const RealVoices = (function', 'global.RealVoices = (function');
(0, eval)(code);

let pass = 0, fail = 0;
function eq(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log('FAIL ' + name + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)); }
}
const A = RealVoices.accentParam;
eq('US accent → us', A('en-US'), 'us');
eq('GB accent → uk', A('en-GB'), 'uk');
eq('AU accent → aus', A('en-AU'), 'aus');
eq('NG accent → all accents (null)', A('en-NG'), null);
eq('auto → all accents (null)', A('auto'), null);
eq('unknown → all accents (null)', A('xx'), null);

console.log('real voices tests: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
