// Wordami – strona zaproszenia /invite/KOD (dawniej /i/?c=KOD). Projekt: Docs/AI/FRIEND_INVITE_LINKS.md §2 i §5.
// Bez analityki i zewnętrznych skryptów. Kod z linku nie jest nigdzie wysyłany – trafia tylko do adresu
// Google Play (parametr referrer, odczytywany przez grę po instalacji) i do linku intent:// otwierającego grę.
"use strict";

// ETAP 1 (2026-11-28): gra nie obsługuje jeszcze linków zaproszeń ani kodu znajomego.
// false = strona pokazuje tylko zaproszenie i przycisk Google Play (bez kodu i bez „Otwórz Wordami”).
// Przestawić na true dopiero, gdy w Google Play jest wersja gry z FriendInviteManager (etap 2).
const APP_SUPPORTS_INVITES = true; // włączone 2026-12-21 (właściciel) – wersja z zaproszeniami w Sklepie Play

const PACKAGE_NAME = "com.MerryMothGames.Wordami";
const PLAY_URL = "https://play.google.com/store/apps/details?id=" + PACKAGE_NAME;
// Alfabet kodu bez mylących znaków (0/O/1/I/L) – musi być zgodny z CloudScript (FRIEND_INVITE_LINKS.md §3.1).
const CODE_PATTERN = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

const INVITE_TEXT = {
  pl: {
    pageTitle: "Zagraj ze mną w Wordami!",
    headline: "Zaproszenie do gry w Wordami!",
    lead: "Szukajcie słów na planszy z literami i grajcie razem mecze online.",
    openButton: "Otwórz Wordami",
    playButton: "Pobierz z Google Play",
    afterInstall: "Po instalacji uruchom grę – znajomy doda się sam.",
    androidOnly: "Wordami jest na razie dostępne tylko na Androida.",
    inAppBrowser: "Nic się nie dzieje? Otwórz ten link w przeglądarce (menu ⋮ → Otwórz w przeglądarce).",
    codeLabel: "Kod znajomego",
    codeHint: "Jeśli znajomy nie doda się sam, wpisz ten kod w grze: Znajomi → Zaproś znajomego.",
    invalidCode: "Ten link jest niepełny – kod zaproszenia jest nieprawidłowy. Grę możesz pobrać mimo to.",
    privacyLink: "Polityka prywatności"
  },
  en: {
    pageTitle: "Play Wordami with me!",
    headline: "You're invited to play Wordami!",
    lead: "Find words on a board of letters and play online matches together.",
    openButton: "Open Wordami",
    playButton: "Get it on Google Play",
    afterInstall: "After installing, open the game – your friend will be added automatically.",
    androidOnly: "Wordami is currently available for Android only.",
    inAppBrowser: "Nothing happens? Open this link in your browser (⋮ menu → Open in browser).",
    codeLabel: "Friend code",
    codeHint: "If your friend isn't added automatically, enter this code in the game: Friends → Invite a friend.",
    invalidCode: "This link is incomplete – the invite code is invalid. You can still get the game.",
    privacyLink: "Privacy Policy"
  },
  uk: {
    pageTitle: "Зіграй зі мною у Wordami!",
    headline: "Запрошення зіграти у Wordami!",
    lead: "Шукайте слова на полі з літерами та грайте разом онлайн-матчі.",
    openButton: "Відкрити Wordami",
    playButton: "Завантажити з Google Play",
    afterInstall: "Після встановлення запусти гру – друга буде додано автоматично.",
    androidOnly: "Наразі Wordami доступна лише для Android.",
    inAppBrowser: "Нічого не відбувається? Відкрий це посилання в браузері (меню ⋮ → Відкрити в браузері).",
    codeLabel: "Код друга",
    codeHint: "Якщо друга не додано автоматично, введи цей код у грі: Друзі → Запросити друга.",
    invalidCode: "Це посилання неповне – код запрошення недійсний. Гру все одно можна завантажити.",
    privacyLink: "Політика конфіденційності"
  },
  ro: {
    pageTitle: "Joacă Wordami cu mine!",
    headline: "Ești invitat să joci Wordami!",
    lead: "Găsiți cuvinte pe o tablă cu litere și jucați împreună meciuri online.",
    openButton: "Deschide Wordami",
    playButton: "Descarcă din Google Play",
    afterInstall: "După instalare, deschide jocul – prietenul tău va fi adăugat automat.",
    androidOnly: "Momentan Wordami este disponibil doar pentru Android.",
    inAppBrowser: "Nu se întâmplă nimic? Deschide linkul în browser (meniul ⋮ → Deschide în browser).",
    codeLabel: "Cod de prieten",
    codeHint: "Dacă prietenul nu este adăugat automat, introdu acest cod în joc: Prieteni → Invită un prieten.",
    invalidCode: "Acest link este incomplet – codul de invitație nu este valid. Poți descărca jocul oricum.",
    privacyLink: "Politica de confidențialitate"
  }
};

