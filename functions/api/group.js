// Wordami – grupa dnia (Cloudflare Pages Function, https://wordami.app/api/group; Docs/AI/WEB_DAILY.md §4e).
// Link wordami.app/g/KOD → każdy, kto zagra planszę dnia, trafia do tabeli grupy: dziś, tydzień, seria.
// Bez kont: tożsamość = losowy identyfikator przeglądarki (pid, 24 znaki hex, tylko w localStorage) + pseudonim.
// Dane: baza D1 podpięta do projektu Pages jako „DB” (Settings → Bindings). Brak bazy → 503 {error:"no-db"}, a strona
// po prostu nie pokazuje grup. Tabele zakładają się same przy pierwszym użyciu.
// Darmowy plan: 100 000 wywołań funkcji dziennie (wspólnie z /share/*), D1 100 000 zapisów i 5 mln odczytów dziennie.

const EPOCH = "2026-12-22";                 // = daily/config.js (dzień 1); wynik przyjmowany tylko za dziś i wczoraj
const LANGS = ["pl", "en", "uk", "ro"];
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{7}$/;
const PID_RE = /^[a-f0-9]{24}$/;
const MAX_MEMBERS = 50, MAX_OWNED = 10, NICK_MAX = 16, NAME_MAX = 24, STREAK_DAYS = 60, KEEP_DAYS = 120;

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS groups (code TEXT PRIMARY KEY, name TEXT NOT NULL, lang TEXT NOT NULL, owner TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS group_members (code TEXT NOT NULL, pid TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, pid))",
  "CREATE INDEX IF NOT EXISTS group_members_pid ON group_members (pid)",
  "CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, nick TEXT NOT NULL, seen INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS scores (pid TEXT NOT NULL, lang TEXT NOT NULL, day INTEGER NOT NULL, score INTEGER NOT NULL, words INTEGER NOT NULL, PRIMARY KEY (pid, lang, day))"
];

// Kopia isOffensive z daily-core.js (test: PlayFabBackend/Tests/daily-core.test.js) – nicki i nazwy grup widzą inni.
const BAD = ["kurw", "chuj", "huj", "pierd", "jeba", "jebi", "jebn", "pizd", "cipa", "cipk", "dziwk", "pedal", "szmat", "fiut", "kutas",
  "cwel", "zjeb", "fuck", "shit", "cunt", "bitch", "nigg", "fagg", "whore", "slut", "rape", "nazi", "hitler", "porn"];
