// Says South African names properly. The voice engine only knows English
// spelling rules, so "Sipho" came out as "Sigh-foe" and "Pieter" as
// "Pie-uh-ter". Afrikaans and the Nguni and Sotho languages are spelt very
// regularly, so a few rules turn a name into the right sounds (phonemes the
// voice model understands). The couple can always type how it sounds instead.

export const SAY_AS = [
  { id: 'en', label: 'English' },
  { id: 'af', label: 'Afrikaans' },
  { id: 'ng', label: 'isiZulu, isiXhosa, siSwati, isiNdebele' },
  { id: 'so', label: 'Sesotho, Setswana, Sepedi' },
  { id: 'spell', label: 'Spell it how it sounds' },
]

// Longest match first.
function convert(word, table) {
  const out = []
  let i = 0
  while (i < word.length) {
    let hit = null
    for (let n = 4; n > 0 && !hit; n--) {
      const piece = word.slice(i, i + n)
      if (piece.length === n && table[piece] !== undefined) hit = [piece, table[piece]]
    }
    if (hit) { out.push(hit[1]); i += hit[0].length } else { i++ }
  }
  return out
}

const AF = {
  // vowels and vowel groups
  aai: 'ɑːi', ooi: 'oːi', oei: 'ui', eeu: 'iu', ieu: 'iu',
  aa: 'ɑː', ee: 'ɪə', oo: 'ʊə', oe: 'u', ie: 'i', ei: 'əɪ', ui: 'œɪ', eu: 'ɪə', ou: 'əʊ', ij: 'əɪ',
  a: 'ɑ', e: 'ɛ', i: 'i', o: 'ɔ', u: 'u', y: 'əɪ', 'ê': 'ɛː', 'ë': 'ɛ', 'ô': 'ɔː', 'é': 'ɛ', 'è': 'ɛ',
  // consonants
  tjie: 'ki', sch: 'sk', sj: 'ʃ', tj: 'ʧ', ch: 'ʃ', gh: 'ɡ', ng: 'ŋ', th: 't', ph: 'f', dt: 't', ck: 'k',
  b: 'b', c: 'k', d: 'd', f: 'f', g: 'χ', h: 'h', j: 'j', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', q: 'k',
  r: 'ɾ', s: 's', t: 't', v: 'f', w: 'v', x: 'ks', z: 'z', 'ʃ': 'ʃ',
}

const NG = {
  ntsh: 'nʧ', tsh: 'ʧ', nhl: 'nʃl', ndl: 'ndl',
  hl: 'ʃl', dl: 'dl', ph: 'p', th: 't', kh: 'k', bh: 'b', sh: 'ʃ', ny: 'ɲ', ng: 'ŋɡ', nk: 'ŋk', hh: 'h',
  dy: 'ʤ', ty: 'ʧ', ts: 'ts', kr: 'kɾ',
  // clicks: said the way most South Africans say them in English
  gc: 'ɡ', gq: 'ɡ', gx: 'ɡ', nc: 'ŋk', nq: 'ŋk', nx: 'ŋk', ch: 'k', qh: 'k', xh: 'k', c: 'k', q: 'k', x: 'k',
  a: 'ɑ', e: 'ɛ', i: 'i', o: 'ɔ', u: 'u',
  b: 'b', d: 'd', f: 'f', g: 'ɡ', h: 'h', j: 'ʤ', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', r: 'ɾ',
  s: 's', t: 't', v: 'v', w: 'w', y: 'j', z: 'z',
}

const SO = {
  tlh: 'tl', tsh: 'ʧ', 'tš': 'ʧ', ng: 'ŋ', ny: 'ɲ', hl: 'ʃl', tl: 'tl', kg: 'kh', kh: 'k', ph: 'p', th: 't',
  sh: 'ʃ', 'š': 'ʃ', tj: 'ʧ', ts: 'ts', bj: 'bʒ', fs: 'fs',
  a: 'ɑ', e: 'ɛ', 'ê': 'ɪ', i: 'i', o: 'ɔ', 'ô': 'ʊ', u: 'u',
  b: 'b', d: 'd', f: 'f', g: 'χ', h: 'h', j: 'ʤ', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', r: 'ɾ',
  s: 's', t: 't', v: 'v', w: 'w', y: 'j', z: 'z',
}

const VOWEL = /[ɑiɛɔuəɪʊœe]/