function readCode() {
  // Od 2026-12-21: krótki adres /invite/KOD (Cloudflare Pages: _redirects podaje tę stronę pod tym adresem); dawniej /i/?c=KOD.
  const pathMatch = /^\/invite\/([^/]+)\/?$/.exec(location.pathname);
  let raw = new URLSearchParams(location.search).get("c");
  if (pathMatch) {
    try { raw = decodeURIComponent(pathMatch[1]); } catch (e) { raw = ""; }
  }
  if (raw === null) return { present: false, code: null };
  const code = raw.trim().toUpperCase();
  return { present: true, code: CODE_PATTERN.test(code) ? code : null };
}

function playUrl(code) {
  if (!code) return PLAY_URL + "&referrer=" + encodeURIComponent("utm_source=friend_invite&utm_medium=link");
  // Play Install Referrer: gra po instalacji odczyta parametr fi (FRIEND_INVITE_LINKS.md §4.1 pkt 3).
  return PLAY_URL + "&referrer=" + encodeURIComponent("utm_source=friend_invite&utm_medium=link&fi=" + code);
}

function intentUrl(code) {
  // Gra zainstalowana → otwiera ją schemat wordami://invite?c=KOD; brak gry → Chrome przechodzi do Google Play.
  return "intent://invite?c=" + code +
    "#Intent;scheme=wordami;package=" + PACKAGE_NAME +
    ";S.browser_fallback_url=" + encodeURIComponent(playUrl(code)) + ";end";
}

function isAndroid() { return /Android/i.test(navigator.userAgent || ""); }

// Przybliżenie: przeglądarki wbudowane w komunikatory często blokują intent:// (FRIEND_INVITE_LINKS.md §9).
// Android: od razu próba otwarcia gry (intent://). Gra zainstalowana → otwiera się z danymi z linku; brak gry → przeglądarka
// sama przechodzi do Google Play (S.browser_fallback_url, z referrerem). Raz na wejście (sessionStorage) – „wstecz” nie zapętla.
// Przeglądarki w komunikatorach mogą zablokować przejście bez kliknięcia – wtedy zostają przyciski (decyzja właściciela 2026-12-21).
function autoOpen(url) {
  const key = "wordami.autoOpen:" + location.pathname + location.search;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch (e) { /* bez sessionStorage – próbujemy raz */ }
  setTimeout(() => { location.href = url; }, 250);
}

function isInAppBrowser() { return /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|; wv\)/i.test(navigator.userAgent || ""); }

document.addEventListener("DOMContentLoaded", () => {
  WordamiI18n.init(INVITE_TEXT);

  const { present, code } = readCode();
  const android = isAndroid();
  const usableCode = APP_SUPPORTS_INVITES ? code : null;

  document.getElementById("btn-play").href = playUrl(usableCode);
  document.getElementById("not-android").hidden = android;
  document.getElementById("invalid-code").hidden = !(APP_SUPPORTS_INVITES && present && !code);

  if (usableCode) {
    document.getElementById("friend-code").textContent = usableCode;
    document.getElementById("code-card").hidden = false;
    if (android) {
      const open = document.getElementById("btn-open");
      open.href = intentUrl(usableCode);
      open.hidden = false;
      document.getElementById("btn-play").classList.add("secondary"); // główny przycisk = „Otwórz Wordami”
      document.getElementById("after-install").hidden = false;
      document.getElementById("in-app-browser").hidden = !isInAppBrowser();
      autoOpen(intentUrl(usableCode));
    }
  }
});
