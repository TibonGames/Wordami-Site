// Wordami – wspólny mini-system tłumaczeń stron wordami.app (strona główna, /i/, 404).
// Strona w HTML ma treść angielską (dla wyszukiwarek, podglądu linków i bez JavaScriptu);
// ten skrypt podmienia teksty elementów z atrybutem data-i18n na język: wybrany przyciskiem (zapamiętany w localStorage)
// → język przeglądarki (pl/en/uk/ro) → angielski.
// Użycie: WordamiI18n.init(TEXT, onChange) – TEXT = { pl: {...}, en: {...}, uk: {...}, ro: {...} }.
"use strict";

window.WordamiI18n = (function () {
  const SUPPORTED = ["pl", "en", "uk", "ro"];
  const STORAGE_KEY = "wordami.lang";
  let text = {};
  let lang = "en";
  let onChange = null;

  function detect() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (SUPPORTED.includes(saved)) return saved;
    } catch (e) { /* prywatne okno / zablokowane dane strony */ }
    // Język przeglądarki, jeśli obsługiwany; nieobsługiwany lub nieznany → angielski (decyzja właściciela 2026-11-28).
    const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (const p of prefs) {
      const base = String(p).toLowerCase().split("-")[0];
      if (SUPPORTED.includes(base)) return base;
    }
    return "en";
  }

  function t(key, vars) {
    let s = (text[lang] && text[lang][key]) || (text.en && text.en[key]) || key;
    if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }

  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-set-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === lang)));
    if (text[lang] && text[lang].pageTitle) document.title = text[lang].pageTitle;
    if (onChange) onChange(lang);
  }

  function set(newLang) {
    if (!SUPPORTED.includes(newLang)) return;
    lang = newLang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* bez znaczenia */ }
    apply();
  }

  function init(table, changeCallback) {
    text = table;
    onChange = changeCallback || null;
    lang = detect();
    document.querySelectorAll("[data-set-lang]").forEach(b => b.addEventListener("click", () => set(b.getAttribute("data-set-lang"))));
    apply();
  }

  return { init, t, get lang() { return lang; } };
})();
