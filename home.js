// Wordami – strona główna: tłumaczenia (PL / EN / UK / RO). Teksty UK i RO wymagają przeglądu przez native speakera.
"use strict";

const HOME_TEXT = {
  pl: {
    pageTitle: "Wordami – gra słowna",
    headline: "Gra słowna dla Ciebie i Twoich znajomych",
    lead: "Szukaj słów na planszy z literami, zdobywaj kolejne poziomy i graj mecze online ze znajomymi.",
    playButton: "Pobierz z Google Play",
    androidOnly: "Dostępne na Androida.",
    privacyLink: "Polityka prywatności",
    deleteLink: "Usuwanie konta",
    contactLink: "Kontakt"
  },
  en: {
    pageTitle: "Wordami – word game",
    headline: "A word game for you and your friends",
    lead: "Find words on a board of letters, level up and play online matches with friends.",
    playButton: "Get it on Google Play",
    androidOnly: "Available for Android.",
    privacyLink: "Privacy Policy",
    deleteLink: "Account deletion",
    contactLink: "Contact"
  },
  uk: {
    pageTitle: "Wordami – гра в слова",
    headline: "Гра в слова для тебе та твоїх друзів",
    lead: "Шукай слова на полі з літерами, підвищуй рівень і грай онлайн-матчі з друзями.",
    playButton: "Завантажити з Google Play",
    androidOnly: "Доступно для Android.",
    privacyLink: "Політика конфіденційності (PL / EN)",
    deleteLink: "Видалення акаунта (PL / EN)",
    contactLink: "Контакт"
  },
  ro: {
    pageTitle: "Wordami – joc de cuvinte",
    headline: "Un joc de cuvinte pentru tine și prietenii tăi",
    lead: "Găsește cuvinte pe o tablă cu litere, crește în nivel și joacă meciuri online cu prietenii.",
    playButton: "Descarcă din Google Play",
    androidOnly: "Disponibil pentru Android.",
    privacyLink: "Politica de confidențialitate (PL / EN)",
    deleteLink: "Ștergerea contului (PL / EN)",
    contactLink: "Contact"
  }
};

document.addEventListener("DOMContentLoaded", () => WordamiI18n.init(HOME_TEXT));
