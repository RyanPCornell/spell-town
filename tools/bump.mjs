// Before every deploy: node tools/bump.mjs 12
// Gives index.html, style.css and EVERY js module the same version, so a browser can never mix old files with new ones.
import fs from 'fs'; const v = process.argv[2]; if (!/^\d+$/.test(v || '')) throw new Error('usage: node tools/bump.mjs <number>');
let h = fs.readFileSync('index.html', 'utf8');
h = h.replace(/(style\.css|js\/main\.js)\?v=\d+/g, `$1?v=${v}`);
h = h.replace(/(<script type="importmap">\s*)(\{[\s\S]*?\})(\s*<\/script>)/, (m, a, j, b) => { const o = JSON.parse(j); for (const k of Object.keys(o.imports)) if (k.startsWith('./js/')) delete o.imports[k];
  for (const f of fs.readdirSync('js').filter(f => f.endsWith('.js') && f !== 'main.js').sort()) o.imports[`./js/${f}`] = `./js/${f}?v=${v}`; return a + JSON.stringify(o) + b; });
fs.writeFileSync('index.html', h); console.log('version', v);
