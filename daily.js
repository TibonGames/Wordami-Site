// Wordami – plansza dnia w przeglądarce: interfejs, sterowanie, wynik, udostępnianie, zachęta do aplikacji. Teksty PL/EN poniżej
// (UK/RO – po przeglądzie tekstów; do tego czasu i18n.js pokazuje EN). Logika bez UI: daily-core.js. Opis: Docs/AI/WEB_DAILY.md.
// Bez analityki i zewnętrznych skryptów; stan gracza tylko w localStorage tej przeglądarki. Słowa gracza nigdzie nie są wysyłane.
"use strict";

(function () {
  const PACKAGE = "com.MerryMothGames.Wordami";
  const STORE_KEY = "wordami.daily.v1";
  const BOARD_LANG_KEY = "wordami.daily.board";
  const SOUND_KEY = "wordami.daily.sound";
  const HOLD_MS = 1000;
  const MISSED_MIN_LEN = 4, MISSED_SHOWN = 3;
  const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365];
  const BOARD_LANG_NAMES = { pl: "PL", en: "EN", uk: "UK", ro: "RO" };

  const TEXT = {
    pl: {
      pageTitle: "Wordami – plansza dnia",
      getApp: "Pobierz aplikację",
      loading: "Wczytywanie planszy…",
      loadError: "Nie udało się wczytać planszy. Sprawdź połączenie i odśwież stronę.",
      noBoard: "Plansza na dziś jeszcze nie jest gotowa. Wróć niedługo!",
      introTitle: "Plansza dnia #{n}",
      introTitleGame: "Plansza dnia #{n} · gra {g} z {count}",
      boardLang: "Słownik:",
      rule1: "Przeciągaj palcem po sąsiednich literach – także po skosie.",
      rule2: "Słowo ma co najmniej {min} litery, a każdej kostki użyjesz w nim raz.",
      rule3: "Dłuższe słowa dają więcej punktów. Jedna plansza dziennie – ta sama dla wszystkich.",
      ruleMulti: "Dziś {count} plansze – liczy się suma punktów.",
      startButton: "Graj",
      nextGameButton: "Następna plansza",
      soFar: "Dotychczas: {score} pkt",
      friendSame: "Znajomy zagrał już tę planszę. Pobijesz jego wynik?",
      friendOther: "Link dotyczył planszy #{n}. Dziś czeka plansza #{today}.",
      go: "Start!",
      gameOf: "gra {g}/{count}",
      already: "już było",
      holdToFinish: "Przytrzymaj, aby zakończyć",
      sound: "Dźwięk",
      timeUp: "CZAS MINĄŁ!",
      dayDone: "PLANSZA DNIA ZALICZONA",
      resultTitle: "Plansza dnia #{n}",
      points: "{score} pkt",
      words_one: "{count} słowo", words_few: "{count} słowa", words_many: "{count} słów",
      longest: "najdłuższe: {word}",
      breakdown: "Gra {g} ({size}×{size}): {score} pkt",
      foundOf: "Znaleziono {found} z {total} słów planszy",
      missedTitle: "Najdłuższe, które umknęły:",
      missedNone: "Żadne dłuższe słowo nie umknęło – brawo!",
      betterThan: "Lepiej niż {pct}% wyników dnia",
      you: "Ty",
      histLabel: "Rozkład wyników dnia",
      botsNote: "Do czasu zebrania wyników graczy porównanie obejmuje wyniki symulowane.",
      shareButton: "Udostępnij wynik",
      shareText: "Mój wynik w Wordami #{n} (plansza dnia): {score} pkt, {words}. Pobijesz go na tej samej planszy? {url}",
      shareTextMulti: "Mój wynik w Wordami #{n} ({count} plansze dnia): {score} pkt, {words}. Pobijesz go na tych samych planszach? {url}",
      copied: "Wynik z linkiem skopiowany – wklej go znajomym.",
      copyFailed: "Skopiuj ten tekst i wyślij znajomym:",
      appTitle: "Masz ochotę na kolejną rundę?",
      appBody: "W aplikacji Wordami grasz bez limitu: tryby Klasyczny, Blitz, Mega i gra własna, mecze ze znajomymi, poziomy i rekordy.",
      playButton: "Pobierz z Google Play",
      androidOnly: "Wordami jest na razie dostępne tylko na Androida.",
      inAppBrowser: "Nic się nie dzieje? Otwórz ten link w przeglądarce (menu ⋮ → Otwórz w przeglądarce).",
      nextBoard: "Nowa plansza za {time}",
      days_one: "{count} dzień", days_few: "{count} dni", days_many: "{count} dni",
      streak: "Seria: {days}",
      streakApp: "{days} z rzędu! Aplikacja zapisuje Twoje rekordy tygodnia, miesiąca i roku.",
      otherLang: "Zagraj też planszę dnia w innym języku:",
      privacyLink: "Polityka prywatności",
      deleteLink: "Usuwanie konta",
      contactLink: "Kontakt",
      credits: "Słowniki: SJP.PL (CC BY 4.0), ENABLE.",
      debugReset: "Debug: zagraj tę planszę jeszcze raz"
    },
    en: {
      pageTitle: "Wordami – daily board",
      getApp: "Get the app",
      loading: "Loading the board…",
      loadError: "Couldn't load the board. Check your connection and refresh the page.",
      noBoard: "Today's board isn't ready yet. Come back soon!",
      introTitle: "Daily board #{n}",
      introTitleGame: "Daily board #{n} · game {g} of {count}",
      boardLang: "Dictionary:",
      rule1: "Drag across neighbouring letters – diagonals count too.",
      rule2: "A word has at least {min} letters and uses each tile once.",
      rule3: "Longer words score more. One board a day – the same for everyone.",
      ruleMulti: "{count} boards today – your total counts.",
      startButton: "Play",
      nextGameButton: "Next board",
      soFar: "So far: {score} pts",
      friendSame: "A friend has played this board. Can you beat their score?",
      friendOther: "That link was for board #{n}. Today's board is #{today}.",
      go: "Go!",
      gameOf: "game {g}/{count}",
      already: "already found",
      holdToFinish: "Hold to finish",
      sound: "Sound",
      timeUp: "TIME'S UP!",
      dayDone: "DAILY BOARD COMPLETE",
      resultTitle: "Daily board #{n}",
      points: "{score} pts",
      words_one: "{count} word", words_other: "{count} words",
      longest: "longest: {word}",
      breakdown: "Game {g} ({size}×{size}): {score} pts",
      foundOf: "You found {found} of {total} words on the board",
      missedTitle: "Longest words you missed:",
      missedNone: "You didn't miss any longer word – well done!",
      betterThan: "Better than {pct}% of today's scores",
      you: "You",
      histLabel: "Today's score distribution",
      botsNote: "Until we've collected enough player scores, the comparison includes simulated results.",
      shareButton: "Share score",
      shareText: "My Wordami #{n} score (daily board): {score} pts, {words}. Can you beat it on the same board? {url}",
      shareTextMulti: "My Wordami #{n} score ({count} daily boards): {score} pts, {words}. Can you beat it on the same boards? {url}",
      copied: "Score and link copied – paste it to your friends.",
      copyFailed: "Copy this text and send it to your friends:",
      appTitle: "Fancy another round?",
      appBody: "In the Wordami app you can play as many rounds as you like: Classic, Blitz, Mega and custom games, matches with friends, levels and records.",
      playButton: "Get it on Google Play",
      androidOnly: "Wordami is currently available for Android only.",
      inAppBrowser: "Nothing happens? Open this link in your browser (⋮ menu → Open in browser).",
      nextBoard: "New board in {time}",
      days_one: "{count} day", days_other: "{count} days",
      streak: "Streak: {days}",
      streakApp: "{days} in a row! The app keeps your weekly, monthly and yearly records.",
      otherLang: "Also play today's board in another language:",
      privacyLink: "Privacy Policy",
      deleteLink: "Account deletion",
      contactLink: "Contact",
      credits: "Dictionaries: SJP.PL (CC BY 4.0), ENABLE.",
      debugReset: "Debug: play this board again"
    }
  };

  const C = window.WordamiDailyCore;
  const CFG = window.WORDAMI_DAILY;
  const $ = id => document.getElementById(id);
  const t = (key, vars) => window.WordamiI18n.t(key, vars);

  function pluralForm(count) {
    const lang = window.WordamiI18n.lang;
    if (lang === "pl") {
      if (count === 1) return "one";
      const m10 = count % 10, m100 = count % 100;
      return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? "few" : "many";
    }
    return count === 1 ? "one" : "other";
  }
  function tp(base, count, vars) {
    const form = pluralForm(count);
    const table = TEXT[window.WordamiI18n.lang] || TEXT.en;
    const key = table[base + "_" + form] ? base + "_" + form : (table[base + "_other"] ? base + "_other" : base + "_many");
    return t(key, Object.assign({ count: count.toLocaleString(locale()) }, vars || {}));
  }
  function locale() { return window.WordamiI18n.lang === "pl" ? "pl-PL" : "en-GB"; }
  function fmtTime(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function fmtClock(ms) {
    const s = Math.floor(ms / 1000);
    return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, "0")).join(":");
  }
  const upper = w => w.toLocaleUpperCase(code === "uk" ? "uk" : code === "ro" ? "ro" : code === "pl" ? "pl" : "en");

  // ---------------- stan zapisany (localStorage) ----------------
  let store = loadStore();
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === "object" && s.plays && Array.isArray(s.done)) return s;
    } catch (e) { /* prywatne okno albo uszkodzony zapis */ }
    return { plays: {}, done: [] };
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* bez zapisu – gra działa dalej */ }
  }
  function pruneStore() {
    for (const key of Object.keys(store.plays)) {
      const n = Number(key.split(":")[1]);
      if (!(n >= today - 40)) delete store.plays[key];
    }
    store.done = store.done.filter(n => n >= today - 400);
  }
  function record() {
    const key = code + ":" + today;
    return store.plays[key] || (store.plays[key] = { games: [] });
  }

  // ---------------- dane dnia ----------------
  let today = 1, code = "en", day = null, games = [];
  let friend = null; // { n, lang } z linku /d/<nr>/<język>
  let screen = "loading", resultIsFresh = false;

  function availableLangs() { return CFG && CFG.langs ? Object.keys(CFG.langs).filter(l => CFG.langs[l].last >= today) : []; }

  function pickBoardLang() {
    const langs = availableLangs();
    if (friend && langs.includes(friend.lang)) return friend.lang;
    let saved = null;
    try { saved = localStorage.getItem(BOARD_LANG_KEY); } catch (e) { /* brak */ }
    if (langs.includes(saved)) return saved;
    if (langs.includes(window.WordamiI18n.lang)) return window.WordamiI18n.lang;
    return langs.includes("en") ? "en" : langs[0];
  }

  async function loadDay() {
    show("loading");
    $("loading-text").textContent = t("loading");
    const entry = CFG.langs[code];
    if (!entry || today > entry.last || today < entry.first) { $("loading-text").textContent = t("noBoard"); return; }
    try {
      const res = await fetch("/daily/" + code + "/" + today + ".json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!C.validateDay(data) || data.n !== today || data.lang !== code) throw new Error("invalid day file");
      day = data;
      games = day.games.map((g, i) => {
        const letters = Array.from(g.board);
        return { w: g.w, h: g.h, time: g.time, letters, lower: letters.map(c => c.toLowerCase()), count: g.count, maxPoints: g.maxPoints,
          words: new Set(C.decodeWords(g.words, code, today, i)) };
      });
    } catch (e) {
      $("loading-text").textContent = t("loadError");
      return;
    }
    route();
  }

  // Która gra dnia jest następna / w toku; wszystkie zakończone → wynik.
  function route() {
    const rec = record();
    for (let g = 0; g < games.length; g++) {
      const st = rec.games[g];
      if (st && st.done) continue;
      if (st && st.start) {
        if (Date.now() < st.start + games[g].time * 1000) return startGame(g, true);
        finishGame(g, false);
        continue;
      }
      return showIntro(g);
    }
    showResult();
  }

  // ---------------- ekrany ----------------
  function show(name) {
    screen = name;
    for (const s of ["loading", "intro", "play", "result"]) $("s-" + s).hidden = s !== name;
  }

  let introGame = 0;
  function showIntro(g) {
    introGame = g;
    show("intro");
    renderIntro();
  }
  function renderIntro() {
    const g = introGame, game = games[g], count = games.length;
    $("intro-title").textContent = count > 1 ? t("introTitleGame", { n: today, g: g + 1, count }) : t("introTitle", { n: today });
    $("intro-meta").textContent = game.w + "×" + game.h + " · " + fmtTime(game.time * 1000);
    const rules = [t("rule1"), t("rule2", { min: day.minLen }), t("rule3")];
    if (count > 1) rules.push(t("ruleMulti", { count }));
    $("rules").replaceChildren(...rules.map(r => { const li = document.createElement("li"); li.textContent = r; return li; }));
    const soFar = record().games.slice(0, g).reduce((s, st) => s + (st && st.score || 0), 0);
    $("sofar").hidden = g === 0;
    $("sofar").textContent = t("soFar", { score: soFar.toLocaleString(locale()) });
    $("btn-start").textContent = g === 0 ? t("startButton") : t("nextGameButton");
    const fn = $("friend-note");
    fn.hidden = !friend || g > 0;
    if (friend) fn.textContent = friend.n === today ? t("friendSame") : t("friendOther", { n: friend.n, today });
    renderBoardLang($("intro-boardlang"), g === 0 && !record().games.some(st => st && st.start));
    renderTiles($("intro-board"), game, true);
  }

  function renderBoardLang(container, enabled) {
    const langs = availableLangs();
    container.replaceChildren();
    if (langs.length < 2 || !enabled) { container.hidden = true; return; }
    container.hidden = false;
    const label = document.createElement("span");
    label.textContent = t("boardLang");
    container.appendChild(label);
    for (const l of langs) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = BOARD_LANG_NAMES[l] || l.toUpperCase();
      b.setAttribute("aria-pressed", String(l === code));
      b.addEventListener("click", () => switchBoardLang(l));
      container.appendChild(b);
    }
  }

  function switchBoardLang(l) {
    if (l === code) return;
    code = l;
    friend = friend && friend.lang === l ? friend : null;
    try { localStorage.setItem(BOARD_LANG_KEY, l); } catch (e) { /* brak */ }
    loadDay();
  }

  function renderTiles(container, game, blank) {
    container.style.setProperty("--n", game.w);
    container.closest(".boardwrap").style.setProperty("--n", game.w);
    const tiles = [];
    for (let i = 0; i < game.letters.length; i++) {
      const d = document.createElement("div");
      d.className = "tile" + (blank ? " blank" : "");
      d.textContent = blank ? "W" : game.letters[i];
      tiles.push(d);
    }
    container.replaceChildren(...tiles);
    return tiles;
  }

  // ---------------- runda ----------------
  let current = -1, game = null, tiles = [], path = [], playing = false, endAt = 0, timerId = 0, pointerId = null;

  function startGame(g, resume) {
    current = g;
    game = games[g];
    show("play");
    tiles = renderTiles($("board"), game, !resume);
    $("found").replaceChildren();
    const st = record().games[g] || { found: [], score: 0 };
    for (const w of st.found || []) addChip(w, false);
    $("score").textContent = String(st.score || 0);
    $("gameof").textContent = games.length > 1 ? t("gameOf", { g: g + 1, count: games.length }) : "";
    $("current").textContent = "";
    $("timer").textContent = fmtTime(game.time * 1000);
    $("timer").classList.remove("warn");
    clearPath();
    if (resume) { begin(st.start); return; }
    countdown(() => {
      const rec = record();
      rec.games[g] = { found: [], score: 0, start: Date.now(), done: false };
      saveStore();
      tiles.forEach((d, i) => { d.classList.remove("blank"); d.textContent = game.letters[i]; });
      begin(rec.games[g].start);
    });
  }

  function countdown(done) {
    const el = $("countdown");
    const steps = ["3", "2", "1", t("go")];
    let i = 0;
    el.hidden = false;
    el.textContent = steps[0];
    sound.play("tick");
    const id = setInterval(() => {
      i++;
      if (i >= steps.length) { clearInterval(id); el.hidden = true; done(); return; }
      el.textContent = steps[i];
      if (i < steps.length - 1) sound.play("tick");
    }, 650);
  }

  function begin(start) {
    endAt = start + game.time * 1000;
    playing = true;
    clearInterval(timerId);
    timerId = setInterval(tick, 200);
    tick();
  }

  function tick() {
    const left = endAt - Date.now();
    const el = $("timer");
    el.textContent = fmtTime(left);
    el.classList.toggle("warn", left <= 10000);
    if (left <= 0) finishGame(current, true);
  }

  function finishGame(g, live) {
    const rec = record();
    const st = rec.games[g] || (rec.games[g] = { found: [], score: 0, start: Date.now() - games[g].time * 1000 });
    st.done = true;
    st.score = (st.found || []).reduce((s, w) => s + C.pointsFor(Array.from(w).length, day.points), 0);
    if (rec.games.filter(x => x && x.done).length >= games.length && !store.done.includes(today)) store.done.push(today);
    saveStore();
    if (!live) return;
    playing = false;
    clearInterval(timerId);
    endPointer();
    sound.play("end");
    resultIsFresh = true;
    if (g + 1 < games.length) showIntro(g + 1); else showResult();
  }

  // --- wskazywanie kostek (Pointer Events: dotyk i mysz) ---
  function cellAt(e, radius) {
    const rect = $("board").getBoundingClientRect();
    const pitch = rect.width / game.w;
    const col = Math.floor((e.clientX - rect.left) / pitch), row = Math.floor((e.clientY - rect.top) / pitch);
    if (col < 0 || row < 0 || col >= game.w || row >= game.h) return -1;
    const cell = row * game.w + col;
    // tylko środek kostki (promień w rozstawach pól) – ruch po skosie nie zahacza o sąsiednie pola
    const r = tiles[cell].getBoundingClientRect();
    const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) / pitch;
    return d > radius ? -1 : cell;
  }

  function onDown(e) {
    if (!playing || pointerId !== null) return;
    e.preventDefault();
    pointerId = e.pointerId;
    try { $("boardwrap").setPointerCapture(e.pointerId); } catch (err) { /* stare przeglądarki */ }
    sound.unlock();
    clearPath();
    extend(cellAt(e, 0.72));
  }
  function onMove(e) {
    if (e.pointerId !== pointerId || !playing) return;
    e.preventDefault();
    extend(cellAt(e, 0.42));
  }
  function onUp(e) {
    if (e.pointerId !== pointerId) return;
    endPointer();
    submit();
  }
  function endPointer() {
    pointerId = null;
  }

  function extend(cell) {
    if (cell < 0) return;
    const last = path[path.length - 1];
    if (cell === last) return;
    if (path.length > 1 && cell === path[path.length - 2]) {
      tiles[last].classList.remove("on");
      path.pop();
    } else if (path.length === 0 || (!path.includes(cell) && C.isAdjacent(last, cell, game.w))) {
      path.push(cell);
      tiles[cell].classList.add("on");
      sound.play("tap", path.length);
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* brak */ } }
    } else return;
    drawPath();
  }

  function drawPath() {
    const word = path.map(i => game.letters[i]).join("");
    const el = $("current");
    el.className = "current";
    el.textContent = word;
    // środki kostek z układu strony (siatka ma odstępy – nie liczymy ich z indeksu)
    const wrap = $("boardwrap").getBoundingClientRect();
    $("trail").setAttribute("viewBox", "0 0 " + wrap.width.toFixed(1) + " " + wrap.height.toFixed(1));
    const line = $("trail-line");
    line.setAttribute("stroke-width", (wrap.width / game.w * 0.16).toFixed(1));
    line.setAttribute("points", path.map(i => {
      const r = tiles[i].getBoundingClientRect();
      return (r.left - wrap.left + r.width / 2).toFixed(1) + "," + (r.top - wrap.top + r.height / 2).toFixed(1);
    }).join(" "));
  }

  function clearPath() {
    for (const i of path) if (tiles[i]) tiles[i].classList.remove("on");
    path = [];
    $("trail-line").setAttribute("points", "");
  }

  function submit() {
    const cells = path.slice();
    const word = cells.map(i => game.lower[i]).join("");
    const shown = cells.map(i => game.letters[i]).join("");
    clearPath();
    const el = $("current");
    if (cells.length < day.minLen) { el.textContent = ""; return; }
    const st = record().games[current];
    if (st.found.includes(word)) {
      el.className = "current dup";
      el.textContent = shown + " – " + t("already");
      flashChip(word);
      return;
    }
    if (!game.words.has(word)) {
      el.className = "current bad";
      el.textContent = shown;
      sound.play("wrong");
      return;
    }
    const pts = C.pointsFor(cells.length, day.points);
    st.found.push(word);
    st.score = (st.score || 0) + pts;
    saveStore();
    $("score").textContent = String(st.score);
    el.className = "current ok";
    el.textContent = shown + " +" + pts;
    for (const i of cells) { tiles[i].classList.remove("hit"); void tiles[i].offsetWidth; tiles[i].classList.add("hit"); }
    addChip(word, true);
    sound.play("word");
  }

  function chipClass(len) { return len >= 8 ? "l8" : len >= 5 ? "l" + len : ""; }
  function addChip(word, front) {
    const li = document.createElement("li");
    const len = Array.from(word).length;
    li.className = chipClass(len);
    li.dataset.word = word;
    li.textContent = upper(word);
    const list = $("found");
    if (front) list.prepend(li); else list.append(li);
  }
  function flashChip(word) {
    for (const li of $("found").children)
      if (li.dataset.word === word) { li.classList.remove("flash"); void li.offsetWidth; li.classList.add("flash"); }
  }

  // --- przytrzymanie, aby zakończyć ---
  let holdTimer = 0;
  function holdStart(e) {
    if (!playing) return;
    e.preventDefault();
    $("btn-finish").classList.add("active");
    holdTimer = setTimeout(() => { holdEnd(); finishGame(current, true); }, HOLD_MS);
  }
  function holdEnd() {
    clearTimeout(holdTimer);
    $("btn-finish").classList.remove("active");
  }

  // ---------------- wynik ----------------
  let nextTimer = 0;
  function showResult() {
    show("result");
    renderResult();
    clearInterval(nextTimer);
    nextTimer = setInterval(renderNext, 1000);
  }

  function renderResult() {
    const rec = record();
    const total = rec.games.reduce((s, st) => s + (st && st.score || 0), 0);
    const found = rec.games.flatMap(st => (st && st.found) || []);
    const longest = found.slice().sort((a, b) => Array.from(b).length - Array.from(a).length || a.localeCompare(b))[0];
    $("res-head").textContent = resultIsFresh ? t("timeUp") : t("dayDone");
    $("res-title").textContent = t("resultTitle", { n: today });
    $("res-score").textContent = t("points", { score: total.toLocaleString(locale()) });
    $("res-stats").textContent = tp("words", found.length) + (longest ? " · " + t("longest", { word: upper(longest) }) : "");

    const bd = $("res-breakdown");
    bd.hidden = games.length < 2;
    bd.replaceChildren(...games.map((g, i) => {
      const li = document.createElement("li");
      li.textContent = t("breakdown", { g: i + 1, size: g.w, score: ((rec.games[i] && rec.games[i].score) || 0).toLocaleString(locale()) });
      return li;
    }));

    const totalWords = games.reduce((s, g) => s + g.words.size, 0);
    $("res-found").textContent = t("foundOf", { found: found.length.toLocaleString(locale()), total: totalWords.toLocaleString(locale()) });
    const foundSet = new Set(found);
    const missed = [];
    games.forEach(g => g.words.forEach(w => { if (!foundSet.has(w) && Array.from(w).length >= MISSED_MIN_LEN) missed.push(w); }));
    missed.sort((a, b) => Array.from(b).length - Array.from(a).length || a.localeCompare(b));
    $("res-missed-title").textContent = missed.length ? t("missedTitle") : t("missedNone");
    $("res-missed").replaceChildren(...missed.slice(0, MISSED_SHOWN).map(w => {
      const s = document.createElement("span");
      s.className = "chip " + chipClass(Array.from(w).length);
      s.textContent = upper(w);
      return s;
    }));

    const pct = C.percentBelow(total, day.bots);
    $("res-pct").textContent = pct === null ? "" : t("betterThan", { pct });
    drawHistogram(total);

    const campaign = resultIsFresh ? "daily_result" : "daily_played";
    setupAppButtons(campaign);
    const streak = C.streak(store.done, today);
    $("res-streak").textContent = streak > 0 ? t("streak", { days: tp("days", streak) }) : "";
    const milestone = resultIsFresh && STREAK_MILESTONES.includes(streak);
    $("streak-app").hidden = !milestone;
    if (milestone) $("streak-app").textContent = t("streakApp", { days: tp("days", streak) });
    if (milestone) setupAppButtons("daily_streak");

    const others = availableLangs().filter(l => l !== code && !(store.plays[l + ":" + today] && store.plays[l + ":" + today].games.length >= 1 &&
      store.plays[l + ":" + today].games.every(st => st && st.done)));
    const ol = $("otherlang");
    ol.hidden = others.length === 0;
    if (others.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = t("otherLang");
      ol.replaceChildren(p, ...others.map(l => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn secondary";
        b.style.minWidth = "auto";
        b.textContent = BOARD_LANG_NAMES[l] || l.toUpperCase();
        b.addEventListener("click", () => { friend = null; resultIsFresh = false; switchBoardLang(l); });
        return b;
      }));
    }
    renderNext();
  }

  function renderNext() {
    if (screen !== "result") return;
    const now = new Date();
    // nowy dzień → nowa plansza (przed datą planszy nr 1 strona pokazuje planszę nr 1 – bez przeładowań)
    if (Math.max(1, C.dayNumber(CFG.epoch, now)) !== today) { location.reload(); return; }
    $("res-next").textContent = t("nextBoard", { time: fmtClock(C.msToNextDay(now)) });
  }

  function drawHistogram(player) {
    const svg = $("res-hist");
    const ns = "http://www.w3.org/2000/svg";
    svg.replaceChildren();
    svg.setAttribute("aria-label", t("histLabel"));
    const h = C.histogram(day.bots, player, 24);
    const W = 360, H = 96, top = 16, bottom = 4, gap = 2;
    const bw = W / h.counts.length;
    const peak = Math.max(...h.counts, 1);
    h.counts.forEach((c, i) => {
      const r = document.createElementNS(ns, "rect");
      const bh = Math.max(c ? 2 : 0, (H - top - bottom) * c / peak);
      r.setAttribute("x", String(i * bw + gap / 2));
      r.setAttribute("width", String(Math.max(1, bw - gap)));
      r.setAttribute("y", String(H - bottom - bh));
      r.setAttribute("height", String(bh));
      r.setAttribute("rx", "2");
      if (i === h.playerBucket) r.setAttribute("class", "me");
      svg.appendChild(r);
    });
    const mark = document.createElementNS(ns, "rect");
    mark.setAttribute("class", "me");
    mark.setAttribute("x", String(h.playerBucket * bw + bw / 2 - 1));
    mark.setAttribute("width", "2");
    mark.setAttribute("y", String(top - 2));
    mark.setAttribute("height", String(H - top - bottom + 2));
    svg.appendChild(mark);
    const label = document.createElementNS(ns, "text");
    const x = h.playerBucket * bw + bw / 2;
    label.setAttribute("x", String(Math.min(W - 4, Math.max(4, x))));
    label.setAttribute("y", "11");
    label.setAttribute("text-anchor", x < 20 ? "start" : x > W - 20 ? "end" : "middle");
    label.textContent = t("you");
    svg.appendChild(label);
  }

  // ---------------- udostępnianie ----------------
  function shareText() {
    const rec = record();
    const total = rec.games.reduce((s, st) => s + (st && st.score || 0), 0);
    const words = rec.games.reduce((s, st) => s + ((st && st.found) || []).length, 0);
    const url = "https://wordami.app/d/" + today + "/" + code;
    const vars = { n: today, score: total.toLocaleString(locale()), words: tp("words", words), url, count: games.length };
    return t(games.length > 1 ? "shareTextMulti" : "shareText", vars);
  }

  async function share() {
    const text = shareText();
    const status = $("share-status"), box = $("share-box");
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = t("copied");
      status.hidden = false;
      box.hidden = true;
    } catch (e) {
      status.textContent = t("copyFailed");
      status.hidden = false;
      box.value = text;
      box.hidden = false;
      box.select();
    }
  }

  // ---------------- zachęta do aplikacji ----------------
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isInApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Line\/|; wv\)/i.test(ua);

  function playUrl(campaign) {
    return "https://play.google.com/store/apps/details?id=" + PACKAGE + "&referrer=" +
      encodeURIComponent("utm_source=wordami_web&utm_campaign=" + campaign);
  }
  function setupAppButtons(campaign) {
    const btn = $("btn-play");
    btn.href = playUrl(campaign);
    btn.hidden = isIOS;
    $("not-android").hidden = isAndroid;
    $("in-app-browser").hidden = !(isAndroid && isInApp);
  }

  // ---------------- dźwięki (klipy z gry, ładowane po pierwszym dotknięciu) ----------------
  const sound = (function () {
    const files = { tap: "/sounds/tap.mp3", word: "/sounds/word.mp3", wrong: "/sounds/wrong.mp3", end: "/sounds/end.mp3", tick: "/sounds/tick.mp3" };
    const cache = {};
    let enabled = true, unlocked = false;
    try { enabled = localStorage.getItem(SOUND_KEY) !== "off"; } catch (e) { /* brak */ }
    function get(name) {
      if (!cache[name]) { cache[name] = new Audio(files[name]); cache[name].preload = "auto"; }
      return cache[name];
    }
    return {
      unlock() { if (!unlocked) { unlocked = true; Object.keys(files).forEach(get); } },
      play(name, step) {
        if (!enabled || !unlocked) return;
        const a = get(name);
        try {
          a.currentTime = 0;
          if (name === "tap") { a.preservesPitch = false; a.playbackRate = Math.min(1.6, 1 + 0.05 * ((step || 1) - 1)); }
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* brak dźwięku */ }
      },
      get enabled() { return enabled; },
      toggle() {
        enabled = !enabled;
        try { localStorage.setItem(SOUND_KEY, enabled ? "on" : "off"); } catch (e) { /* brak */ }
        return enabled;
      }
    };
  })();

  function renderSoundButton() {
    const b = $("btn-sound");
    b.setAttribute("aria-pressed", String(sound.enabled));
    b.setAttribute("aria-label", t("sound"));
    $("sound-waves").style.display = sound.enabled ? "" : "none";
  }

  // ---------------- debug (TYMCZASOWE, do testów właściciela) ----------------
  // Tylko z ?debug w adresie (np. https://wordami.app/?debug): przycisk kasuje zapis dzisiejszej planszy bieżącego języka
  // (wynik i dzień serii) i przeładowuje stronę. Gracze bez ?debug go nie widzą. Usunąć po testach (Docs/AI/WEB_DAILY.md §5).
  function setupDebugReset() {
    if (!new URLSearchParams(location.search).has("debug") && location.hash !== "#debug") return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn secondary";
    b.style.margin = "4px auto 8px";
    b.style.display = "block";
    b.dataset.i18n = "debugReset";
    b.textContent = t("debugReset");
    b.addEventListener("click", () => {
      delete store.plays[code + ":" + today];
      if (!Object.keys(store.plays).some(k => k.endsWith(":" + today))) store.done = store.done.filter(n => n !== today);
      saveStore();
      location.reload();
    });
    document.querySelector("main.daily").prepend(b); // na górze – widoczny na każdym ekranie bez przewijania
  }

  // ---------------- start ----------------
  function rerender() {
    document.title = t("pageTitle");
    $("header-app").href = playUrl("daily_header");
    renderSoundButton();
    if (screen === "intro") renderIntro();
    else if (screen === "result") renderResult();
    else if (screen === "play") $("gameof").textContent = games.length > 1 ? t("gameOf", { g: current + 1, count: games.length }) : "";
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.WordamiI18n.init(TEXT, rerender);
    if (!C || !CFG || !CFG.epoch || !CFG.langs) { $("loading-text").textContent = t("loadError"); return; }
    today = Math.max(1, C.dayNumber(CFG.epoch, new Date()));
    const m = /^\/d\/(\d{1,5})(?:\/([a-z]{2}))?\/?$/.exec(location.pathname);
    if (m) friend = { n: Number(m[1]), lang: m[2] || null };
    pruneStore();
    code = pickBoardLang();
    if (!code) { $("loading-text").textContent = t("noBoard"); return; }

    const wrap = $("boardwrap");
    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onUp);
    wrap.addEventListener("contextmenu", e => e.preventDefault());
    $("btn-start").addEventListener("click", () => { sound.unlock(); startGame(introGame, false); });
    const fin = $("btn-finish");
    fin.addEventListener("pointerdown", holdStart);
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) fin.addEventListener(ev, holdEnd);
    fin.addEventListener("contextmenu", e => e.preventDefault());
    $("btn-share").addEventListener("click", share);
    $("btn-sound").addEventListener("click", () => { sound.toggle(); renderSoundButton(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && playing) tick(); });
    setupDebugReset();
    rerender();
    loadDay();
  });
})();
