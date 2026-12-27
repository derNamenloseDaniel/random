/* Finds the texts one can read in a script or a page, and puts other ones in their place. Used by translate.js.
   A text is what stands between two tags, or in title, alt, placeholder or aria-label. Code inside a text counts as {0}, {1} ... and stays code.
   Whether a string can be read at all is decided by its place in the code, never by how it looks: see place(). Where the place does not tell, `safe` is empty,
   and translate.js wants a translation or a line in <lang>/not_text.txt */
const acorn = require("acorn");
const READ = /^(title|alt|placeholder|aria-label|aria-description|aria-roledescription|aria-valuetext|content|data-none|data-gain|label)$/, WORDY = /\p{L}{2}/u;
const OPT = { ecmaVersion: "latest", allowReturnOutsideFunction: true };

/* Where in the HTML a string stands. "" = between tags, "<" = in a tag, {q, read} = in an attribute, with its quote and whether one can read it */
function step(state, t, on = () => {}) { // on(from, to, state) for every run of letters in one state, on() where one ends. Returns the state at the end
  let i = 0, from = 0; const cut = to => { if (to > from) on(from, to, state); };
  for (; i < t.length; i++) {
    const c = t[i];
    if (state === "") { if (c === "<" && /[a-z/!\\]/i.test(t[i + 1] || "a")) { cut(i); on(); state = "<"; from = i; } }
    else if (state === "<") {
      if (c === ">") { from = i + 1; state = ""; }
      else if (/["']/.test(c)) { const esc = t[i - 1] === "\\", name = /([\w-]+)\s*=\s*\\?$/.exec(t.slice(0, i))?.[1]; state = { q: c, esc, read: !!name && READ.test(name.toLowerCase()) }; from = i + 1; }
    } else if (c === state.q && (t[i - 1] === "\\") === state.esc) { cut(state.esc ? i - 1 : i); on(); state = "<"; from = i + 1; }
  }
  cut(t.length); return state;
}
const readable = s => s === "" || !!s.read;
function pieces(parts, state = "") { // [{t: raw text, at} or {x: node}] -> [[piece, ...], ...] the pieces that belong to one text, tags left out
  const out = []; let now = []; const flush = () => { if (now.some(p => p.t !== undefined && WORDY.test(p.t.replace(/&\w+;|\\u[\da-f]{4}|\\n/g, " ")))) out.push(now); now = []; };
  for (const p of parts) {
    if (p.x) { if (readable(state)) now.push(p); continue; }
    state = step(state, p.t, (a, b, s) => { if (a === undefined) flush(); else if (readable(s)) now.push({ t: p.t.slice(a, b), at: p.at + a }); });
  }
  flush(); return out;
}

/* ---- the place in the code ---- */
const ALL = Infinity, words = s => s.trim().split(/\s+/);
const ARGS = { // how many of its first arguments a function only uses, without showing them to anybody
  ...Object.fromEntries(words(`querySelector querySelectorAll closest matches getElementById getElementsByClassName getElementsByTagName getAttribute hasAttribute removeAttribute toggleAttribute addEventListener removeEventListener createElement
    createElementNS getContext getPropertyValue setProperty getItem removeItem startsWith endsWith includes indexOf lastIndexOf split test search matchMedia has get delete getAll importKey deriveBits deriveKey digest encrypt decrypt sign generateKey
    exportKey Event CustomEvent KeyboardEvent RegExp URL Worker fetch import require localeCompare normalize getEntriesByType observe log warn debug supports`).map(n => [n, ALL])),
  setItem: 1, load: 1, save: 1 /* of sync.js: the key it is stored under */, set: 1, replace: 1, replaceAll: 1, setAttribute: 1
};
const CLASSLIST = /^(add|remove|toggle|contains|replace)$/, ATTRIBUTE = /^(class|id|d|role|type|href|src|fill|stroke|transform|viewBox|width|height|style|rel|name|for|tabindex|aria-(expanded|pressed|hidden|current|checked|selected|live|controls|modal|busy|disabled|labelledby|describedby|haspopup))$/;
const FIELD = new Set(words(`class className id type href src rel cssText display position width height left top right bottom transform opacity visibility fillStyle strokeStyle font textAlign textBaseline lineCap lineJoin
  globalCompositeOperation key store page cat iso htmlFor role inputMode crossOrigin as media behavior block inline easing method cache credentials redirect keepalive passive capture hash namedCurve`)); // x.className = "...", {behavior: "smooth"}
const OPTIONS = /^(animate|scrollTo|scrollBy|scrollIntoView|fetch|focus)$/; // take {...} with settings
const FLOW = /^(map|join|split|filter|slice|at|concat|trim|flat|flatMap|reverse|sort|toUpperCase|toLowerCase|replace|replaceAll|repeat|padStart|padEnd)$/, ASKS = /^(includes|indexOf|lastIndexOf|test|has|some|every|findIndex|startsWith|endsWith|charCodeAt)$/; // a method of the string: gives a string again, or only an answer
const nameOf = c => c.type === "Import" ? "import" : c.name ?? (c.computed ? "" : c.property?.name) ?? "";

/* place(chain) -> {safe: why nobody can read it, or "", state: where in the HTML it begins}. chain: the nodes from the whole script down to the string. It goes up as long as the string is only handed on */
function place(chain, own = new Set()) {
  let cur = chain.at(-1), state = "", known = false; const begins = s => { if (!known && s !== "") { state = s; known = true; } }, no = why => ({ safe: why, state }), open = () => ({ safe: "", state });
  for (let i = chain.length - 2; i >= 0; i--) {
    const p = chain[i];
    switch (p.type) {
      case "ArrayExpression": if (cur === p.elements[0] && /^(new|better|fixed)$/.test(cur.value) && chain[i - 1]?.type === "ArrayExpression" && chain[i - 2]?.key?.name === "list") return no("kind"); break; // version.js: list:[["new", "..."]]
      case "LogicalExpression": case "SpreadElement": case "AwaitExpression": case "ChainExpression": break;
      case "ConditionalExpression": if (cur === p.test) return no("condition"); break;
      case "SequenceExpression": if (cur !== p.expressions.at(-1)) return no("dropped"); break;
      case "BinaryExpression": if (p.operator !== "+") return no("compared"); if (cur === p.right) begins(after("", p.left)); break;
      case "TemplateLiteral": { let s = ""; for (const [k, q] of p.quasis.entries()) { s = step(s, q.value.raw); if (p.expressions[k] === cur) break; } if (s.q && !s.read) return no("attribute"); begins(s); break; }
      case "UnaryExpression": return no("compared");
      case "SwitchCase": case "SwitchStatement": return cur === p.test || cur === p.discriminant ? no("case") : open();
      case "ExpressionStatement": return no(p.directive ? "directive" : "dropped");
      case "ArrowFunctionExpression": { const c = chain[i - 1]; if (cur !== p.body || c?.type !== "CallExpression" || c.arguments[0] !== p || !/^(map|flatMap)$/.test(nameOf(c.callee))) return open(); cur = c; i--; continue; }
      case "MemberExpression": {
        if (cur === p.property) return no("property"); const c = chain[i - 1];
        if (c?.type === "CallExpression" && c.callee === p) { if (ASKS.test(nameOf(p))) return no("compared"); if (!FLOW.test(nameOf(p))) return open(); cur = c; i--; continue; }
        if (p.computed) break; return nameOf(p) === "length" ? no("length") : open();
      }
      case "CallExpression": case "NewExpression": {
        const at = p.arguments.indexOf(cur), n = nameOf(p.callee); if (at < 0) return open();
        if (at < (Object.hasOwn(ARGS, n) ? ARGS[n] : 0) || p.callee.type === "Identifier" && own.has(n + "/" + at)) return no(n + "()"); if (CLASSLIST.test(n) && nameOf(p.callee.object || {}) === "classList") return no("classList");
        return n === "setAttribute" && at === 1 && ATTRIBUTE.test(p.arguments[0].value) ? no("attribute") : open();
      }
      case "Property": {
        if (cur === p.key && !p.shorthand) return no("key"); if (p.computed) return open(); if (FIELD.has(p.key.name ?? p.key.value)) return no("." + (p.key.name ?? p.key.value));
        let k = i - 2; if (chain[k]?.type === "ArrayExpression") k--; return chain[k]?.type === "CallExpression" && OPTIONS.test(nameOf(chain[k].callee)) ? no("option") : open();
      }
      case "AssignmentExpression": {
        if (cur === p.left) return no("property"); if (p.left.type !== "MemberExpression") return open(); const n = nameOf(p.left); return FIELD.has(n) || nameOf(p.left.object) === "style" ? no("." + n) : open();
      }
      case "VariableDeclarator": return own.has(p.id.name) ? no(p.id.name) : open();
      default: return open();
    }
    cur = p;
  }
  return open();
}
function after(s, n) { // where in the HTML the code left of a "+" ends
  if (n.type === "Literal" && typeof n.value === "string") return step(s, n.raw.slice(1, -1)); if (n.type === "TemplateLiteral") return n.quasis.reduce((s, q) => step(s, q.value.raw), s);
  return n.type === "BinaryExpression" && n.operator === "+" ? after(after(s, n.left), n.right) : s;
}

/* own(ast): variables and functions of a script that take a string and never show it: const KEY = "learn.sets"; $ = s => document.querySelector(s). All that has this name must be like that, and every use of it has to be at a safe place */
function own(ast) {
  const vars = new Map(), uses = new Map(), good = new Set(), put = (m, k, v) => m.has(k) ? m.get(k).push(v) : m.set(k, [v]);
  walk(ast, (n, chain) => {
    const p = chain.at(-2); if (n.type !== "Identifier" || !p) return; if (p.type === "MemberExpression" && p.property === n && !p.computed || p.type === "Property" && p.key === n && !p.shorthand && !p.computed) return;
    if (p.type === "VariableDeclarator" && p.id === n) return put(vars, n.name, p); if (/Function/.test(p.type) && (p.params.includes(n) || p.id === n)) return put(vars, n.name, p); if (/Pattern$/.test(p.type) || p.type === "Property" && chain.at(-3).type === "ObjectPattern" || p.type === "CatchClause") return put(vars, n.name, null); put(uses, n.name, chain);
  });
  const inside = (chain, fn) => chain.includes(fn), safe = c => !!place(c, good).safe;
  for (let more = true; more;) { more = false; const add = k => { if (!good.has(k)) { good.add(k); more = true; } };
    for (const [name, defs] of vars) {
      if (defs.every(d => d?.type === "VariableDeclarator" && d.init && !/Function/.test(d.init.type)) && (uses.get(name) || []).every(safe)) add(name);
      if (defs.every(d => /Function/.test(d?.init?.type || ""))) for (let i = 0; i < 3; i++) if (defs.every(d => { const f = d.init, a = f.params[i]; return a?.type === "Identifier" && uses.get(a.name)?.some(c => inside(c, f)) && uses.get(a.name).filter(c => inside(c, f)).every(safe); })) add(name + "/" + i);
    }
  }
  return good;
}

function walk(n, f, chain = [], prop = "") { // prop: the names of the properties around it, "layers.unit"
  if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(x => walk(x, f, chain, prop)); const c = n.type ? [...chain, n] : chain; if (n.type) f(n, c, prop);
  for (const k in n) if (k !== "type" && k !== "start" && k !== "end" && k !== "loc") { const v = n[k]; if (v && typeof v === "object") walk(v, f, c, n.type === "Property" && k === "value" ? prop + "." + (n.key.name ?? n.key.value ?? "") : prop); }
}

/* find(code) -> [{key, from, to, parts, node, prop, safe}], from and to: where it stands in the code. */
function find(code) {
  const ast = acorn.parse(code, OPT), out = [], safeNames = own(ast);
  walk(ast, (n, chain, prop) => {
    const parent = chain.at(-2);
    if (n.type === "Literal" && typeof n.value === "string") {
      if (parent && (parent.type === "Property" || parent.type === "MemberExpression") && (parent.key === n && !parent.computed || parent.property === n)) return;
      const { safe, state } = place(chain, safeNames); for (const ps of pieces([{ t: code.slice(n.start + 1, n.end - 1), at: n.start + 1 }], state)) add(ps, n, code[n.start], prop, safe);
    } else if (n.type === "TemplateLiteral" && parent?.type !== "TaggedTemplateExpression") {
      const { safe, state } = place(chain, safeNames), parts = []; n.quasis.forEach((q, i) => { parts.push({ t: code.slice(q.start, q.end), at: q.start }); if (n.expressions[i]) parts.push({ x: n.expressions[i] }); }); for (const ps of pieces(parts, state)) add(ps, n, "`", prop, safe);
    }
  });
  function add(ps, node, quote, prop, safe) {
    let i = 0; const a = ps[0], z = ps.at(-1), from = a.x ? a.x.start - 2 : a.at, to = z.x ? z.x.end + 1 : z.at + z.t.length, xs = [];
    const key = ps.map(p => p.x ? (xs.push(p.x), `{${i++}}`) : p.t).join(""), lead = /^\s*/.exec(key)[0], tail = /\s*$/.exec(key)[0];
    out.push({ key: key.trim(), from, to, lead, tail: key.trim() ? tail : "", xs: xs.map(x => [x.start, x.end]), quote, prop, safe, html: /<\/?[a-z]/i.test(code.slice(node.start, node.end)) /* it stands between tags or in title="...", so everybody can read it */, whole: node.type === "Literal" && code.slice(node.start + 1, node.end - 1).trim() === key.trim() });
  }
  return out;
}
/* put(code, say): say(text) gives the other words or null. {0} stands for the code at that place, {=...} for new code, in which $0 is that code. {raw: ...} is put in as it is. gone gets the places [from, to] of code that the other words leave out */
function put(code, say, gone = []) {
  const list = find(code).map(t => ({ ...t, to: t.to, say: say(t) })).filter(t => t.say !== null && t.say !== undefined && t.say !== t.key).sort((a, b) => a.from - b.from || b.to - a.to);
  for (const t of list) t.xs.forEach((x, i) => { if (!new RegExp(`\\{${i}\\}|\\{=.*\\$${i}`, "s").test(t.say.raw ?? t.say)) gone.push(x); });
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
