// Ecclesiastical (Roman, Italianate) Latin to IPA, rule-based and deterministic.
// Stress comes from the corpus acute accent; unmarked words of two syllables take the
// first. Rules follow the usual Roman pronunciation (as in the Liber Usualis guide and
// Wiktionary's "Ecclesiastical" transcriptions, which are themselves rule-generated):
// c/g soft before e i y æ œ; cc → tt͡ʃ; sc → ʃ; gn → ɲɲ; ch → k; ph → f; th → t;
// h silent except in mihi/nihil (→ k); qu → kʷ; x → ks; xc + front → kʃ; z → d͡z;
// ti + vowel (unstressed, not after s t x) → t͡si; n before a velar → ŋ;
// æ œ → ɛ (e); stressed e o → ɛ ɔ; stressed vowel lengthened in an open syllable.
'use strict';

const FRONT = new Set(['e', 'i', 'y', 'æ', 'œ']);
const STOP_LIQUID = new Set(['p', 'b', 't', 'd', 'k', 'g', 'f']);
const LIQUID = new Set(['l', 'r']);

// Letters of one token, lowercased, with the index of the accented vowel (if any).
function letters(token) {
  const out = []; let stress = -1;
  for (const ch of token.normalize('NFD').toLowerCase()) {
    if (ch === '\u0301') { stress = out.length - 1; continue; }
    if (/\p{M}/u.test(ch)) continue;
    if (/[a-zæœ]/.test(ch)) out.push(ch);
  }
  return {chars: out, stress};
}

const vowelLetter = c => 'aeiouyæœ'.includes(c);

// Segments: {p: phoneme, v: true for vowels, at: letter index of the vowel}.
function segments(token) {
  const {chars: s, stress} = letters(token);
  const word = s.join('');
  const hAsK = /^(mihi|nihil)/.test(word);
  const segs = [];
  const front = i => i < s.length && FRONT.has(s[i]);
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (vowelLetter(c)) {
      // Diphthongs written with plain letters: "au", and Greek initial "eu" before a consonant
      // (Euphrátes); "Deus", "eum" keep the hiatus.
      if (c === 'a' && n === 'u' && !(i + 2 < s.length && vowelLetter(s[i + 2]))) { segs.push({p: 'au̯', v: true, at: i}); i++; continue; }
      if (c === 'e' && n === 'u' && i === 0 && i + 2 < s.length && !vowelLetter(s[i + 2]) && !/^eu[mn]/.test(word)) { segs.push({p: 'eu̯', v: true, at: i}); i++; continue; }
      const base = {a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i', æ: 'e', œ: 'e'}[c];
      segs.push({p: base, v: true, at: i, open: c === 'æ' || c === 'œ'});
      continue;
    }
    switch (c) {
      case 'c':
        if (n === 'c' && front(i + 2)) { segs.push({p: 't'}, {p: 't͡ʃ'}); i++; }
        else if (n === 'h') { segs.push({p: 'k'}); i++; }
        else if (front(i + 1)) segs.push({p: 't͡ʃ'});
        else segs.push({p: 'k'});
        break;
      case 'g':
        if (n === 'n') { segs.push({p: 'ɲ'}, {p: 'ɲ'}); i++; }
        else if (front(i + 1)) segs.push({p: 'd͡ʒ'});
        else segs.push({p: 'g'});
        break;
      case 's':
        if (n === 'c' && front(i + 2)) { segs.push({p: 'ʃ'}); i++; }
        else segs.push({p: 's'});
        break;
      case 'x':
        if (n === 'c' && front(i + 2)) { segs.push({p: 'k'}, {p: 'ʃ'}); i++; }
        else segs.push({p: 'k'}, {p: 's'});
        break;
      case 'q': segs.push({p: 'kʷ'}); if (n === 'u') i++; break;
      case 'h': if (hAsK) segs.push({p: 'k'}); break;
      case 'p': if (n === 'h') { segs.push({p: 'f'}); i++; } else segs.push({p: 'p'}); break;
      case 't':
        if (n === 'h') { segs.push({p: 't'}); i++; }
        else if (n === 'i' && i + 2 < s.length && vowelLetter(s[i + 2]) && i + 1 !== stress && !['s', 't', 'x'].includes(s[i - 1])) segs.push({p: 't͡s'});
        else segs.push({p: 't'});
        break;
      case 'z': segs.push({p: 'd͡z'}); break;
      case 'j': segs.push({p: 'j'}); break;
      default: segs.push({p: c});
    }
  }
  // n before a velar → ŋ
  segs.forEach((seg, k) => { if (seg.p === 'n' && segs[k + 1] && ['k', 'g', 'kʷ'].includes(segs[k + 1].p)) seg.p = 'ŋ'; });
  return {segs, stress};
}

