// Wordami – strona wyzwania na wynik: /share/KOD (od 2026-12-21; kod dekoduje share-code.js, podgląd linku – funkcja
// functions/share/[[path]].js) oraz dawne /c/?v=1&m=…&l=…&b=…&s=…&w=…&x=…&n=…&f=… (Docs/AI/SCORE_SHARE.md).
// Bez analityki i zewnętrznych skryptów. Dane z linku nie są nigdzie wysyłane – trafiają tylko do linku intent:// (otwiera grę)
// i do parametru referrer Google Play (gra odczyta wyzwanie po instalacji). Strona pokazuje planszę i wynik – nigdy słów.
"use strict";

// false = gra w Google Play jeszcze nie obsługuje wyzwań: strona pokazuje wyzwanie i zwykły link do Google Play
// (bez „Otwórz Wordami” i bez referrera). Przestawić na true po wydaniu wersji gry z ScoreShareManager.
const APP_SUPPORTS_CHALLENGES = false;

const PACKAGE_NAME = "com.MerryMothGames.Wordami";
const PLAY_URL = "https://play.google.com/store/apps/details?id=" + PACKAGE_NAME;
const MODES = ["classic", "blitz", "mega"];
const LANGS = ["pl", "en", "uk", "ro"];
const CODE_PATTERN = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/; // kod znajomego – jak FriendInviteCode / CloudScript

const TEXT = {
  pl: {
    pageTitle: "Pobijesz mój wynik w Wordami?",
    headline: "Pobijesz mój wynik w Wordami?",
    headlineNamed: "{nick} rzuca Ci wyzwanie w Wordami!",
    lead: "Ta sama plansza, te same litery – znajdź więcej słów i pobij wynik.",
    score: "{score} pkt do pobicia",
    mode: "Tryb: {mode}",
    classic: "Klasyczny", blitz: "Blitz", mega: "Mega",
    secret: "Słowa pozostają tajemnicą.",
    openButton: "Przyjmij wyzwanie w Wordami",
    playButton: "Pobierz z Google Play",
    afterInstall: "Po instalacji uruchom grę – wyzwanie będzie na Ciebie czekać.",
    androidOnly: "Wordami jest na razie dostępne tylko na Androida.",
    inAppBrowser: "Nic się nie dzieje? Otwórz ten link w przeglądarce (menu ⋮ → Otwórz w przeglądarce).",
    invalid: "Ten link wyzwania jest niepełny. Grę możesz pobrać mimo to.",
    privacyLink: "Polityka prywatności"
  },
  en: {
    pageTitle: "Can you beat my Wordami score?",
    headline: "Can you beat my Wordami score?",
    headlineNamed: "{nick} challenges you in Wordami!",
    lead: "Same board, same letters – find more words and beat the score.",
    score: "{score} pts to beat",
    mode: "Mode: {mode}",
    classic: "Classic", blitz: "Blitz", mega: "Mega",
    secret: "The words stay secret.",
    openButton: "Accept the challenge in Wordami",
    playButton: "Get it on Google Play",
    afterInstall: "After installing, open the game – the challenge will be waiting for you.",
    androidOnly: "Wordami is currently available for Android only.",
    inAppBrowser: "Nothing happens? Open this link in your browser (⋮ menu → Open in browser).",
    invalid: "This challenge link is incomplete. You can still get the game.",
    privacyLink: "Privacy Policy"
  },
  uk: {
    pageTitle: "Поб'єш мій результат у Wordami?",
    headline: "Поб'єш мій результат у Wordami?",
    headlineNamed: "{nick} кидає тобі виклик у Wordami!",
    lead: "Те саме поле, ті самі літери – знайди більше слів і побий результат.",
    score: "{score} очк. треба побити",
    mode: "Режим: {mode}",
    classic: "Класичний", blitz: "Бліц", mega: "Мега",
    secret: "Слова залишаються таємницею.",
    openButton: "Прийняти виклик у Wordami",
    playButton: "Завантажити з Google Play",
    afterInstall: "Після встановлення запусти гру – виклик чекатиме на тебе.",
    androidOnly: "Наразі Wordami доступна лише для Android.",
    inAppBrowser: "Нічого не відбувається? Відкрий це посилання в браузері (меню ⋮ → Відкрити в браузері).",
    invalid: "Це посилання-виклик неповне. Гру все одно можна завантажити.",
    privacyLink: "Політика конфіденційності"
  },
  ro: {
    pageTitle: "Poți să-mi bați scorul în Wordami?",
    headline: "Poți să-mi bați scorul în Wordami?",
    headlineNamed: "{nick} te provoacă în Wordami!",
    lead: "Aceeași tablă, aceleași litere – găsește mai multe cuvinte și bate scorul.",
    score: "{score} pct. de bătut",
    mode: "Mod: {mode}",
    classic: "Clasic", blitz: "Blitz", mega: "Mega",
    secret: "Cuvintele rămân secrete.",
    openButton: "Acceptă provocarea în Wordami",
    playButton: "Descarcă din Google Play",
    afterInstall: "După instalare, deschide jocul – provocarea te va aștepta.",
    androidOnly: "Momentan Wordami este disponibil doar pentru Android.",
    inAppBrowser: "Nu se întâmplă nimic? Deschide linkul în browser (meniul ⋮ → Deschide în browser).",
    invalid: "Acest link de provocare este incomplet. Poți descărca jocul oricum.",
    privacyLink: "Politica de confidențialitate"
  }
};

