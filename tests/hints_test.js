// A hint never holds the answer: every hint of every question of every quiz, in both languages. node hints_test.js <puppeteer> <base url> <outdir> [names of pages, or a part such as 1/3]
const fs = require("fs"), path = require("path"), pp = require(process.argv[2]), base = process.argv[3], only = process.argv[5] || "";
const every = fs.readdirSync(path.join(__dirname, "..", "geoguessr")).filter(f => /^learnable-(?!daily)/.test(f) && fs.readFileSync(path.join(__dirname, "..", "geoguessr", f), "utf8").includes("learn/quiz.js")).map(f => f.slice(10, -5)), [nr, of] = /^\d+\/\d+$/.test(only) ? only.split("/").map(Number) : [];
const jobs = (of ? every.filter((_, i) => i % of === nr - 1) : only ? only.split(",") : every).flatMap(p => [[p, ""], [p, "de/"]]); let next = 0, fails = 0, all = 0;
(async () => {
  const br = await pp.launch(require("./browser.js"));
  await Promise.all([...Array(4)].map(async () => { while (next < jobs.length) {
    const [name, de] = jobs[next++], c = await br.createBrowserContext(), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.evaluateOnNewDocument(l => localStorage.setItem("learn.lang", l), de ? "de" : "en"); await p.goto(`${base}${de}learnable-${name}.html`);
    const r = await p.evaluate(() => {
      const bad = [], norm = s => ` ${String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/<[^>]*>/g, "").replace(/[^\p{L}\d]+/gu, " ").trim()} `; let n = 0, none = 0;
      for (const l of C.layers) { if (setLayer(l.id) === false) continue; for (const t of typesOf(L)) { setType(t); fillSets("all"); try { begin(); } catch (e) { bad.push(`${l.id} ${t}: ${e.message}`); continue; } if (!live()) continue;
        for (const f of Q.keys) { const k = keyOf(f), names = (I[k].on || [k]).map(q => I[q]?.n).filter(Boolean), hs = hintsFor(k); if (hs[0]?.g && KS.filter(q => I[q].g === hs[0].g).length < 2) bad.push(`${l.id} ${t} ${k}: only one place is left`); if (!hs.length) none++; for (const h of hs) { n++; const said = norm(h.t), code = String(codeOf(k)); if (t === "high" && /\d/.test(code)) { const all = code.split("/").flatMap(c => { const [x, y] = c.split("–"); return y ? Array.from({length:y - x + 1}, (_, i) => String(+x + i).padStart(x.length, "0")) : [c]; }); for (const w of said.split(/[^\d]+/)) if (w && all.some(c => w.startsWith(c) || w.length > 1 && c.startsWith(w))) bad.push(`${l.id} high ${k}: the number ${code} in "${h.t.replace(/<[^>]*>/g, "")}"`); } for (const a of names) if (t !== "high" && norm(a).trim().length > 1 && said.includes(norm(a))) bad.push(`${l.id} ${t} ${k}: ${a} in "${h.t.replace(/<[^>]*>/g, "")}"`); } }
      } } return {bad:[...new Set(bad)], n, none};
    }).catch(e => ({bad:[e.message.split("\n")[0]], n:0})); await c.close(); all += r.n;
    const ok = !r.bad.length && !errs.length; if (!ok) fails++; console.log(`${ok ? "ok   " : "FAIL "}${de}${name}: ${r.n} hints, ${r.none} questions without. ${r.bad.length} give the answer: ${r.bad.slice(0, 6).join(" | ")} ${errs.slice(0, 2)}`);
  } })); await br.close(); console.log(all, "hints"); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
