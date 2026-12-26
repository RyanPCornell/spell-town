// A stand-in for the online saves, for tests: node tools/mockcloud.mjs (port 7899). In the game's console:
// localStorage['spelltown-cloudbase'] = 'http://localhost:7899/' then reload. GET /_all shows what is stored; /_mode?403 makes it refuse.
import http from 'http'; const D = {}; let t = 0, mode = 0;
http.createServer((q, s) => { let b = ''; q.on('data', c => b += c).on('end', () => {
  const u = new URL(q.url, 'http://x'), id = u.pathname.slice(1), P = u.searchParams, out = (c, o) => { s.writeHead(c, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (q.method === 'OPTIONS') return out(200, {}); if (id === '_all') return out(200, D); if (id === '_mode') { mode = +u.search.slice(1) || 0; return out(200, { mode }); }
  if (mode) return out(mode, { error: { status: 'PERMISSION_DENIED' } });
  if (q.method === 'GET') return D[id] ? out(200, D[id]) : out(404, {});
  const ex = P.get('currentDocument.exists'), ut = P.get('currentDocument.updateTime');
  if (ex === 'false' && D[id]) return out(409, { error: { status: 'ALREADY_EXISTS' } }); if (ut && !D[id]) return out(404, { error: { status: 'NOT_FOUND' } });
  if (ut && D[id].updateTime !== ut) return out(400, { error: { status: 'FAILED_PRECONDITION' } });
  D[id] = { ...JSON.parse(b), updateTime: new Date(1.8e12 + ++t * 1000).toISOString() }; out(200, D[id]); }); }).listen(7899);