function intParam(p, name, max) {
  const raw = p.get(name);
  if (raw === null || !/^\d{1,6}$/.test(raw)) return -1;
  const n = parseInt(raw, 10);
  return n <= max ? n : -1;
}

// Krótki link /share/KOD → { present, data, shareCode }.
function readShareCode() {
  const m = /^\/share\/([^/]+)\/?$/.exec(location.pathname);
  if (!m) return null;
  const data = window.WordamiShareCode ? WordamiShareCode.decode(m[1]) : null;
  return { present: true, data: data ? { mode: data.mode, lang: data.lang, letters: data.letters, nick: data.nick, code: data.friendCode,
    score: data.score, words: data.words, longest: data.longest } : null, shareCode: m[1] };
}

// Te same reguły co ScoreChallenge.FromQuery w grze (dawny długi link /c/?…).
function readChallenge() {
  const short = readShareCode();
  if (short) return short;
  const p = new URLSearchParams(location.search);
  if (!p.has("b") && !p.has("s")) return { present: false, data: null };
  const letters = (p.get("b") || "").replace(/\s+/g, "").toUpperCase();
  const nick = (p.get("n") || "").replace(/[\u0000-\u001f<>{}]/g, "").trim().slice(0, 32);
  const code = (p.get("f") || "").toUpperCase();
  const data = {
    mode: (p.get("m") || "").toLowerCase(),
    lang: (p.get("l") || "").toLowerCase(),
    letters, nick, code,
    score: intParam(p, "s", 100000),
    words: intParam(p, "w", 5000),
    longest: intParam(p, "x", 25)
  };
  const ok = p.get("v") === "1" && MODES.includes(data.mode) && LANGS.includes(data.lang) &&
    /^\p{L}{9,36}$/u.test(letters) && data.score >= 0 && data.words >= 0 && data.longest >= 0 && nick !== "" &&
    (code === "" || CODE_PATTERN.test(code));
  return { present: true, data: ok ? data : null, query: location.search.replace(/^\?/, "") };
}

function playUrl(query, shareCode) {
  // Krótki link: ch = KOD (znaki base64url – bez dodatkowego kodowania w środku).
  if (shareCode) return PLAY_URL + "&referrer=" + encodeURIComponent("utm_source=score_challenge&utm_medium=link&ch=" + shareCode);
  if (!query) return PLAY_URL;
  // Play Install Referrer: gra po instalacji odczyta wyzwanie z parametru ch (ScoreChallenge.TryParseReferrer).
  // ch = ZAKODOWANY ciąg zapytania wyzwania (inaczej jego „&” rozbiłyby parametr), potem cały referrer kodowany jeszcze raz.
  return PLAY_URL + "&referrer=" + encodeURIComponent("utm_source=score_challenge&utm_medium=link&ch=" + encodeURIComponent(query));
}

function intentUrl(query, shareCode) {
  const target = shareCode ? "share/" + shareCode : "challenge?" + query;
  return "intent://" + target + "#Intent;scheme=wordami;package=" + PACKAGE_NAME +
    ";S.browser_fallback_url=" + encodeURIComponent(playUrl(query, shareCode)) + ";end";
}

function columns(count) {
  if (count === 9) return 3;
  if (count === 25 || count === 20) return 5;
  return 4;
}

function isAndroid() { return /Android/i.test(navigator.userAgent || ""); }
function isInAppBrowser() { return /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|; wv\)/i.test(navigator.userAgent || ""); }

document.addEventListener("DOMContentLoaded", () => {
  const { present, data, query, shareCode } = readChallenge();
  const android = isAndroid();

  function render() {
    const t = WordamiI18n.t;
    const headline = document.getElementById("headline");
    headline.textContent = data ? t("headlineNamed", { nick: data.nick }) : t("headline");
    if (data) {
      document.getElementById("score").textContent = t("score", { score: data.score.toLocaleString(WordamiI18n.lang) });
      document.getElementById("mode").textContent = t("mode", { mode: t(data.mode) });
    }
  }

  WordamiI18n.init(TEXT, render);

  document.getElementById("not-android").hidden = android;
  document.getElementById("invalid").hidden = !(present && !data);

  if (data) {
    const board = document.getElementById("board");
    board.classList.add("cols-" + columns(data.letters.length));
    for (const ch of data.letters) {
      const cell = document.createElement("span");
      cell.textContent = ch;
      board.appendChild(cell);
    }
    document.getElementById("challenge-card").hidden = false;
  }

  const usable = APP_SUPPORTS_CHALLENGES && data;
  document.getElementById("btn-play").href = usable ? playUrl(query, shareCode) : PLAY_URL;
  if (usable && android) {
    const open = document.getElementById("btn-open");
    open.href = intentUrl(query, shareCode);
    open.hidden = false;
    document.getElementById("btn-play").classList.add("secondary");
    document.getElementById("after-install").hidden = false;
    document.getElementById("in-app-browser").hidden = !isInAppBrowser();
  }
  render();
});
