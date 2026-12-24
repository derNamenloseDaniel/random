// Argentina: does every town lie in the area of its phone code? No browser needed. node codes_check.js
// argentina-towns.json: [code, x, y, name], towns that at least two independent listings of area codes agree on (made by hand from the comparison in
// December 2026, map units as in learn/data). Hamlets with a namesake somewhere else are not in it.
const fs = require("fs"), path = require("path"), at = f => path.join(__dirname, "..", "geoguessr", "learn", f);
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const window = {}; new Function("window", fs.readFileSync(at("data/argentina-phone.js"), "utf8"))(window); const D = window.LEARN_DATA, {codes, towns} = JSON.parse(fs.readFileSync(path.join(__dirname, "argentina-towns.json"), "utf8"));
const rings = d => d.split("M").filter(Boolean).map(r => r.match(/[\d.-]+,[\d.-]+/g).map(q => q.split(",").map(Number)));
const inside = (rs, x, y) => rs.reduce((n, v) => n + v.reduce((m, a, i) => { const b = v[(i + 1) % v.length]; return m + (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]); }, 0), 0) % 2 === 1;
const off = (rs, x, y) => inside(rs, x, y) ? 0 : Math.min(...rs.flatMap(v => v.map((a, i) => { const b = v[(i + 1) % v.length], X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + t * X - x, a[1] + t * Y - y); })));
const area = {}; for (const k in D.r3) { if (D.r4[k]) for (const [c, d] of D.r4[k]) area[c] = rings(d); else for (const c of codes) if (c.startsWith(k)) area[c] = rings(D.r3[k].d); }
const lost = codes.filter(c => !area[c]), extra = Object.keys(area).filter(c => !codes.includes(c)); ok(codes.length === 300 && !lost.length && !extra.length, `all ${codes.length} official area codes have an area, and no others ${lost} ${extra}`);
const wrong = towns.filter(([c, x, y]) => !area[c] || off(area[c], x, y) > .55).map(([c, , , n]) => `${n} (${c})`); ok(towns.length > 700 && !wrong.length, `${towns.length} towns lie in the area of their code (3 km tolerance) ${wrong.join(", ")}`);
const heads = Object.entries(D.towns).filter(([c, [, x, y]]) => !area[c] || off(area[c], x, y) > .6).map(([c, [n]]) => `${n} (${c})`); ok(!heads.length, `the main town of every code too ${heads.join(", ")}`);
const bare = Object.entries(D.r3).flatMap(([k, r]) => rings(r.d).map(v => [k, v, r.l])).filter(([k, v, l]) => Object.entries(D.towns).some(([c, t]) => c.startsWith(k) && inside([v], t[1], t[2])) && !l.some(q => inside([v], q[0], q[1]))).map(q => q[0]); ok(!bare.length, `every part with a main town has a number ${bare}`);
const out = Object.entries(D.r3).flatMap(([k, r]) => r.l.filter(q => !inside(rings(r.d), q[0], q[1])).map(() => k)); ok(!out.length, `every number stands in its own area ${out}`);
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
