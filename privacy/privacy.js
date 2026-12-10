// Wordami – polityka prywatności: pokazuje tylko sekcję w języku użytkownika.
// Kolejność: #język w adresie (np. /privacy/#uk – linki ze strony usuwania konta) → wybór zapamiętany na wordami.app
// (localStorage "wordami.lang", ten sam klucz co i18n.js i /delete-account/) → język przeglądarki (pl/en/uk/ro) → EN.
// Bez JavaScriptu strona pokazuje wszystkie sekcje po kolei (treść jest w całości w HTML).
"use strict";

(function () {
  const SUPPORTED = ["en", "pl", "uk", "ro"];
  const STORAGE_KEY = "wordami.lang";
  const BACK = { en: "← Back", pl: "← Wróć", uk: "← Назад", ro: "← Înapoi" };
  const TITLE = {
    en: "Wordami – Privacy Policy",
    pl: "Wordami – Polityka prywatności",
    uk: "Wordami – Політика конфіденційності",
    ro: "Wordami – Politica de confidențialitate"
  };

  function fromHash() {
    const h = (location.hash || "").replace("#", "").toLowerCase();
    return SUPPORTED.includes(h) ? h : null;
  }

  function detect() {
    const hash = fromHash();
    if (hash) return hash;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (SUPPORTED.includes(saved)) return saved;
    } catch (e) { /* prywatne okno / zablokowane dane strony */ }
    const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (const p of prefs) {
      const base = String(p).toLowerCase().split("-")[0];
      if (SUPPORTED.includes(base)) return base;
    }
    return "en";
  }

  function apply(lang) {
    document.documentElement.lang = lang;
    document.title = TITLE[lang];
    document.querySelectorAll("section[lang]").forEach(s => s.classList.toggle("active-lang", s.id === lang));
    document.querySelectorAll('nav a[href^="#"]').forEach(a => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + lang)));
    const back = document.getElementById("back-link");
    if (back) back.textContent = BACK[lang];
  }

  function set(lang, remember) {
    if (!SUPPORTED.includes(lang)) return;
    if (remember) { try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* bez znaczenia */ } }
    if (history.replaceState) history.replaceState(null, "", "#" + lang);
    apply(lang);
    window.scrollTo(0, 0);
  }

  document.body.classList.add("js");
  apply(detect());

  document.querySelectorAll('nav a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    set(a.getAttribute("href").slice(1), true);
  }));
  // Link z #językiem otwarty na już załadowanej stronie (np. ręczna zmiana adresu).
  window.addEventListener("hashchange", () => { const h = fromHash(); if (h) apply(h); });
})();
