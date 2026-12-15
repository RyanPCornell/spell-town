// Every {word} in quoted text must be a 2027 District Bee word. Usage: node tools/check_bee.mjs
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url'; const dir = path.dirname(fileURLToPath(import.meta.url)) + '/../js/';
globalThis.window = {}; await import(dir + 'words-data.js');
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").toLowerCase().trim();
const SET = new Set(); for (const g of window.BEE_2027) for (const e of g.words) SET.add(norm(e.word));
let bad = 0, n = 0; const seen = new Set();
for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.js') || f === 'words-data.js') continue; const src = fs.readFileSync(dir + f, 'utf8').split('\n').map(l => /^\s*\/\//.test(l) ? '' : l).join('\n');
  for (const m of src.matchAll(/(?<![$\w])\{([A-Za-zÀ-ÿ'’][A-Za-zÀ-ÿ'’ .\-]*[A-Za-zÀ-ÿ.])\}/g)) { const w = m[1]; if (/^(x|y|z|n|e|t|o|p|it|id|a|b|c|d|g|k|r|s|w)$/.test(w)) continue; n++; seen.add(norm(w));
    if (!SET.has(norm(w))) { bad++; const line = src.slice(0, m.index).split('\n').length; console.log(`${f}:${line}  {${w}}`); } } }
console.log(`${n} marked words, ${seen.size} different, ${bad} not on the list`); process.exit(bad ? 1 : 0);
