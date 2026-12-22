// Wordami – plansza dnia w przeglądarce: logika bez interfejsu (wspólna dla strony i testów Node).
// Dane dnia generuje Tools/DiceOptimizer (komenda daily, Tools/DiceOptimizer/src/Daily.cs). Opis: Docs/AI/WEB_DAILY.md.
// Kodowanie listy słów MUSI być identyczne z DailyExport.EncodeWords – zgodność sprawdza PlayFabBackend/Tests/daily-core.test.js.
"use strict";

(function (root) {
  const MAX_GAMES_PER_DAY = 3;
  const MIN_SIZE = 3, MAX_SIZE = 6;

  // FNV-1a 32 z „kod:nr:gra” (tylko znaki ASCII) – ziarno strumienia XOR (DailyExport.KeySeed).
  function keySeed(code, n, game) {
    const s = code + ":" + n + ":" + game;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i) & 0xff;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h === 0 ? 0x9e3779b9 : h;
  }

  function base64ToBytes(b64) {
    const bin = (typeof atob === "function") ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Słowa planszy (małe litery, posortowane) – odwrotność DailyExport.EncodeWords (XOR xorshift32 → UTF-8 → „\n”).
  function decodeWords(b64, code, n, game) {
    const data = base64ToBytes(b64);
    let x = keySeed(code, n, game);
    for (let i = 0; i < data.length; i++) {
      x ^= x << 13; x >>>= 0;
      x ^= x >>> 17;
      x ^= x << 5; x >>>= 0;
      data[i] ^= x & 0xff;
    }
    const text = new TextDecoder("utf-8").decode(data);
    return text.length ? text.split("\n") : [];
  }

  // Numer planszy wg LOKALNEJ daty gracza (jak Wordle): epoka = plansza nr 1.
  function dayNumber(epoch, now) {
    const p = String(epoch).split("-").map(Number);
    const e = Date.UTC(p[0], p[1] - 1, p[2]);
    const t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((t - e) / 864e5) + 1;
  }

  function msToNextDay(now) {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return Math.max(0, next.getTime() - now.getTime());
  }

  // Punkty za słowo – tabela z pliku dnia (Points.CalculatePointToAdd z gry); dłuższe słowa = ostatnia wartość.
  function pointsFor(len, table) {
    if (!table || !table.length) return 0;
    return table[Math.min(len, table.length - 1)] || 0;
  }

  function isAdjacent(a, b, width) {
    if (a === b) return false;
    const ax = a % width, ay = (a - ax) / width, bx = b % width, by = (b - bx) / width;
    return Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1;
  }

  // Ścieżka na planszy dla słowa (DFS, pola bez powtórzeń, 8 sąsiadów) albo null. letters: małe litery wierszami od góry.
  function findPath(word, letters, width, height) {
    const cells = width * height, chars = Array.from(word), used = new Array(cells).fill(false), path = [];
    function step(cell, i) {
      if (used[cell] || letters[cell] !== chars[i]) return false;
      used[cell] = true; path.push(cell);
      if (i === chars.length - 1) return true;
      const x = cell % width, y = (cell - x) / width;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (step(ny * width + nx, i + 1)) return true;
        }
      used[cell] = false; path.pop();
      return false;
    }
    for (let c = 0; c < cells; c++) if (step(c, 0)) return path;
    return null;
  }

  // Odsetek wyników niższych od wyniku gracza (remisy liczone w połowie), 0–100.
  function percentBelow(score, sorted) {
    if (!sorted || !sorted.length) return null;
    let below = 0, equal = 0;
    for (const v of sorted) { if (v < score) below++; else if (v === score) equal++; }
    return Math.round(100 * (below + equal / 2) / sorted.length);
  }

  // Histogram: równe przedziały od 0 do max(wyniki, gracz); zwraca { step, counts, playerBucket }.
  function histogram(values, player, buckets) {
    const top = Math.max(player || 0, ...values, 10);
    const step = Math.max(10, Math.ceil(top / buckets / 10) * 10);
    const n = Math.floor(top / step) + 1;
    const counts = new Array(n).fill(0);
    for (const v of values) counts[Math.min(n - 1, Math.floor(v / step))]++;
    return { step, counts, playerBucket: Math.min(n - 1, Math.floor((player || 0) / step)) };
  }

  // Seria: ile kolejnych dni (kończąc na dziś albo wczoraj) ma ukończoną planszę.
  function streak(doneDays, today) {
    const set = new Set(doneDays);
    let d = set.has(today) ? today : today - 1, s = 0;
    while (set.has(d)) { s++; d--; }
    return s;
  }

  // Sprawdzenie pliku dnia (format v1) – strona nie zaufa uszkodzonym danym.
  function validateDay(day) {
    if (!day || day.v !== 1 || !Array.isArray(day.games) || day.games.length < 1 || day.games.length > MAX_GAMES_PER_DAY) return false;
    for (const g of day.games) {
      if (!(g.w >= MIN_SIZE && g.w <= MAX_SIZE && g.h === g.w)) return false;
      if (typeof g.board !== "string" || Array.from(g.board).length !== g.w * g.h) return false;
      if (!(g.time > 0) || typeof g.words !== "string") return false;
    }
    return Array.isArray(day.points) && Array.isArray(day.bots);
  }

  // ---------- wyzwanie z wynikami w linku (?w=KOD): pseudonim, wynik, liczba słów – do 8 osób, bez serwera ----------
  const CHALLENGE_MAX = 8, NICK_MAX = 16;
  function sanitizeNick(nick) {
    return String(nick || "").replace(/[\u0000-\u001f\u007f-\u009f<>{}|~]/g, "").replace(/\s+/g, " ").trim().slice(0, NICK_MAX);
  }
  function toBase64Url(bytes) {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    const b64 = (typeof btoa === "function") ? btoa(bin) : Buffer.from(bin, "binary").toString("base64");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  // entries: [{ nick, score, words }] → KOD (base64url z UTF-8 „v1;nick~wynik~słowa|…”)
  function encodeChallenge(entries) {
    const list = entries.slice(-CHALLENGE_MAX).map(e => [sanitizeNick(e.nick), Math.max(0, Math.min(100000, e.score | 0)),
      Math.max(0, Math.min(5000, e.words | 0))].join("~"));
    return toBase64Url(new TextEncoder().encode("v1;" + list.join("|")));
  }
  function decodeChallenge(code) {
    if (typeof code !== "string" || !/^[A-Za-z0-9_-]{4,600}$/.test(code)) return null;
    try {
      let b64 = code.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const text = new TextDecoder("utf-8", { fatal: true }).decode(base64ToBytes(b64));
      if (!text.startsWith("v1;")) return null;
      const out = [];
      for (const part of text.slice(3).split("|")) {
        const [nick, score, words] = part.split("~");
        if (!/^\d{1,6}$/.test(score || "") || !/^\d{1,4}$/.test(words || "")) return null;
        const n = sanitizeNick(nick), sc = Number(score), w = Number(words);
        if (!n || sc > 100000 || w > 5000) return null;
        out.push({ nick: n, score: sc, words: w });
      }
      return out.length && out.length <= CHALLENGE_MAX ? out : null;
    } catch (e) { return null; }
  }
  // Łańcuch po dopisaniu gracza: jego poprzedni wpis (ten sam pseudonim) zastąpiony, maks. 8 ostatnich, gracz zawsze w środku.
  function mergeChallenge(entries, me) {
    const others = (entries || []).filter(e => e.nick.toLowerCase() !== me.nick.toLowerCase());
    return others.slice(-(CHALLENGE_MAX - 1)).concat([me]);
  }

  // ---------- siatka emoji bez spoilerów: ile znalezionych słów przeszło przez każde pole ----------
  function heatCounts(found, letters, width, height) {
    const counts = new Array(width * height).fill(0);
    for (const w of found) { const p = findPath(w, letters, width, height); if (p) for (const c of p) counts[c]++; }
    return counts;
  }
  function emojiGrid(counts, width) {
    const sym = n => n === 0 ? "\u2B1C" : n <= 2 ? "\uD83D\uDFE8" : n <= 5 ? "\uD83D\uDFE7" : "\uD83D\uDFE5";
    const rows = [];
    for (let i = 0; i < counts.length; i += width) rows.push(counts.slice(i, i + width).map(sym).join(""));
    return rows.join("\n");
  }

  // ---------- grupa dnia (functions/api/group.js) ----------
  // Filtr wulgaryzmów dla pseudonimów i nazw grup (widzą je inni). Kopia listy i normalizacji jest w functions/api/group.js.
  const BAD_WORDS = ["kurw", "chuj", "huj", "pierd", "jeba", "jebi", "jebn", "pizd", "cipa", "cipk", "dziwk", "pedal", "szmat", "fiut", "kutas",
    "cwel", "zjeb", "fuck", "shit", "cunt", "bitch", "nigg", "fagg", "whore", "slut", "rape", "nazi", "hitler", "porn"];
  function isOffensive(text) {
    const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l")
      .replace(/0/g, "o").replace(/1|!/g, "i").replace(/3/g, "e").replace(/4|@/g, "a").replace(/5|\$/g, "s").replace(/7/g, "t")
      .replace(/[^a-zа-яіїєґ]/g, "");
    return BAD_WORDS.some(w => s.includes(w));
  }
  const GROUP_NAME_MAX = 24;
  function sanitizeGroupName(name) {
    return String(name || "").replace(/[\u0000-\u001f\u007f-\u009f<>{}|~]/g, "").replace(/\s+/g, " ").trim().slice(0, GROUP_NAME_MAX);
  }
  const GROUP_CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{7}$/;
  // Numer planszy, od której liczy się bieżący tydzień (poniedziałek), dla dnia n o dacie „RRRR-MM-DD”; nie mniej niż 1.
  function weekStart(n, date) {
    const p = String(date).split("-").map(Number);
    const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return Math.max(1, n - ((wd + 6) % 7));
  }

  // ---------- osiągnięcia (WEB_DAILY.md §4g) ----------
  // metric = nazwa wskaźnika liczonego przez stronę z zapisu w przeglądarce; tier 1–3 = brąz / srebro / złoto (kolor medalu).
  const ACHIEVEMENTS = [
    { id: "first", metric: "days", target: 1, tier: 1, icon: "\u{1F3AF}" },
    { id: "days10", metric: "days", target: 10, tier: 2, icon: "\u{1F4C5}" },
    { id: "days50", metric: "days", target: 50, tier: 3, icon: "\u{1F5D3}\uFE0F" },
    { id: "streak3", metric: "bestStreak", target: 3, tier: 1, icon: "\u{1F525}" },
    { id: "streak7", metric: "bestStreak", target: 7, tier: 2, icon: "\u{1F525}" },
    { id: "streak30", metric: "bestStreak", target: 30, tier: 3, icon: "\u{1F525}" },
    { id: "score150", metric: "bestScore", target: 150, tier: 1, icon: "\u2B50" },
    { id: "score300", metric: "bestScore", target: 300, tier: 2, icon: "\u{1F31F}" },
    { id: "score500", metric: "bestScore", target: 500, tier: 3, icon: "\u{1F4AB}" },
    { id: "words10", metric: "bestWords", target: 10, tier: 1, icon: "\u{1F4DD}" },
    { id: "words20", metric: "bestWords", target: 20, tier: 2, icon: "\u{1F4DA}" },
    { id: "words30", metric: "bestWords", target: 30, tier: 3, icon: "\u{1F9E0}" },
    { id: "long6", metric: "longest", target: 6, tier: 1, icon: "\u{1F4CF}" },
    { id: "long8", metric: "longest", target: 8, tier: 3, icon: "\u{1F419}" },
    { id: "pct10", metric: "bestPct", target: 10, tier: 2, icon: "\u{1F9E9}" },
    { id: "pct20", metric: "bestPct", target: 20, tier: 3, icon: "\u{1F48E}" },
    { id: "group", metric: "group", target: 1, tier: 1, icon: "\u{1F465}" },
    { id: "share", metric: "shared", target: 1, tier: 1, icon: "\u{1F4E3}" },
    { id: "duel", metric: "duelWins", target: 1, tier: 2, icon: "\u2694\uFE0F" },
    { id: "polyglot", metric: "langsOneDay", target: 2, tier: 2, icon: "\u{1F30D}" }
  ];
  // unlocked: { id: "RRRR-MM-DD" } – raz zdobyte zostaje (nawet gdy stary zapis zniknie). Zwraca listę do pokazania i nowe id.
  function evaluateAchievements(metrics, unlocked, date) {
    const got = Object.assign({}, unlocked || {}), fresh = [];
    const list = ACHIEVEMENTS.map(a => {
      const cur = Math.max(0, Number(metrics && metrics[a.metric]) || 0);
      if (!got[a.id] && cur >= a.target) { got[a.id] = date; fresh.push(a.id); }
      return { id: a.id, tier: a.tier, icon: a.icon, target: a.target, cur: Math.min(cur, a.target), done: !!got[a.id], at: got[a.id] || null };
    });
    return { list, fresh, unlocked: got };
  }
  // Słowa wg długości (3, 4, …, 8+): ile znalezionych i ile na planszy.
  function lengthBreakdown(found, all, minLen) {
    const lo = Math.max(1, minLen || 3), hi = 8, rows = [];
    for (let len = lo; len <= hi; len++) rows.push({ len, plus: len === hi, found: 0, total: 0 });
    const bucket = w => rows[Math.min(hi, Math.max(lo, Array.from(w).length)) - lo];
    for (const w of all) bucket(w).total++;
    for (const w of found) bucket(w).found++;
    return rows;
  }

  // ---------- wyniki dnia: prawdziwe (functions/api/stats.js) zastępują boty stopniowo (WEB_DAILY.md §4k) ----------
  // realCounts: [[wynik, liczba], …]. Przy n prawdziwych wynikach (n < minReal) zostaje część botów: round(boty × (1 − n/minReal)),
  // wybrana równomiernie z posortowanej listy (zachowuje kształt rozkładu); od minReal – tylko prawdziwe.
  function mixScores(bots, realCounts, minReal) {
    const real = [];
    for (const [v, c] of realCounts || []) for (let i = 0; i < Math.min(c | 0, 100000); i++) real.push(v | 0);
    const n = real.length, sortedBots = (bots || []).slice().sort((a, b) => a - b);
    const keep = n >= minReal ? 0 : Math.round(sortedBots.length * (1 - n / minReal));
    const picked = [];
    for (let i = 0; i < keep; i++) picked.push(sortedBots[Math.floor((i + 0.5) * sortedBots.length / keep)]);
    const values = picked.concat(real).sort((a, b) => a - b);
    return { values, real: n, mode: n === 0 ? "bots" : n >= minReal ? "real" : "mixed" };
  }

  const api = { mixScores, ACHIEVEMENTS, evaluateAchievements, lengthBreakdown, isOffensive, sanitizeGroupName, GROUP_CODE_RE, weekStart, encodeChallenge, decodeChallenge, mergeChallenge, sanitizeNick, heatCounts, emojiGrid, CHALLENGE_MAX, keySeed, decodeWords, dayNumber, msToNextDay, pointsFor, isAdjacent, findPath, percentBelow, histogram, streak,
    validateDay, MAX_GAMES_PER_DAY, MIN_SIZE, MAX_SIZE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WordamiDailyCore = api;
})(typeof window !== "undefined" ? window : globalThis);
