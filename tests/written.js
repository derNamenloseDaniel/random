// The third part of a lesson, "Write it": types every answer with real keys until the exercise is over. Returns how many. Used by score, dots and mix
module.exports = async p => {
  let n = 0; for (; n < 130; n++) {
    const t = await p.evaluate(() => { const t = lesson.test; if (!t?.write) return null; const n = t.part?.n; if (n) return /^R?\d/.test(n) ? n.match(/\d[\dx]*/)[0].replace(/x/g, "") : n.replace(/\s*\(.*\)/, ""); const k = (t.right || [t.key])[0]; return typeof L === "undefined" ? k : L.ask === "number" || isShield() ? String(codeOf(k)).replace(/[/–].*/, "") : I[k].n; }); if (t === null) return n;
    await p.keyboard.type(t); await p.keyboard.press("Enter"); await new Promise(r => setTimeout(r, 30));
  } return n;
};
