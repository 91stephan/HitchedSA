// Collects every string wrapped in t('...') or tx('...') under src/ and writes
// src/i18n/strings.json (the English master list). Then reports, per language,
// how many strings are translated, which are missing, and any translation whose
// {placeholders} do not match the English.
//
//   node scripts/i18n-extract.mjs            report
//   node scripts/i18n-extract.mjs --missing  also write src/i18n/missing/<code>.json
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src')
const i18nDir = join(srcDir, 'i18n')
const localesDir = join(i18nDir, 'locales')

const CALL = /(?<![\w.$])tx?\(\s*(['"`])((?:\\.|(?!\1)[^\\])*?)\1\s*[,)]/g

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) { if (p !== i18nDir) walk(p, out) }
    else if (/\.(jsx?|mjs)$/.test(f)) out.push(p)
  }
  return out
}

const unescape = (s) => s.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')
const strings = new Set()
const dynamic = []
for (const file of walk(srcDir)) {
  const code = readFileSync(file, 'utf8')
  for (const m of code.matchAll(CALL)) {
    if (m[1] === '`' && m[2].includes('${')) { dynamic.push(`${file.slice(srcDir.length)}: ${m[0]}`); continue }
    if (m[2].trim()) strings.add(unescape(m[2]))
  }
}
const list = [...strings].sort((a, b) => a.localeCompare(b))
writeFileSync(join(i18nDir, 'strings.json'), JSON.stringify(list, null, 2) + '\n')
console.log(`${list.length} strings -> src/i18n/strings.json`)
if (dynamic.length) {
  console.log(`\n${dynamic.length} t() calls use \${} inside a template (cannot be translated, use {placeholders}):`)
  dynamic.forEach((d) => console.log('  ' + d))
}

const holders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',')
const writeMissing = process.argv.includes('--missing')
if (existsSync(localesDir)) {
  console.log('')
  for (const f of readdirSync(localesDir).filter((f) => f.endsWith('.json')).sort()) {
    const code = f.replace('.json', '')
    const dict = JSON.parse(readFileSync(join(localesDir, f), 'utf8'))
    const missing = list.filter((s) => typeof dict[s] !== 'string' || !dict[s].trim())
    const badHolders = list.filter((s) => typeof dict[s] === 'string' && holders(dict[s]) !== holders(s))
    const unused = Object.keys(dict).filter((k) => !strings.has(k)).length
    console.log(`${code.padEnd(4)} ${list.length - missing.length}/${list.length} translated` +
      `${missing.length ? `, ${missing.length} missing` : ''}` +
      `${badHolders.length ? `, ${badHolders.length} placeholder mismatches` : ''}` +
      `${unused ? `, ${unused} unused` : ''}`)
    badHolders.slice(0, 5).forEach((s) => console.log(`     placeholder: "${s}" -> "${dict[s]}"`))
    if (writeMissing) {
      mkdirSync(join(i18nDir, 'missing'), { recursive: true })
      writeFileSync(join(i18nDir, 'missing', `${code}.json`), JSON.stringify(missing, null, 2) + '\n')
    }
  }
}
