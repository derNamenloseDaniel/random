/* Finds the texts one can read in a script or a page, and puts other ones in their place. Used by translate.js.
   A text is what stands between two tags, or in title, alt, placeholder or aria-label. Code inside a text counts as {0}, {1} ... and stays code. */
const acorn = require("acorn");
const ATTR = /\b(?:title|alt|placeholder|aria-label|content|data-none|data-t)="$/, WORDY = /\p{L}{2}/u;
const OPT = { ecmaVersion: "latest", allowReturnOutsideFunction: true };

function split(parts) { // [{t: raw text, at} or {x: node}] -> [[piece, ...], ...] the pieces that belong to one text, tags left out
  const out = []; let now = [], inTag = false, inAttr = false; const flush = () => { if (now.some(p => p.t !== undefined && WORDY.test(p.t.replace(/&\w+;|\\u[\da-f]{4}|\\n/g, " ")))) out.push(now); now = []; };
  for (const p of parts) {
    if (p.x) { if (!inTag || inAttr) now.push(p); continue; }
    let i = 0, from = 0; const add = to => { if (to > from) now.push({ t: p.t.slice(from, to), at: p.at + from }); };
    for (; i < p.t.length; i++) {
      const c = p.t[i];
      if (!inTag && c === "<" && /[a-z/!]/i.test(p.t[i + 1] || "a")) { add(i); flush(); inTag = true; }
      else if (inTag && inAttr && c === '"') { add(i); flush(); inAttr = false; }
      else if (inTag && !inAttr && c === '"') { if (ATTR.test(p.t.slice(0, i + 1))) { inAttr = true; from = i + 1; } else { let j = p.t.indexOf('"', i + 1); if (j < 0) { p.open = true; j = p.t.length; } i = j; if (p.open) { skip = true; } } }
      else if (inTag && !inAttr && c === ">") { inTag = false; from = i + 1; }
    }
    if (!inTag || inAttr) add(p.t.length);
  }
  flush(); return out;
}
let skip = false;
function pieces(parts) { // the value of an ordinary attribute can hold code too: class="a ${b} c"
  const flat = []; let quote = false; for (const p of parts) { if (p.x) { flat.push(quote ? { x: p.x, q: 1 } : p); continue; } let t = p.t, at = p.at; if (quote) { const j = t.indexOf('"'); if (j < 0) continue; t = t.slice(j + 1); at += j + 1; quote = false; } flat.push({ t, at }); const m = /<[^<>]*$/.exec(t) || (flat.inTag && !/>/.test(t) ? [t] : null); if (m) { const v = m[0]; let open = false, attr = ""; for (let i = 0; i < v.length; i++) if (v[i] === '"') { open = !open; if (open) attr = v.slice(0, i + 1); } if (open && !ATTR.test(attr)) { quote = true; flat[flat.length - 1] = { t: t.slice(0, t.length - (v.length - attr.length) - 1), at }; } } flat.inTag = m ? true : /<[^<>]*$/.test(t); }
  return split(flat.filter(p => !p.q));
}
function walk(n, f, parent, prop = "") { // prop: the names of the properties around it, "layers.unit"
  if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(x => walk(x, f, parent, prop)); if (n.type) f(n, parent, prop);
  for (const k in n) if (k !== "type" && k !== "start" && k !== "end" && k !== "loc") { const v = n[k]; if (v && typeof v === "object") walk(v, f, n.type ? n : parent, n.type === "Property" && k === "value" ? prop + "." + (n.key.name ?? n.key.value ?? "") : prop); }
}

/* find(code) -> [{key, from, to, parts, node, prop}], from and to: where it stands in the code */
function find(code, base = 0) {
  const ast = acorn.parse(code, OPT), out = [];
  walk(ast, (n, parent, prop) => {
    if (n.type === "Literal" && typeof n.value === "string") {
      if (parent && (parent.type === "Property" || parent.type === "MemberExpression") && (parent.key === n && !parent.computed || parent.property === n)) return;
      const raw = code.slice(n.start + 1, n.end - 1); for (const ps of pieces([{ t: raw, at: n.start + 1 }])) add(ps, n, parent, code[n.start], prop);
    } else if (n.type === "TemplateLiteral") {
      if (parent?.type === "TaggedTemplateExpression") return; const parts = []; n.quasis.forEach((q, i) => { parts.push({ t: code.slice(q.start, q.end), at: q.start }); if (n.expressions[i]) parts.push({ x: n.expressions[i] }); }); for (const ps of pieces(parts)) add(ps, n, parent, "`", prop);
    }
  });
  function add(ps, node, parent, quote, prop) {
    let i = 0; const a = ps[0], z = ps.at(-1), from = a.x ? a.x.start - 2 : a.at, to = z.x ? z.x.end + 1 : z.at + z.t.length, xs = [];
    const key = ps.map(p => p.x ? (xs.push(p.x), `{${i++}}`) : p.t).join(""), lead = /^\s*/.exec(key)[0], tail = /\s*$/.exec(key)[0];
    out.push({ key: key.trim(), from: from + base, to: to + base, lead, tail: key.trim() ? tail : "", xs: xs.map(x => [x.start, x.end]), quote, prop, whole: node.type === "Literal" && code.slice(node.start + 1, node.end - 1).trim() === key.trim() });
  }
  return out;
}
/* put(code, say): say(text) gives the other words or null. {0} stands for the code at that place, {=...} for new code, in which $0 is that code. {raw: ...} is put in as it is */
function put(code, say) {
  const list = find(code).map(t => ({ ...t, to: t.to, say: say(t) })).filter(t => t.say !== null && t.say !== undefined && t.say !== t.key).sort((a, b) => a.from - b.from || b.to - a.to);
  const render = (from, to, inside) => { let s = "", i = from; for (const t of inside) { if (t.from < i) continue; s += code.slice(i, t.from) + one(t, inside.filter(q => q !== t && q.from >= t.from && q.to <= t.to)); i = t.to; } return s + code.slice(i, to); };
  const one = (t, inside) => { const x = i => { const [a, b] = t.xs[i]; return render(a, b, inside.filter(q => q.from >= a && q.to <= b)); };
    let v = t.say.raw ?? t.say; if (t.say.raw); else if (t.quote !== "`") v = v.replaceAll(t.quote, "\\" + t.quote); else v = v.replace(/`/g, "\\`"); return t.lead + v.replace(/\{=((?:[^{}]|\{[^{}]*\})*)\}|\{(\d+)\}/g, (m, c, i) => c !== undefined ? "${" + c.replace(/\\(['"`])/g, "$1").replace(/\$(\d)/g, (m, i) => `(${x(+i)})`) + "}" : "${" + x(+i) + "}") + t.tail; };
  return render(0, code.length, list);
}
/* the same for a page: its own scripts and the texts between the tags */
function page(html, f) { // f(kind, piece) -> new piece
  return html.split(/(<script(?![^>]*src)[^>]*>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>|<!--[\s\S]*?-->)/).map(p => { const m = /^(<script[^>]*>)([\s\S]*)(<\/script>)$/.exec(p); return m ? m[1] + f("js", m[2]) + m[3] : /^<(style|!--)/.test(p) ? p : f("html", p); }).join("");
}
const htmlTexts = h => pieces([{ t: h, at: 0 }]).map(ps => ({ key: ps[0].t.trim(), from: ps[0].at + /^\s*/.exec(ps[0].t)[0].length }));
module.exports = { find, put, page, htmlTexts };
