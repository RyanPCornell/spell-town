// A page left open for days (or kept by the browser) goes on running the old game, and anything new in a save has nowhere to show up.
// So: ask the site which version is current, and reload when this page is behind it.
const ME = +(new URL(import.meta.url).searchParams.get('v') || 0), TRIED = 'spelltown-tried', THEN = 'spelltown-then';
const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch (e) { return false; } } };
let at = 0, last = false;

// true when the site has a newer game than this page. Never throws; no answer (offline, slow) counts as no.
export async function behind(ms = 4000, every = 0) {
  if (!ME || (every && Date.now() - at < every)) return last;
  const c = new AbortController(), tm = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(location.pathname + location.search, { cache: 'reload', signal: c.signal });      // reload: the browser's own kept copy is refreshed too
    const m = r.ok && (await r.text()).match(/js\/main\.js\?v=(\d+)/); if (!m) return last; at = Date.now();
    last = +m[1] > ME && ss.get(TRIED) !== m[1]; if (last) behind.v = m[1];      // tried once already and still old: play on rather than reload forever
  } catch (e) {} finally { clearTimeout(tm); }
  return last;
}
export function renew(then) { if (!ss.set(TRIED, String(behind.v))) return false; ss.set(THEN, then || null); location.reload(); return true; }
export const after = () => { const t = ss.get(THEN); ss.set(THEN, null); return t; };      // what was being done when the page reloaded
