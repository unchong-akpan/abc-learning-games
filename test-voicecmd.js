/* Tests for voice command parsing (node test-voicecmd.js) */
const fs = require('fs');

global.window = {};                 // no SpeechRecognition in node → supported = false
function load(path, from, to) {
  let code = fs.readFileSync(path, 'utf8');
  if (from) code = code.replace(from, to);
  (0, eval)(code);
}
load('js/voicecmd.js', 'const VoiceCmd = (function', 'global.VoiceCmd = (function');

const mc = VoiceCmd.matchCommand;
let pass = 0, fail = 0;
function eq(name, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log('FAIL ' + name + ': got ' + g + ', want ' + w); }
}

/* word-taking commands */
eq('pronounce',      mc('pronounce beautiful'),        { cmd: 'pronounce', arg: 'beautiful' });
eq('say word',       mc('Say the word elephant'),      { cmd: 'pronounce', arg: 'elephant' });
eq('speak',          mc('speak February'),             { cmd: 'pronounce', arg: 'february' });
eq('spell word',     mc('Spell cat'),                  { cmd: 'spell', arg: 'cat' });
eq('explore',        mc('explore river'),              { cmd: 'explore', arg: 'river' });
eq('what is',        mc('What is the meaning of water'), { cmd: 'explore', arg: 'water' });
eq('define',         mc('define rhythm'),              { cmd: 'explore', arg: 'rhythm' });
eq('sound out',      mc('sound out at'),               { cmd: 'soundout', arg: 'at' });
eq('real voices',    mc('real people'),                { cmd: 'real', arg: '' });
eq('hear real',      mc('hear people say it'),         { cmd: 'real', arg: '' });

/* exact actions (must NOT be read as words) */
eq('say it → mic',   mc('say it'),                     { cmd: 'mic', arg: '' });
eq('say again',      mc('say again'),                  { cmd: 'again', arg: '' });
eq('spell it',       mc('spell it'),                   { cmd: 'spellit', arg: '' });
eq('next',           mc('next'),                       { cmd: 'next', arg: '' });
eq('check',          mc('Check my answer'),            { cmd: 'check', arg: '' });
eq('again',          mc('again'),                      { cmd: 'again', arg: '' });
eq('repeat',         mc('repeat'),                     { cmd: 'again', arg: '' });
eq('slow',           mc('slowly'),                     { cmd: 'slow', arg: '' });
eq('listen',         mc('say the word'),               { cmd: 'listen', arg: '' });
eq('help',           mc('help'),                       { cmd: 'help', arg: '' });
eq('stop',           mc('stop listening'),             { cmd: 'off', arg: '' });

/* navigation */
eq('home',           mc('home'),                       { cmd: 'go', arg: 'home' });
eq('spell nav',      mc('spelling'),                   { cmd: 'go', arg: 'spell' });
eq('practice nav',   mc('practice'),                   { cmd: 'go', arg: 'practice' });
eq('quiz nav',       mc('quiz'),                       { cmd: 'go', arg: 'practice' });
eq('explorer nav',   mc('word explorer'),              { cmd: 'go', arg: 'explorer' });

/* non-commands */
eq('random talk',    mc('purple elephant dancing'),    null);
eq('empty',          mc(''),                           null);
eq('a word only',    mc('beautiful'),                  null);

console.log('voice command tests: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
