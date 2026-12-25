// Nothing moves during a round: a whole round with hints and wrong answers on every map, on computers and phones.
// Checked: the place of the buttons, of the sections in the side panel and of the map. DETAILS=1 also prints the longest texts.
const fs = require("fs"), path = require("path"), pp = require(process.argv[2]), b = process.argv[3], only = process.argv[5];
const every = fs.readdirSync(path.join(__dirname, "..", "geoguessr")).filter(f => /^learnable-(?!overview)/.test(f)).map(f => f.slice(10, -5)), [nr, of] = /^\d+\/\d+$/.test(only) ? only.split("/").map(Number) : []; // only: names, or a part such as 2/4
const pages = of ? every.filter((_, i) => i % of === nr - 1) : only ? only.split(",") : every;
(async () => {
  const br = await pp.launch(require("./browser.js")), jobs = pages.flatMap(g => [[1440, 900], [1024, 700], [390, 844], [360, 740]].map(s => [g, ...s])); let next = 0, fails = 0; const res = [];
  await Promise.all([...Array(4)].map(async () => { while (next < jobs.length) {
    const [g, w, h] = jobs[next++], c = await br.createBrowserContext(), p = await c.newPage(); p.on("pageerror", e => { fails++; console.log("FAIL", g, e.message); }); await p.setViewport({width:w, height:h}); await p.goto(b + `learnable-${g}.html`);
    const r = await p.evaluate(async () => {
      const $ = s => document.querySelector(s), size = k => typeof I !== "undefined" ? I[k].n.length : 0, out = [], // the longest wrong name = the longest text
        layers = typeof L !== "undefined" ? C.layers.map(l => l.id) : [2, 3];
      for (const m of layers) { if (typeof L !== "undefined") { setLayer(m); } else setMode(m);
        for (const t of typeof typesOf === "function" ? typesOf(L) : [""]) { if (t && t !== type) setType(t); begin();
          const o = {}, cut = new Set(), max = {msg:[0, ""], num:[0, ""], picks:[0, ""]}, look = what => { if (!live()) return; const top = s => Math.round($(s).getBoundingClientRect().top + scrollY), v = {...$("#hint").offsetHeight ? {hint:top("#hint")} : {}, more:innerWidth > 820 ? top("#more") : 0, map:top("#map"), num:Math.round($("#num").offsetHeight), msgH:Math.round($("#msg").scrollHeight), picks:$("#picks") ? $("#picks").offsetHeight : 0};
            for (const k in v) (o[k] ||= new Set()).add(v[k]); if ($("#msg").scrollHeight > $("#msg").clientHeight + 1) cut.add($("#msg").innerText.replace(/\s+/g, " ")); if (v.msgH > max.msg[0]) max.msg = [v.msgH, what + ": " + $("#msg").innerText]; if (v.num > max.num[0]) max.num = [v.num, $("#num").innerText]; if (v.picks > max.picks[0]) max.picks = [v.picks, $("#picks").innerText.replace(/\n/g, " | ")]; };
          for (let i = 0; i < 45 && live(); i++) { look("ask"); for (let n = 0; n < 3 && !$("#hint").disabled; n++) { hint(); look("hint"); } const keys = typeof KS !== "undefined" ? KS : Object.keys(REG[mode]), long = keys.filter(k => !Q.right?.includes?.(k) && k !== Q.key).sort((a, b) => size(b) - size(a))[0]; answer(long); look("wrong"); if (!live()) break; const k = typeof L !== "undefined" && L?.clues ? Q.right[0] : Q.key; answer(k); if (live() && Q.ok) { clearTimeout(wait); ask(); } look("right"); }
          const s = k => [...o[k]].sort((a, b) => a - b), span = k => { const v = s(k); return v.at(-1) - v[0] > 1 ? `${k} ${v[0]}-${v.at(-1)}` : ""; }; out.push([m + (t && "/" + t), ["hint", "more", "map"].map(span).concat(cut.size ? `${cut.size} texts too long: ${[...cut][0]}` : "").filter(Boolean).join(", "), max.msg.join(" "), s("num").length > 1 ? max.num.join(" ") : "", s("picks").length > 1 ? max.picks.join(" ") : ""]); if (Q) stop(); } }
      return out; });
    for (const x of r) { if (x[1]) fails++; res.push(`${x[1] ? "FAIL" : "ok  "} ${g} ${w}x${h} ${x[0]}: ${x[1] ? x[1] : "nothing moves"}${x[1] || process.env.DETAILS ? "\n       " + x.slice(2).filter(Boolean).map(t => t.replace(/\s+/g, " ").slice(0, 190)).join("\n       ") : ""}`); } await c.close(); } }));
  console.log(res.sort().join("\n")); await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
