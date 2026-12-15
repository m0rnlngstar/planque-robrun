// Extrait les textes affichés (français) des fichiers js/ pour les dictionnaires de traduction.
//   node scripts/i18n-extract.mjs            → couverture par langue (--missing : détail des textes non traduits)
//   node scripts/i18n-extract.mjs --all      → tous les textes (JSON)
// Les ${…} des gabarits deviennent {0}, {1}… (comme dans les dictionnaires js/i18n/*.js).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARK = '\u0001';

/* ---- Lecture des chaînes JS (littéraux '…' "…" `…${…}…`) ---- */
function strings(src) {
  const out = [];
  let i = 0, prev = '';
  const regexOk = () => !prev || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /\b(return|typeof|case|in|of|delete|void|throw|new)$/.test(prev);
  function readTemplate() {           // i pointe après le `
    let s = '';
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { s += src[i + 1]; i += 2; continue; }
      if (c === '`') { i++; return s; }
      if (c === '$' && src[i + 1] === '{') { i += 2; readCode(true); s += MARK; continue; }
      s += c; i++;
    }
    return s;
  }
  function readCode(nested) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (nested && c === '}' && depth === 0) { i++; prev = '}'; return; }
      if (c === '{') depth++;
      if (c === '}') depth--;
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '\'' || c === '"') {
        const q = c; let s = ''; i++;
        while (i < src.length && src[i] !== q) { if (src[i] === '\\') { s += src[i + 1]; i += 2; } else s += src[i++]; }
        i++; out.push(s); prev = 'str'; continue;
      }
      if (c === '`') { i++; out.push(readTemplate()); prev = 'str'; continue; }
      if (c === '/' && regexOk()) {          // littéral regex
        i++; let cls = false;
        while (i < src.length && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
        i++; while (/[a-z]/i.test(src[i])) i++; prev = 'rx'; continue;
      }
      if (!/\s/.test(c)) {
        if (/[\w$]/.test(c)) { let w = ''; while (/[\w$]/.test(src[i])) w += src[i++]; prev = w; continue; }
        prev = c;
      }
      i++;
    }
  }
  readCode(false);
  return out;
}

/* ---- Découpe HTML : textes entre balises + attributs visibles ---- */
const ATTRS = /\b(title|placeholder|aria-label|alt|data-tip)="([^"]*)"/g;
function pieces(str) {
  const res = [];
  const hasTag = /<\/?[a-z][^>]*>/i.test(str);
  if (hasTag) {
    let m; ATTRS.lastIndex = 0;
    while ((m = ATTRS.exec(str))) res.push(m[2]);
    str.split(/<[^>]*>/).forEach(t => res.push(t));
  } else res.push(str);
  return res.map(norm).filter(s => useful(s, hasTag));
}
const norm = s => { let k = 0; return s.replace(/\s+/g, ' ').trim().replace(/\u0001/g, () => `{${k++}}`); };
function useful(s, inHtml) {
  const lit = s.replace(/\{\d+\}/g, '');
  if (!/[a-zà-ÿ]{2,}/i.test(lit)) return false;
  if (/^\[data-|^\(|^[\d.]+px |^[a-z]+\/[a-z]+$|\bvar\(|^url\(|^(translate|rgba?)\(|\.(jpg|png|webp)$|^[A-Z][a-z]+\/[A-Z]/.test(lit)) return false;
  if (/[=;]|=>|\$\{/.test(lit) && !/[àâäéèêëîïôöùûüç ]/i.test(lit)) return false;  // code
  if (/^[\w.-]+$/.test(lit) && !inHtml && !/^[A-ZÀ-Ý]/.test(lit)) return false;     // identifiants
  if (/^[\w-]+(\s[\w-]+)*$/.test(lit) && !/[A-ZÀ-Ý]|[àâäéèêëîïôöùûüç]/.test(lit) && lit.split(' ').length > 3) return false; // mots-clés de recherche
  if (/^(#|\.|\/|https?:|[a-z-]+:|var\(|rgba?\()/.test(lit)) return false;
  return true;
}

export function extract() {
  const files = [];
  const walk = d => readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'i18n') walk(p); } else if (/\.js$/.test(e.name) && !/^(icons|images|i18n)\.js$/.test(e.name)) files.push(p);
  });
  walk(join(ROOT, 'js'));
  const keys = new Map();
  for (const f of files) for (const s of strings(readFileSync(f, 'utf8'))) for (const p of pieces(s)) if (!keys.has(p)) keys.set(p, f.slice(ROOT.length + 1).replace(/\\/g, '/'));
  // index.html
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, '');
  for (const p of pieces(html)) if (!keys.has(p)) keys.set(p, 'index.html');
  return keys;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const keys = extract();
  if (process.argv.includes('--all')) { console.log(JSON.stringify([...keys.keys()], null, 1)); process.exit(0); }
  const langs = readdirSync(join(ROOT, 'js/i18n')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
  for (const l of langs) {
    const dict = {};
    new Function('I18N_ADD', readFileSync(join(ROOT, 'js/i18n', l + '.js'), 'utf8'))((lang, d) => Object.assign(dict, d));
    const miss = [...keys].filter(([k]) => !(k in dict));
    console.log(`${l} : ${keys.size - miss.length}/${keys.size} textes traduits`);
    if (process.argv.includes('--missing')) miss.forEach(([k, f]) => console.log(`  ${f}: ${JSON.stringify(k)}`));
  }
}
