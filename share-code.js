// Wordami – dekoder kompaktowego kodu wyzwania z linku https://wordami.app/share/KOD (2026-12-21).
// Format i alfabety: Assets/Scripts/ScoreShare/ScoreChallengeCode.cs (gra) – MUSZĄ być identyczne. Kopia w
// functions/share/[[path]].js (podgląd linku); zgodność całej trójki sprawdza PlayFabBackend/Tests/share-code.test.js.
"use strict";

(function (root) {
  const MODES = ["classic", "blitz", "mega"];
  const SIZES = [16, 9, 25];
  const LANGS = ["pl", "en", "uk", "ro"];
  const ALPHABETS = [
    Array.from("AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ"),
    Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ"),
    Array.from("АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ"),
    Array.from("AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ")
  ];
  const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

  function fromBase64Url(text) {
    if (typeof text !== "string" || text.length < 4 || text.length > 200 || !/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) return null;
    let b64 = text.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function reader(bytes) {
    let pos = 0;
    return {
      read(bits) {
        let v = 0;
        for (let i = 0; i < bits; i++) {
          const b = pos >> 3;
          if (b >= bytes.length) throw new Error("short");
          v = (v << 1) | ((bytes[b] >> (7 - (pos & 7))) & 1);
          pos++;
        }
        return v;
      },
      get bytesConsumed() { return (pos + 7) >> 3; }
    };
  }

  function sanitizeNick(nick) {
    // Jak ScoreChallenge.SanitizeNick: bez znaków sterujących (char.IsControl) i < > { }, trim, max 32 jednostki UTF-16.
    return nick.replace(/[\u0000-\u001f\u007f-\u009f<>{}]/g, "").trim().slice(0, 32);
  }

  // Zwraca { mode, lang, letters, score, words, longest, nick, friendCode } albo null – te same reguły co gra.
  function decode(code) {
    const data = fromBase64Url(code);
    if (!data) return null;
    try {
      const r = reader(data);
      if (r.read(3) !== 1) return null;
      const mode = r.read(2), lang = r.read(2), hasCode = r.read(1) === 1;
      if (mode >= MODES.length) return null;
      const alphabet = ALPHABETS[lang];
      const bits = alphabet.length > 32 ? 6 : 5;
      let letters = "";
      for (let i = 0; i < SIZES[mode]; i++) {
        const index = r.read(bits);
        if (index >= alphabet.length) return null;
        letters += alphabet[index];
      }
      const score = r.read(17), words = r.read(12), longest = r.read(5);
      let friendCode = "";
      if (hasCode) {
        for (let i = 0; i < 6; i++) {
          const index = r.read(5);
          if (index >= CODE_ALPHABET.length) return null;
          friendCode += CODE_ALPHABET[index];
        }
      }
      const nick = sanitizeNick(new TextDecoder("utf-8", { fatal: true }).decode(data.slice(r.bytesConsumed)));
      if (nick === "" || score > 100000 || longest > 25) return null;
      return { mode: MODES[mode], lang: LANGS[lang], letters, score, words, longest, nick, friendCode };
    } catch (e) {
      return null; // za krótki kod albo zły UTF-8
    }
  }

  const api = { decode, SIZES, MODES };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WordamiShareCode = api;
})(typeof window !== "undefined" ? window : globalThis);