function isOffensive(text) {
  const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l")
    .replace(/0/g, "o").replace(/1|!/g, "i").replace(/3/g, "e").replace(/4|@/g, "a").replace(/5|\$/g, "s").replace(/7/g, "t")
    .replace(/[^a-zа-яіїєґ]/g, "");
  return BAD.some(w => s.includes(w));
}
function clean(text, max) {
  return String(text || "").replace(/[\u0000-\u001f\u007f-\u009f<>{}|~]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
function safeNick(nick) { const n = clean(nick, NICK_MAX); return n && !isOffensive(n) ? n : ""; }

function serverDay(now) { return Math.floor((now - Date.parse(EPOCH + "T00:00:00Z")) / 86400000) + 1; }

function json(body, status) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function randomCode() {
  const a = new Uint8Array(7);
  crypto.getRandomValues(a);
  return Array.from(a, b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}
async function memberId(pid) {   // krótki, jawny identyfikator członka (do usuwania z grupy) – nie zdradza pid
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("wordami-group:" + pid)));
  return Array.from(h.slice(0, 5), b => b.toString(16).padStart(2, "0")).join("");
}

async function withSchema(db, fn) {
  try { return await fn(); } catch (e) {
    if (!/no such table/i.test(String(e && e.message))) throw e;
    await db.batch(SCHEMA.map(s => db.prepare(s)));
    return await fn();
  }
}

async function touchPlayer(db, pid, nick, now) {
  const n = safeNick(nick);
  if (n) await db.prepare("INSERT INTO players (pid, nick, seen) VALUES (?1, ?2, ?3) ON CONFLICT (pid) DO UPDATE SET nick = ?2, seen = ?3").bind(pid, n, now).run();
  else await db.prepare("INSERT INTO players (pid, nick, seen) VALUES (?1, '', ?2) ON CONFLICT (pid) DO UPDATE SET seen = ?2").bind(pid, now).run();
}

// Tabela grupy: dziś (wynik dnia `day`), tydzień (suma od `from` do `day`), seria (kolejne dni z wynikiem, kończące się dziś lub wczoraj).
async function groupTable(db, code, day, from, pid) {
  const g = await db.prepare("SELECT code, name, lang, owner FROM groups WHERE code = ?1").bind(code).first();
  if (!g) return null;
  const members = (await db.prepare("SELECT m.pid AS pid, COALESCE(p.nick, '') AS nick FROM group_members m LEFT JOIN players p ON p.pid = m.pid WHERE m.code = ?1 ORDER BY m.joined")
    .bind(code).all()).results || [];
  const scores = (await db.prepare("SELECT s.pid AS pid, s.day AS day, s.score AS score, s.words AS words FROM scores s JOIN group_members m ON m.pid = s.pid AND m.code = ?1 WHERE s.lang = ?2 AND s.day > ?3 AND s.day <= ?4")
    .bind(code, g.lang, day - STREAK_DAYS, day).all()).results || [];
  const byPid = new Map();
  for (const s of scores) { if (!byPid.has(s.pid)) byPid.set(s.pid, new Map()); byPid.get(s.pid).set(s.day, s); }
  const out = [];
  for (const m of members) {
    const days = byPid.get(m.pid) || new Map();
    const t = days.get(day);
    let week = 0, weekDays = 0;
    for (const [d, s] of days) if (d >= from && d <= day) { week += s.score; weekDays++; }
    let streak = 0;
    for (let d = days.has(day) ? day : day - 1; days.has(d); d--) streak++;
    out.push({ id: await memberId(m.pid), nick: m.nick, me: m.pid === pid, today: t ? { score: t.score, words: t.words } : null, week, weekDays, streak });
  }
  return { group: { code: g.code, name: g.name, lang: g.lang, owner: !!pid && g.owner === pid }, members: out, member: out.some(m => m.me) };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: "no-db" }, 503);
  const q = new URL(request.url).searchParams;
  const code = q.get("code") || "", pid = q.get("pid") || "";
  const day = Number(q.get("day")), from = Number(q.get("from"));
  if (!CODE_RE.test(code) || !Number.isInteger(day) || day < 1 || day > 100000) return json({ error: "bad-request" }, 400);
  const weekFrom = Number.isInteger(from) ? Math.max(day - 6, Math.min(day, from)) : day - 6;
  const data = await withSchema(env.DB, () => groupTable(env.DB, code, day, weekFrom, PID_RE.test(pid) ? pid : ""));
  return data ? json(data) : json({ error: "not-found" }, 404);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "no-db" }, 503);
  let b;
  try { b = await request.json(); } catch (e) { return json({ error: "bad-request" }, 400); }
  if (!b || typeof b !== "object" || !PID_RE.test(b.pid || "")) return json({ error: "bad-request" }, 400);
  const db = env.DB, pid = b.pid, now = Date.now();
  return withSchema(db, async () => {
    switch (b.action) {
      case "create": {
        const name = clean(b.name, NAME_MAX);
        if (!name || !LANGS.includes(b.lang)) return json({ error: "bad-request" }, 400);
        if (isOffensive(name)) return json({ error: "offensive" }, 422);
        const owned = await db.prepare("SELECT COUNT(*) AS n FROM groups WHERE owner = ?1").bind(pid).first();
        if (owned && owned.n >= MAX_OWNED) return json({ error: "limit" }, 429);
        await touchPlayer(db, pid, b.nick, now);
        for (let i = 0; i < 5; i++) {
          const code = randomCode();
          const r = await db.prepare("INSERT OR IGNORE INTO groups (code, name, lang, owner, created) VALUES (?1, ?2, ?3, ?4, ?5)").bind(code, name, b.lang, pid, now).run();
          if (r.meta && r.meta.changes === 0) continue;
          await db.prepare("INSERT OR IGNORE INTO group_members (code, pid, joined) VALUES (?1, ?2, ?3)").bind(code, pid, now).run();
          return json({ code, name, lang: b.lang });
        }
        return json({ error: "busy" }, 503);
      }
      case "join": {
        if (!CODE_RE.test(b.code || "")) return json({ error: "bad-request" }, 400);
        const g = await db.prepare("SELECT code, name, lang FROM groups WHERE code = ?1").bind(b.code).first();
        if (!g) return json({ error: "not-found" }, 404);
        const already = await db.prepare("SELECT 1 AS x FROM group_members WHERE code = ?1 AND pid = ?2").bind(b.code, pid).first();
        if (!already) {
          const c = await db.prepare("SELECT COUNT(*) AS n FROM group_members WHERE code = ?1").bind(b.code).first();
          if (c && c.n >= MAX_MEMBERS) return json({ error: "full" }, 409);
          await db.prepare("INSERT OR IGNORE INTO group_members (code, pid, joined) VALUES (?1, ?2, ?3)").bind(b.code, pid, now).run();
        }
        await touchPlayer(db, pid, b.nick, now);
        return json({ code: g.code, name: g.name, lang: g.lang });
      }
      case "leave": {
        if (!CODE_RE.test(b.code || "")) return json({ error: "bad-request" }, 400);
        await db.prepare("DELETE FROM group_members WHERE code = ?1 AND pid = ?2").bind(b.code, pid).run();
        return json({ ok: true });
      }
      case "kick": {   // tylko zakładający grupę usuwa innych (np. obraźliwy pseudonim)
        if (!CODE_RE.test(b.code || "") || !/^[a-f0-9]{10}$/.test(b.member || "")) return json({ error: "bad-request" }, 400);
        const g = await db.prepare("SELECT owner FROM groups WHERE code = ?1").bind(b.code).first();
        if (!g || g.owner !== pid) return json({ error: "forbidden" }, 403);
        const ms = (await db.prepare("SELECT pid FROM group_members WHERE code = ?1").bind(b.code).all()).results || [];
        for (const m of ms) if (m.pid !== pid && await memberId(m.pid) === b.member)
          await db.prepare("DELETE FROM group_members WHERE code = ?1 AND pid = ?2").bind(b.code, m.pid).run();
        return json({ ok: true });
      }
      case "nick": {
        await touchPlayer(db, pid, b.nick, now);
        return json({ ok: true, nick: safeNick(b.nick) });
      }
      case "score": {   // pierwszy wynik dnia się liczy (powtórka nie poprawia wyniku); służy grupom i rozkładowi dnia (functions/api/stats.js)
        const day = Number(b.day), score = Number(b.score), words = Number(b.words), sd = serverDay(now);
        if (!LANGS.includes(b.lang) || !Number.isInteger(day) || day < sd - 1 || day > sd + 1 ||
          !Number.isInteger(score) || score < 0 || score > 100000 || !Number.isInteger(words) || words < 0 || words > 5000) return json({ error: "bad-request" }, 400);
        // pseudonim tylko od osób w grupach (strona wysyła nick tylko wtedy); bez grupy – sam anonimowy wynik do rozkładu dnia
        if (b.nick !== undefined) await touchPlayer(db, pid, b.nick, now);
        await db.prepare("INSERT OR IGNORE INTO scores (pid, lang, day, score, words) VALUES (?1, ?2, ?3, ?4, ?5)").bind(pid, b.lang, day, score, words).run();
        if (Math.random() < 0.01) await db.prepare("DELETE FROM scores WHERE day < ?1").bind(sd - KEEP_DAYS).run();
        return json({ ok: true });
      }
      default: return json({ error: "bad-request" }, 400);
    }
  });
}