// Split segments into syllables: onsets take one consonant, or stop + liquid.
function syllables(segs) {
  const vowels = segs.map((s, k) => s.v ? k : -1).filter(k => k >= 0);
  if (!vowels.length) return [segs];
  const cuts = [];
  for (let n = 0; n + 1 < vowels.length; n++) {
    const a = vowels[n], b = vowels[n + 1], cons = segs.slice(a + 1, b);
    let take = cons.length === 0 ? 0 : 1; // consonants that go to the next syllable
    if (cons.length >= 2 && STOP_LIQUID.has(cons.at(-2).p) && LIQUID.has(cons.at(-1).p)) take = 2;
    cuts.push(b - take);
  }
  const out = []; let from = 0;
  for (const cut of cuts) { out.push(segs.slice(from, cut)); from = cut; }
  out.push(segs.slice(from));
  return out;
}

// Stress the corpus leaves unmarked on a capital (Igitur, Gn 2,1; cf. ígitur, 2,7): syllable index.
const STRESS = {igitur: 0};

function ipa(token) {
  const {segs, stress} = segments(token);
  const key = letters(token).chars.join('');
  const sylls = syllables(segs);
  if (!segs.length) return '';
  let stressed = 0; // monosyllables carry the mark too, as in Wiktionary
  if (sylls.length > 1) {
    stressed = key in STRESS ? STRESS[key] : stress >= 0 ? sylls.findIndex(sy => sy.some(s => s.v && (s.at === stress || (s.p === 'au̯' && s.at + 1 === stress)))) : sylls.length - 2;
    if (stressed < 0) stressed = sylls.length - 2;
  }
  return sylls.map((sy, k) => {
    const open = sy.length && sy.at(-1).v;
    const body = sy.map(s => {
      if (!s.v) return s.p;
      let p = s.p;
      if (k === stressed) { if (p === 'e') p = 'ɛ'; if (p === 'o') p = 'ɔ'; if (open && k < sylls.length - 1 && !p.endsWith('u̯')) p += 'ː'; }
      else if (s.open) p = 'e';
      return p;
    }).join('');
    return (k === stressed ? 'ˈ' : '') + body;
  }).join('.').replace(/\.ˈ/g, 'ˈ');
}

// Form for a TTS phoneme tag: no syllable dots or tie bars.
const tts = token => ipa(token).replace(/[.\u0361]/g, '');

module.exports = {ipa, tts};

// Each corpus token, punctuation kept outside the transcription.
const line = text => text.split(/\s+/).map(w => { const m = w.match(/^(.*?)([.,:;!?]*)$/u); return ipa(m[1]) + m[2]; }).join(' ');
module.exports.line = line;

if (require.main === module) {
  const fs = require('fs'), path = require('path');
  if (process.argv[2] === '--esperado') {
    // Expected transcription per word of <pasta>/latim.json, for conferir-fonemas.py.
    const l = JSON.parse(fs.readFileSync(path.join(__dirname, process.argv[3] || 'gn-1', 'latim.json'), 'utf8'));
    console.log(JSON.stringify(l.versiculos.map(v => ({v: v.v, inicio: v.palavras[0][1], fim: v.palavras.at(-1)[2],
      palavras: v.palavras.map(([w]) => ({w, ipa: ipa(w.replace(/[.,:;!?]/g, ''))}))}))));
  } else if (process.argv[2] === '--capitulo') {
    const c = process.argv[3] || '1';
    const rows = fs.readFileSync(path.join(__dirname, '../../corpus/vulgate/Genesis.txt'), 'utf8').split('\n').filter(l => l.startsWith(`${c}\t`));
    const out = [`# Gn ${c} em IPA · pronúncia eclesiástica romana`, '',
      `Gerado por [\`ipa.cjs\`](ipa.cjs) a partir de \`corpus/vulgate/Genesis.txt\` (\`node ipa.cjs --capitulo ${c}\`). A sílaba tônica vem do acento do corpus; o resto, de regras. Transcrição ampla: não registra entonação nem variações regionais.`, ''];
    for (const l of rows) { const [, v, t] = l.split('\t'); out.push(`**${v}** ${t}\\`, `[${line(t)}]`, ''); }
    fs.writeFileSync(path.join(__dirname, `IPA-GN-${c}.md`), out.join('\n'));
  } else for (const w of process.argv.slice(2)) console.log(w, ipa(w), tts(w));
}
