/* Tells whether a text on a page in another language is still English. Used by translate.js for the names and clues in learn/data/, and by the tests for all that shows up in the browser (tests/language.js).
     const judge = require("./english.js")("de"); judge("user#5 has been asked.") -> why it is English, or ""
   It knows English from the texts in tools/<lang>/: every English text whose translation is another one, with any code for {0}, and every small word that stands in the English texts but in no translation.
   So it learns with every new text, there is no list of words to keep up. SURE = words that are English even where a translation quotes them. */
const fs = require("fs"), path = require("path");
const SURE = "the of and with this that these those which from your you are is has have had been was were will would should can could not than its their there here when where who what how why every each both only other another one ones all any some more most less please click show hide open close play again right wrong next back back to left up down for by at on off or if yes no do does done get got".split(" ");
const LOWER = /^\p{Ll}[\p{Ll}'’]*$/u, wordsOf = s => s.replace(/<[^>]*>|&\w+;|\{=[^{}]*(\{[^{}]*\}[^{}]*)*\}|\{[\w:]*\}/g, " ").replace(/(^|[^\p{L}\d])(\.[a-z]{2,3})+(?![\p{L}\d])|\bdo (?=\p{Lu})|\p{Lu}\p{L}*(-[\p{L}'’]+)+/gu, "$1 ") /* .at and .com, Rio Grande do Sul, Stoke-on-Trent */.match(/\p{L}[\p{L}\p{M}'’]*/gu) || [];
const SEARCH = /^(?=(\S+ ){5})[\p{Ll}\p{Nd}ß .-]+$|^\p{Emoji_Presentation}|^\p{Emoji}\uFE0F|_/u; // what the search and the list of emojis find something by is in both languages

module.exports = (lang, dir = path.join(__dirname, lang)) => {
  const en = new Map(), same = new Set(), other = new Set(), used = new Map(), many = new Map(), seen = new Set(), shapes = [], count = (m, w) => m.set(w, (m.get(w) || 0) + 1);
  for (const f of fs.readdirSync(dir).filter(f => /^(ui|pages|data|world_cities|russia_cities)\.txt$/.test(f))) {
    const L = fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/);
    for (let i = 0; i < L.length; i++) { if (!L[i].trim() || /^##? /.test(L[i])) continue; const k = L[i].replace(/\\n/g, "\n"), v = L[++i].slice(2) || k; if (v === k) same.add(k); else { en.set(k, v); other.add(v); } }
  }
  for (const v of [...other, ...same]) if (!SEARCH.test(v)) for (const w of wordsOf(v)) count(used, w.toLowerCase());
  for (const k of en.keys()) if (!SEARCH.test(k)) for (const w of wordsOf(k)) if (LOWER.test(w) && w.length > 1) count(many, w);
  for (const [w, n] of many) if ((used.get(w) || 0) * 12 < n) seen.add(w); // now and then a translation quotes a word
  const sure = new Set(SURE.filter(w => !GERMAN[lang]?.has(w))), english = w => sure.has(w) || seen.has(w) && !GERMAN[lang]?.has(w), flat = s => s.replace(/\s+/g, " ").trim();
  /* "{0} days" filled in: the fixed parts one after the other, the first at the start and the last at the end if no code stands there, always whole words */
  const shape = s => s.split(/\{=[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\{[\w:]*\}/).map(p => flat(p.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&"))), letter = c => c !== undefined && /[\p{L}\p{N}]/u.test(c);
  const fits = (parts, t) => { let at = 0; for (const [n, p] of parts.entries()) { if (!p) continue; let i = n ? t.indexOf(p, at) : t.startsWith(p) ? 0 : -1; if (n === parts.length - 1) i = t.endsWith(p) && t.length - p.length >= at ? t.length - p.length : -1; while (i >= 0 && (letter(p[0]) && letter(t[i - 1]) || letter(p.at(-1)) && letter(t[i + p.length]))) i = n && n < parts.length - 1 ? t.indexOf(p, i + 1) : -1; if (i < 0) return false; at = i + p.length; } return true; };
  for (const [k, v] of en) if (/\{\d/.test(k) && wordsOf(k).some(w => english(w.toLowerCase()))) shapes.push([shape(k), k, v]); // "{0} days", filled in

  const words = t => { const l = wordsOf(t), hits = l.filter((w, i) => LOWER.test(w) ? english(w) : (w !== w.toUpperCase() || w.length === 1) && (l.length === 1 || i === 0 && LOWER.test(l[1] || "")) && english(w.toLowerCase())); return hits.length ? `English: ${[...new Set(hits)].slice(0, 5).join(", ")}` : ""; };
  const plain = s => s.normalize("NFD").replace(/[\p{M}\p{Lm}'’`.-]/gu, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase(), spelled = (k, v) => plain(v) === plain(k) || ` ${plain(v)} `.includes(` ${plain(k)} `); // Kyoto and Kyōto, Pachuca and Pachuca de Soto: no English
  const known = new Map(), ask = text => {
    const t = flat(text.replace(/https?:\/\/\S+/g, " ")); if (!/\p{L}{2}/u.test(t) || other.has(t) || same.has(t)) return "";
    if (en.has(t) && !GERMAN[lang]?.has(t.toLowerCase()) && !spelled(t, en.get(t))) return `is "${en.get(t).slice(0, 80)}"`;
    const w = words(t); if (w) return w; const bare = flat(t.replace(/(^|[^\p{L}\d])(\.[a-z]{2,3})+(?![\p{L}\d])/gu, "$1")); // .is is the ending of an address
    const s = shapes.find(([p]) => fits(p, bare)); return s ? `is "${s[2].slice(0, 80)}"` : "";
  };
  return Object.assign(text => { if (!known.has(text)) known.set(text, ask(text)); return known.get(text); }, {words /* only the words */});
};
const GERMAN = { de: new Set("was will an in so am hat die war all wo man di still an".split(" ")) }; // English words that are German words too
