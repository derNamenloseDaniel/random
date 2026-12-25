// Runs in the page: is the open label joined to its section by a line that covers no other label? Returns "" or what is wrong. Used by zone_test and area_test
module.exports = (row, sec) => {
  const r = document.querySelector(row), bs = [...r.querySelectorAll("button")], me = r.querySelector("[aria-pressed=true]"), z = document.querySelector(sec).getBoundingClientRect(), l = r.querySelector(".tie path"), box = e => e.getBoundingClientRect(), o = box(r), m = box(me), bad = []; if (!l) return "no line";
  const n = l.getTotalLength(), P = [...Array(161)].map((_, i) => l.getPointAtLength(n * i / 160)).map(q => [q.x + o.left, q.y + o.top]), [a, b] = [P[0], P.at(-1)];
  if (a[0] < m.left || a[0] > m.right || Math.abs(a[1] - m.bottom) > 2) bad.push("does not start at the label"); if (Math.abs(b[1] - z.top) > 2 || b[0] < z.left || b[0] > z.right) bad.push("does not end at the section");
  for (const e of bs) { const q = box(e); if (e !== me && P.some(p => p[0] > q.left - 1.5 && p[0] < q.right + 1.5 && p[1] > q.top - 1 && p[1] < q.bottom + 1)) bad.push("over " + e.textContent); if (q.bottom > z.top) bad.push(e.textContent + " below the section"); }
  if (new Set(bs.map(e => Math.round(box(e).height))).size > 1) bad.push("labels differ in height"); if (Math.abs(o.left - z.left) > 1 || Math.abs(o.right - z.right) > 1) bad.push("section not as wide as the labels"); return bad.join(", ");
};
