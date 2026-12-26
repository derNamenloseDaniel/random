// All towns the maps can name and all capitals they know, for city_facts.py. node town_names.js <puppeteer> <base url> > towns.json      a third argument limits it to pages with these words, separated by commas
const pp = require(process.argv[2]), base = process.argv[3], path = require("path"), fs = require("fs"), G = path.join(__dirname, "../..");
(async () => {
  const b = await pp.launch(require(path.join(G, "../tests/browser.js"))), out = {}, jobs = fs.readdirSync(G).filter(f => /^learnable-.*html$/.test(f) && !/overview/.test(f) && (!process.argv[4] || process.argv[4].split(",").some(w => f.includes(w)))).flatMap(f => [[f, "en"], [f, "de"]]);
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; j = jobs.shift();) {
    const [f, l] = j, p = await b.newPage(); await p.evaluateOnNewDocument(l => Object.defineProperty(navigator, "languages", {get:() => [l]}), l); await p.goto(base + (l === "de" ? "de/" : "") + f); await new Promise(r => setTimeout(r, 400));
    (out[f.slice(10, -5)] ||= {})[l] = await p.evaluate(() => {
      const g = n => { try { return (0, eval)(n); } catch { return undefined; } }, o = new Map(), add = (n, x, y, w) => { if (typeof n !== "string" || typeof x !== "number") return; const k = n + "|" + x.toFixed(1) + "|" + y.toFixed(1), q = o.get(k); if (!q || !q[3] && w > 0) o.set(k, [n, x, y, w > 0 ? w : 0]); };
      const G = g("GEO") || {}, C = g("C"), D = g("D"), caps = []; for (const s of [G, G.base || {}]) for (const l of ["cities", "towns"]) if (Array.isArray(s[l])) for (const q of s[l]) add(...q.slice(0, 4));
      if (D.towns && !Array.isArray(D.towns)) for (const c in D.towns) add(D.towns[c][4] || D.towns[c][0], D.towns[c][1], D.towns[c][2], 0);
      for (const l of C.layers || []) for (const [k, v] of Object.entries(D.layers[l.id].items)) if (v.city) { add(...v.city.slice(0, 3), 0); if (l.ask !== "number" && l.id !== "kanji" && (!l.cityLabel || /capital|seat|hauptstadt|sitz/i.test(l.cityLabel))) caps.push([l.id + "/" + k, ...v.city.slice(0, 3), v.n, v.of || "", v.role || ""]); }
      document.querySelectorAll('[data-ref^="c|"]').forEach(e => { const [, x, y, n] = e.dataset.ref.split("|"); add(n, +x, +y, 0); }); const P = window.LEARN_PLACES; for (const m of P ? [P.all, ...Object.values(P.at || {})] : []) for (const n in m) if (Array.isArray(m[n]) && m[n].length === 2) add(n, ...m[n], 0);
      const code = D.r3 ? {r3:Object.fromEntries(Object.entries(D.r3).map(([k, v]) => [k, v.d])), r2:Object.fromEntries(Object.entries(D.r2).map(([k, v]) => [k, v.d])), r4:D.r4 && Object.fromEntries(Object.values(D.r4).flat().map(r => [r[0], r[1]])), own:Object.entries(D.towns).map(([c, t]) => [c, t[4] || t[0], t[1], t[2]])} : (C.layers || []).filter(l => l.ask === "number" && !l.shield && Object.values(D.layers[l.id].items)[0].d).map(l => [l.id, Object.fromEntries(Object.entries(D.layers[l.id].items).map(([k, v]) => [v.num || v.code || k, v.d]))]);
      return {country:C.country, labels:(C.layers || []).map(l => [l.id, l.label, l.ask, l.cityLabel || ""]), towns:[...o.values()], caps, code:document.documentElement.lang === "en" && /phone-codes/.test(location.pathname) && (D.r3 || code.length) ? code : null};
    }).catch(e => ({err:e.message})); await p.close(); } }));
  await b.close(); process.stdout.write(JSON.stringify(out));
})();
