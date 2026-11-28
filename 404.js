// Wordami – strona 404: tłumaczenia.
"use strict";

const NOT_FOUND_TEXT = {
  pl: { pageTitle: "Wordami – nie znaleziono strony", headline: "Nie znaleziono strony", lead: "Ten adres nie istnieje na wordami.app.", homeButton: "Przejdź na stronę główną" },
  en: { pageTitle: "Wordami – page not found", headline: "Page not found", lead: "This address does not exist on wordami.app.", homeButton: "Go to the home page" },
  uk: { pageTitle: "Wordami – сторінку не знайдено", headline: "Сторінку не знайдено", lead: "Такої адреси на wordami.app не існує.", homeButton: "Перейти на головну сторінку" },
  ro: { pageTitle: "Wordami – pagina nu a fost găsită", headline: "Pagina nu a fost găsită", lead: "Această adresă nu există pe wordami.app.", homeButton: "Mergi la pagina principală" }
};

document.addEventListener("DOMContentLoaded", () => WordamiI18n.init(NOT_FOUND_TEXT));
