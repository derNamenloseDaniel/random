// What the 4th digit tells (C.fourth of the Argentina page), against the towns of the map: every code once, north is north, and a town stands in its own line. node fourth_check.js, no browser
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../geoguessr"), read = f => fs.readFileSync(path.join(dir, f), "utf8"), w = {}; let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
new Function("window", read("learn/data/argentina-phone.js"))(w); const page = read("learnable-phone-codes-argentina.html"), at = page.indexOf("window.LEARN ="), end = page.indexOf("</script>", at); new Function("window", "LEARN_DATA", page.slice(at, end))(w, w.LEARN_DATA); const D = w.LEARN_DATA, C = w.LEARN, T = D.towns;
const mean = (cs, i) => cs.reduce((s, c) => s + T[c][i], 0) / cs.length; let lines = 0;
for (const [k, rows] of Object.entries(C.fourth)) {
  const all = Object.keys(T).filter(c => c.startsWith(k)), sets = rows.map(([d]) => d ? d.split(" ").map(x => k + x) : [k]), flat = sets.flat(), bad = []; lines += rows.length;
  if ([...flat].sort().join() !== [...all].sort().join()) bad.push(`codes ${flat} instead of ${all}`);
  rows.forEach(([d, t], n) => {
    const cs = sets[n].filter(c => T[c]), rest = all.filter(c => !cs.includes(c)); if (!cs.length || !rest.length) return;
    const dx = mean(cs, 1) - mean(rest, 1), dy = mean(cs, 2) - mean(rest, 2), head = t.split(":")[0].replace(/(next to|near|around|south of|beside) .*$/i, "");
    if (/\bnorth/i.test(head) && dy >= 0 || /\bsouth/i.test(head) && dy <= 0 || /\b(north-|south-)?west/i.test(head) && dx >= 0 || /\b(north-|south-)?east/i.test(head) && dx <= 0) bad.push(`"${t}" lies ${dx.toFixed()},${dy.toFixed()} from the others`);
    const own = t.replace(/\[.*?\]/g, "").replace(/(next to|near|around|South of|beside|with) [^:,]*/gi, ""), other = rest.filter(c => own.includes(T[c][0]) && !cs.some(q => T[q][0].includes(T[c][0]) && own.includes(T[q][0]))); if (other.length) bad.push(`"${t}" names ${other.map(c => c + " " + T[c][0])}`);
    if (/[A-ZÁÉ]\w+/.test(own.split(":")[1] || "") && !cs.some(c => own.includes(T[c][0]))) bad.push(`"${t}" names no town of ${cs}`);
    if (t.length > 80) bad.push(`"${t}" is long`);
  });
  ok(!bad.length, `${k}: ${rows.length} lines ${bad.join("; ")}`);
}
ok(C.apart.every(k => C.fourth[k]), "every code that lies far apart has its lines"); ok(Object.keys(C.weight).every(c => T[c]), "the preferred towns exist"); console.log(lines + " lines"); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