// Put the stress mark in front of the vowel of syllable `which` (0 = first,
// -2 = second to last).
function stress(pieces, which) {
  const nuclei = []
  pieces.forEach((p, i) => {
    if (VOWEL.test(p[0]) && !(i > 0 && VOWEL.test(pieces[i - 1].slice(-1)))) nuclei.push(i)
  })
  if (!nuclei.length) return pieces.join('')
  const at = which < 0 ? nuclei[Math.max(0, nuclei.length + which)] : nuclei[Math.min(which, nuclei.length - 1)]
  return pieces.map((p, i) => (i === at ? `ˈ${p}` : p)).join('')
}

function afrikaans(word) {
  const w = word.toLowerCase()
    .replace(/(?!^)sch/g, 'ʃ') // Franschhoek; Schalk keeps "sk"
    .replace(/([bcdfgklmnprst])\1/g, '$1') // Annelie
  let pieces = convert(w, AF)
  // An unstressed "e" after the first syllable is soft, like "uh".
  let seen = 0
  pieces = pieces.map((p, i) => {
    if (VOWEL.test(p[0])) seen++
    return p === 'ɛ' && seen > 1 && (i === pieces.length - 1 || !VOWEL.test(pieces[i + 1]?.[0] || '')) ? 'ə' : p
  })
  // A word-final d or b is said hard.
  const last = pieces.length - 1
  if (pieces[last] === 'd') pieces[last] = 't'
  if (pieces[last] === 'b') pieces[last] = 'p'
  // Stress the first syllable, unless a later one has a long vowel and the
  // first does not (Riaan, Danie-l, Marlé).
  const longAt = pieces.findIndex((p, i) => i > 0 && /ː|ɪə|ʊə/.test(p))
  const firstLong = /ː|ɪə|ʊə/.test(pieces.find((p) => VOWEL.test(p[0])) || '')
  if (longAt > 0 && !firstLong) {
    return pieces.map((p, i) => (i === longAt ? `ˈ${p}` : p)).join('')
  }
  // Elmarie, Annelie: the stress falls on the final "ie".
  if (/[^aeiou]ie$/.test(w) && w.replace(/[^aeiouy]+/g, ' ').trim().split(' ').length >= 3) return stress(pieces, -1)
  // Marelize, Louise: the stress falls on the "i".
  if (/i[sz]e$/.test(w)) return stress(pieces, -2)
  return stress(pieces, 0)
}

function bantu(word, table) {
  return stress(convert(word.toLowerCase(), table), -2)
}

// Phonemes for one word, or null to leave it to the English rules.
export function namePhonemes(word, as) {
  if (!word) return null
  if (as === 'af') return afrikaans(word)
  if (as === 'ng') return bantu(word, NG)
  if (as === 'so') return bantu(word, SO)
  return null
}

// A first guess for a new name, so most couples never need to change it.
export function guessSayAs(word) {
  const w = String(word || '').toLowerCase()
  if (!w) return 'en'
  const afStrong = /aa|ee|oo|oe|ui|ij|tjie|sch|outer|^wou|é|ê|ë|ô|[^aeiou]ie$|i[sz]e$/
  const afName = /^(gerh|pie|joha|jaco|ria|hen|hann|ans|elm|ane|anne|mar|wil|wyn|dir|chris|kobu|zel|ret|fran|stel|gys|hug|neels|deon|jan|schalk|wout|lou)/
  if (/kg|tlh|tl[aeiou]|š|^(mp|ntl|tum|kat|nthab|palesa|dimakatso|lerato|karabo|thato|neo|lebo|rethabile|tshep|mosa|kamogel|onal|refil)/.test(w)) return 'so'
  if (/^(nk|mb|nd|ng|nt|mz|mf|nq|nc|nx|ny|sb|hl|zw|xo|gc|gq)|hl|bh|kh|ph|tsh|^(thand|sipho|siya|lind|nom|zan|zodw|zinh|than|sand|mand|ayand|lwazi|bong|xola|themb|lungi|vusi|sib|thab)/.test(w) && !afStrong.test(w)) return 'ng'
  if (afStrong.test(w) || afName.test(w)) return 'af'
  if (/^[bcdfghjklmnpqstvwxyz]?[aeiou](?:[bcdfghjklmnpqstvwxyz]h?[aeiou])+$/.test(w)) return 'ng'
  return 'en'
}

// Words in a line that have a saved way of saying them.
export function sayList(say) {
  return Object.entries(say || {})
    .filter(([w, s]) => w && s && s.as && s.as !== 'en' && (s.as !== 'spell' || String(s.spell || '').trim()))
}
