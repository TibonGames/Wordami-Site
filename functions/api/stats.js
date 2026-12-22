// Wordami – rozkład prawdziwych wyników planszy dnia (Cloudflare Pages Function, https://wordami.app/api/stats; Docs/AI/WEB_DAILY.md §4k).
// GET /api/stats?lang=pl&day=N → { n, counts: [[wynik, liczba], …] } z tabeli scores (zapis: functions/api/group.js, action "score").
// Wynik w pamięci podręcznej Cloudflare 60 s – odczyt D1 najwyżej raz na minutę na dzień i język. Brak bazy/tabeli → { n: 0, counts: [] }.

const LANGS = ["pl", "en", "uk", "ro"];

function json(body, status, maxAge) {
  return new Response(JSON.stringify(body), { status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": maxAge ? "public, max-age=" + maxAge : "no-store" } });
}

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url), q = url.searchParams;
  const lang = q.get("lang") || "", day = Number(q.get("day"));
  if (!LANGS.includes(lang) || !Number.isInteger(day) || day < 1 || day > 100000) return json({ error: "bad-request" }, 400);
  if (!env.DB) return json({ n: 0, counts: [] }, 200);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(url.origin + "/api/stats?lang=" + lang + "&day=" + day);
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  let rows = [];
  try {
    rows = (await env.DB.prepare("SELECT score, COUNT(*) AS c FROM scores WHERE lang = ?1 AND day = ?2 GROUP BY score ORDER BY score")
      .bind(lang, day).all()).results || [];
  } catch (e) {
    if (!/no such table/i.test(String(e && e.message))) throw e;
  }
  const counts = rows.map(r => [r.score | 0, r.c | 0]);
  const res = json({ n: counts.reduce((s, r) => s + r[1], 0), counts }, 200, 60);
  if (cache) { const put = cache.put(key, res.clone()); if (waitUntil) waitUntil(put); else await put; }
  return res;
}
