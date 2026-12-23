/* Runs in the page: is every coloured piece of a line above the area of its number (a few pixels more are fine), and has every number of the lines a piece?
   lines: [[code]], at, via, shape as in wayLine. Returns what is wrong. */
module.exports = (lines, at, via, shape) => {
  const NS = "http://www.w3.org/2000/svg", path = d => { const e = document.createElementNS(NS, "path"); e.setAttribute("d", d); view.append(e); return e; }, bad = [];
  for (const ks of lines) {
    if (ks.length < 2) continue; const g = document.createElementNS(NS, "g"); view.append(g);
    drawWay(ks, at, via, shape, (t, o, g) => { const e = document.createElementNS(NS, t); for (const k in o) e.setAttribute(k, o[k]); g.append(e); return e; }, g);
    const box = g.querySelector(".route").getBBox(), tol = Math.hypot(box.width, box.height) / 60, seen = new Set();
    for (const e of g.querySelectorAll(".step[data-w]")) { const k = e.dataset.w, a = path(shape(k)), n = e.getTotalLength(); a.style.strokeWidth = tol * 2; a.style.vectorEffect = "none"; seen.add(k); for (const f of [.1, .5, .9]) { const q = e.getPointAtLength(n * f); if (!a.isPointInFill(q) && !a.isPointInStroke(q)) bad.push(`${k} coloured at ${q.x | 0},${q.y | 0}`); } a.remove(); }
    for (const k of ks) if (!seen.has(k)) bad.push(k + " has no colour"); g.remove();
  }
  return bad;
};
