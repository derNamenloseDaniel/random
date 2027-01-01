/* made by learn/tools/translate.js from learn/sync.js and learn/tools/de/, do not edit */
/* The same progress on several devices. Loaded on every map and the overview; connecting devices is in connect.js, only on the overview. The store in the cloud: sync/ in this repository.
   No progress is sent before someone connects a device. Then it is encrypted here, and only the devices have the key.
   learn.sync  {k: key, v: version, id: this device, priv, pub: its own pair of keys, at: last sync, more: other devices were there once, copy, was: only until the first sync after a move, see "the move"}
   learn.base  the progress as it was at the last sync: what differs from it was changed here. So both sides can be put together without losing or counting anything twice */
"use strict";
window.Sync = (() => {
  const API = window.SYNC_API || "https://learnable-maps-sync.animekalender.workers.dev";
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const me = () => load("learn.sync", null), wait = ms => new Promise(r => setTimeout(r, ms)), listeners = [], changed = () => listeners.forEach(f => f());
  const isMap = v => v && typeof v === "object" && !Array.isArray(v), eq = (a, b) => a === b || JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)), sorted = v => Array.isArray(v) ? v.map(sorted) : isMap(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;

  /* ---- what counts as progress. How the map looks (road map, focus mode, options) stays with each device ---- */
  const OWN = /^learn\.(sets|runs|rounds|likes|marks|log|week|last|avatar|user|nick|daily|later|unseen)$/, MAP = /^([a-z]+)\.(levels|seen|best|right|steps|lesson|taught|step|all3w?|halves|bite)$/, stores = new Set(window.LEARN_CATALOG.maps.map(m => m.store));
  const mine = k => OWN.test(k) || MAP.test(k) && stores.has(MAP.exec(k)[1]);
  const collect = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (mine(k)) { const v = load(k, undefined); if (v !== undefined) o[k] = v; } } return o; };
  function store(o) { const old = collect(); for (const k in old) if (!(k in o)) localStorage.removeItem(k); for (const k in o) if (mine(k) && !eq(o[k], old[k]) && !save(k, o[k])) throw Error("full"); }

  /* ---- putting two sides together. base: what both had last. Only one side changed something: that counts. Both did: the better one ---- */
  let sum = true; // two devices that were never connected: their answers of a day are added. A file is a copy, there the larger number is right
  const num = (f, a, b) => a === undefined ? b : b === undefined ? a : f(a, b), add = (o, a, b) => sum ? Math.max(0, (a || 0) + (b || 0) - (o || 0)) : Math.max(a || 0, b || 0);
  function both(path, o, a, b) {
    const [top, ...rest] = path, last = path.at(-1), kind = top.split(".")[1];
    if (top === "learn.rounds") { const seen = new Set(); return [...a || [], ...b || []].sort((p, q) => p[0] - q[0]).filter(r => { const k = r[0] + r[1] + r[3]; return !seen.has(k) && seen.add(k); }).slice(-40); }
    if (top === "learn.runs") { // see history.js
      if (!Array.isArray(a) || !Array.isArray(b)) return typeof a === "number" && typeof b === "number" ? Math.min(a, b) : a ?? b; if (last === "r") { const m = new Map(); for (const x of [...a, ...b]) if (!m.has(x[0]) || x[4]) m.set(x[0], x); return [...m.values()].sort((p, q) => p[0] - q[0]).slice(-5); }
      if (last === "f") return a[0] <= b[0] ? a : b; return a[1] !== b[1] ? a[1] > b[1] ? a : b : last === "b" && a[2] !== b[2] ? a[2] < b[2] ? a : b : a[3] <= b[3] ? a : b;
    }
    if (top === "learn.log" || top === "learn.week") return add(o, a, b);
    if (top === "learn.sets") return last === "c" || last === "np" ? add(o, a, b) : last === "ms" ? num(Math.min, a, b) : typeof a === "number" && typeof b === "number" ? Math.max(a, b) : a ?? b;
    if (top === "learn.likes") return Array.isArray(a) && Array.isArray(b) ? [Math.min(a[0], b[0]), ...(a[2] >= b[2] ? a : b).slice(1)] : a ?? b; // the last click counts
    if (top === "learn.marks") return a && b ? Math.min(a, b) : a || b || 0; // when it was reached first
    if (kind === "best") return num(Math.min, a, b);
    if (kind === "all3" || kind === "all3w") return Array.isArray(a) && Array.isArray(b) ? a.filter(k => b.includes(k)) : a ?? b; // what is left to learn
    if (kind === "halves") return [...new Set([...a || [], ...b || []])];
    if (top === "learn.user") return a && b ? a[2] <= b[2] ? a : b : a || b; // two numbers: the older one stays
    if (top === "learn.nick") return a && b ? a[1] >= b[1] ? a : b : a || b; // the name that was given last
    if (top === "learn.avatar") return a && a !== "none" ? a : b;
    return typeof a === "number" && typeof b === "number" ? Math.max(a, b) : a ?? b;
  }
  /* the quiz of the day (daily.js): every day that one of both has, and of the same day the attempt that was finished first. What was deleted (x: when) stays deleted */
  function days(a, b) {
    const x = Math.max(a?.x || 0, b?.x || 0), o = {}; for (const s of [a, b]) for (const [d, r] of Object.entries(s?.d || {})) if (r.t > x) o[d] = !o[d] || r.t < o[d].t || r.t === o[d].t && r.k ? r : o[d]; return {d:o, ...x && {x}};
  }
  /* the watch list (later.js): the last click on each view counts, also the one that took it off. Never by what is missing: a device with an older version of the site does not know the list and leaves it out */
  const clicks = (a, b) => { const o = {...a}; for (const [v, e] of Object.entries(b || {})) if (!o[v] || e[0] > o[v][0] || e[0] === o[v][0] && e[1]) o[v] = e; return o; };
  function merge(o, a, b, path = []) {
    if (path[0] === "learn.daily") return days(a, b); if (path[0] === "learn.later") return clicks(a, b);
    if (path[0] === "learn.unseen" && path[1] === "at") return Math.min(a ?? b, b ?? a); if (/^learn\.(runs|unseen)$/.test(path[0]) && path.length === 1 && (a === undefined || b === undefined)) return a ?? b; // a device with an older version of the site does not know it and leaves it out
    if (eq(a, b)) return a; if (path.length) { if (eq(a, o)) return b; if (eq(b, o)) return a; }
    if ((isMap(a) || a === undefined) && (isMap(b) || b === undefined) && (isMap(a) || isMap(b))) {
      const r = {}, p = isMap(o) ? o : {}; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const v = merge(p[k], a?.[k], b?.[k], [...path, k]); if (v !== undefined) r[k] = v; } if (path[0] === "learn.runs" && r.c) delete r.b; /* the closest one is only there until one is without a mistake */ return r;
    }
    return both(path, o, a, b);
  }

  /* ---- keys. One long key per user; from it come the address in the store, the password for it, and the key for the progress ---- */
  const b64 = u => btoa(Array.from(new Uint8Array(u), c => String.fromCharCode(c)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const hex = u => Array.from(new Uint8Array(u), b => b.toString(16).padStart(2, "0")).join(""), bytes = s => new TextEncoder().encode(s), random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  const derive = async (secret, what, n) => crypto.subtle.deriveBits({name:"HKDF", hash:"SHA-256", salt:bytes("learnable-maps"), info:bytes(what)}, await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]), n);
  const aes = async (secret, what) => crypto.subtle.importKey("raw", await derive(secret, what, 256), "AES-GCM", false, ["encrypt", "decrypt"]);
  const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
  async function seal(secret, what, text) { // first byte: 1 = packed
    let u = bytes(text), zip = 0; if (u.length > 400 && window.CompressionStream) { u = await pipe(u, new CompressionStream("gzip")); zip = 1; }
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv}, await aes(secret, what), u)), all = new Uint8Array(13 + c.length); all[0] = zip; all.set(iv, 1); all.set(c, 13);
    let s = ""; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768)); return btoa(s);
  }
  async function unseal(secret, what, text) { const all = un64(text), u = new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM", iv:all.slice(1, 13)}, await aes(secret, what), all.slice(13))); return new TextDecoder().decode(all[0] ? await pipe(u, new DecompressionStream("gzip")) : u); }
  const EC = {name:"ECDH", namedCurve:"P-256"};
  async function pair() { const p = await crypto.subtle.generateKey(EC, true, ["deriveBits"]); return {pub:b64(await crypto.subtle.exportKey("raw", p.publicKey)), priv:await crypto.subtle.exportKey("jwk", p.privateKey)}; }
  const shared = async (priv, pub) => crypto.subtle.deriveBits({name:"ECDH", public:await crypto.subtle.importKey("raw", un64(pub), EC, false, [])}, await crypto.subtle.importKey("jwk", priv, EC, false, ["deriveBits"]), 256);
  const give = async (pub, k) => { const p = await pair(); return {pub:p.pub, box:await seal(await shared(p.priv, pub), "give", k)}; }, take = async (priv, g) => unseal(await shared(priv, g.pub), "give", g.box); // hands the key to one device, nobody in between can read it

  async function call(method, path, auth, body) { // a bad connection: twice more. The store gives the same answer to the same question
    for (let i = 0; ; i++) try { const r = await once(method, path, auth, body); if (r.error !== "broken" || i > 1) return r; await wait(600); } catch (e) { if (i > 1) throw e; await wait(600 + 900 * i); }
  }
  async function once(method, path, auth, body) {
    const r = await fetch(API + path, {method, cache:"no-store", headers:{...auth ? {Authorization:"Bearer " + auth} : {}, ...body ? {"Content-Type":"application/json"} : {}}, body:body && JSON.stringify(body)}); return r.json();
  }
  const room = async k => { const s = un64(k); return {path:"/r/" + hex(await derive(s, "room", 128)), auth:hex(await derive(s, "auth", 256)), s}; };

  /* ---- the devices are part of the encrypted progress ---- */
  const DAY = 864e5, device = () => { const u = navigator.userAgent, t = navigator.maxTouchPoints > 1, os = /iPhone/.test(u) ? "iphone" : /iPad/.test(u) || /Macintosh/.test(u) && t ? "ipad" : /Android/.test(u) ? /Mobile/.test(u) ? "phone" : "tablet" : /Windows/.test(u) ? "win" : /Mac/.test(u) ? "mac" : /CrOS/.test(u) ? "chromebook" : /Linux/.test(u) ? "linux" : "other"; // the names are in connect.js
    return os + "|" + (/Edg/.test(u) ? "Edge" : /OPR/.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : ""); };
  const listMe = (devs, m) => { const d = devs[m.id], now = Date.now(); return !d || now - d.at > DAY / 24 || d.pub !== m.pub ? {...devs, [m.id]:{n:device(), at:now, pub:m.pub, from:d?.from || now}} : devs; };

  let busy = null, again = false, problem = "";
  const lock = f => navigator.locks ? navigator.locks.request("learn.sync", f) : f(); // two tabs one after the other
  function run(quick) { if (!me()) return Promise.resolve(); if (busy) { again = true; return busy; } return busy = lock(() => round(quick)).then(() => problem = "", e => { problem = e.message === "full" ? "full" : "offline"; soon(90000); }).finally(() => { busy = null; dirty = false; changed(); if (again) { again = false; return run(); } }); }
  async function round(quick) {
    for (let i = 0; i < 6; i++) {
      const m = me(); if (!m) return; const r = await room(m.k), base = load("learn.base", {}), got = await call("GET", r.path + (m.v ? "?v=" + m.v : ""), r.auth);
      if (m.copy === 1 && (got.moved || got.error === "gone")) { for (const k of ["sync", "base", "sent"]) localStorage.removeItem("learn." + k); return; } // the key from the old address no longer opens anything. What came along stays
      if (got.moved) { if (!await follow(m, got.moved)) return left(); continue; }
      if (got.error === "gone") { if (m.v || Object.keys(base.p || {}).length) return left(); } else if (got.error) throw Error(got.error);
      const there = got.data ? JSON.parse(await unseal(r.s, "progress", got.data)) : got.error ? {p:{}, devs:{}} : base.p ? base : null; if (!there) { save("learn.sync", {...m, v:0}); continue; }
      /* the answer to an earlier change can be lost, or the page was closed too early: if it did arrive, it is the last state both know. Otherwise it would be added twice */
      const was = load("learn.sent", []), came = s => there.w?.includes(s.w), known = was.findLast(came)?.p || base.p || {}, sent = was.filter(s => !came(s)), open = l => l.length ? save("learn.sent", l) : localStorage.removeItem("learn.sent");
      /* from here to the next await nobody else can change the progress */
      const now = collect(), all = m.copy ? same(now, there.p) : merge(known, now, there.p), devs = listMe(m.was in there.devs ? without(there.devs, m.was) : there.devs, m), other = Object.keys(devs).length > 1; if (!eq(all, now)) { store(all); fresh(); }
      save("learn.base", there); open(sent); const {copy, ...rest} = m, seen = {...rest, v:got.v || 0, at:Date.now(), more:m.more || other}; save("learn.sync", seen);
      if (got.v && eq(all, there.p) && devs === there.devs) return;
      const w = random(9), next = {p:all, devs, w:[...(there.w || []).slice(-19), w]}, body = {v:got.v || 0, w, data:await seal(r.s, "progress", JSON.stringify(next))}; open([...sent.slice(-2), {w, p:all}]); const put = await call("PUT", r.path, r.auth, body);
      if (put.v) { localStorage.removeItem("learn.sent"); if (me()?.k === m.k) { const {was, ...own} = seen; save("learn.base", next); save("learn.sync", {...own, v:put.v}); } return; } if (put.error !== "newer" && !put.moved) throw Error(put.error); await wait(150 * i);
    }
  }
  function left() { localStorage.removeItem("learn.sent"); localStorage.removeItem("learn.sync"); localStorage.removeItem("learn.base"); localStorage.removeItem("learn.user"); save("learn.left", Date.now()); } // this device was removed. Its progress stays, the number stays with the others
  async function follow(m, moved) { const g = moved[m.id]; if (!g) return false; try { save("learn.sync", {...m, k:await take(m.priv, g), v:0, kept:0}); return true; } catch { return false; } } // another device was removed: there is a new key for this one

  /* the page that is open keeps its scores in memory: it reads them again */
  const fresh = () => dispatchEvent(new Event("synced"));
  const refill = (o, v) => { for (const k in o) if (!(k in v)) delete o[k]; return Object.assign(o, v); };

  /* ---- when: at the start, after a round, when the page is left or comes back, and once in a while in between ---- */
  let dirty = false, timer = 0, lastRun = 0; const soon = ms => { clearTimeout(timer); timer = setTimeout(() => { lastRun = Date.now(); run(); }, ms); };
  function touch(now) { dispatchEvent(new Event("touched")); if (!me()) return; if (now) return soon(400); if (!dirty) { dirty = true; soon(60000); } }
  addEventListener("visibilitychange", () => { if (!me()) return; if (document.hidden) { if (dirty) { clearTimeout(timer); run(); } } else if (Date.now() - lastRun > 20000) soon(200); });
  addEventListener("online", () => { if (me()) soon(500); }); if (me()) soon(100);

  /* ---- for connect.js ---- */
  async function start(k) { // k: the key of another device, or none: a new one
    const old = me(); if (old && (!k || old.k === k)) return run(); if (busy) await busy; problem = "";
    if (k) { const r = await room(k), got = await call("GET", r.path, r.auth); if (!got.data) throw Error("gone"); } if (old) await alone(old).catch(() => {});
    for (const k of ["base", "sent", "left"]) localStorage.removeItem("learn." + k); save("learn.sync", {k:k || random(32), v:0, id:random(9), ...await pair()}); return run();
  }
  async function alone(m) { // this device goes. If nobody else is there, nothing stays in the cloud
    const r = await room(m.k), got = await call("GET", r.path, r.auth); if (!got.data) return; const there = JSON.parse(await unseal(r.s, "progress", got.data)); delete there.devs[m.id];
    if (!Object.keys(there.devs).length) await call("DELETE", r.path, r.auth); else await call("PUT", r.path, r.auth, {v:got.v, w:random(9), data:await seal(r.s, "progress", JSON.stringify(there))});
  }
  async function stop() { const m = me(); if (!m) return; if (busy) await busy; await alone(m).catch(() => {}); for (const k of ["sync", "base", "sent"]) localStorage.removeItem("learn." + k); changed(); }
  /* removes a device: everything moves to a new address with a new key. The other devices find that key at the old address, each one locked for it alone. The removed one finds nothing */
  async function remove(ids) {
    await run(); if (problem) throw Error(problem); if (busy) await busy;
    await lock(async () => {
      const m = me(), b = load("learn.base", {}), devs = Object.fromEntries(Object.entries(b.devs).filter(([d]) => !ids.includes(d))), k = random(32), r = await room(m.k), n = await room(k), moved = {}, next = {p:b.p, devs, w:b.w};
      for (const d in devs) moved[d] = await give(devs[d].pub, k);
      const made = await call("PUT", n.path, n.auth, {v:0, w:random(9), data:await seal(n.s, "progress", JSON.stringify(next))}); if (!made.v) throw Error(made.error);
      const shut = await call("PUT", r.path, r.auth, {v:m.v, w:random(9), moved}); if (!shut.v) { await call("DELETE", n.path, n.auth); throw Error(shut.error || "newer"); }
      save("learn.base", next); save("learn.sync", {...m, k, v:made.v, kept:0});
    }); return run();
  }
  const file = () => JSON.stringify({app:"learnable-maps", at:new Date().toISOString(), progress:collect()});
  function same(a, b) { sum = false; try { return merge({}, a, b); } finally { sum = true; } } // two copies: the better value counts, nothing is added
  const without = (o, k) => { const {[k]:_, ...r} = o; return r; };
  function open(text) { const f = JSON.parse(text); if (f.app !== "learnable-maps" || !isMap(f.progress)) throw Error("other"); store(same(collect(), Object.fromEntries(Object.entries(f.progress).filter(([k]) => mine(k))))); fresh(); touch(true); }

  /* ---- the move to another address (move.html, tools/move/). A browser keeps its storage for each address, so everything is handed over once ---- */
  const SECRET = /^learn\.(sync|base|sent|left|pair|moved|name|notice)$/, setting = k => !mine(k) && !SECRET.test(k) && (/^learn\.[a-z]+$/.test(k) || /^[a-z]+\.[\w.]+$/.test(k) && stores.has(k.split(".")[0])); // the language, the view, the options of the maps: everything that is neither progress nor belongs to one address
  const settings = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (setting(k)) o[k] = localStorage.getItem(k); } return o; };
  function setup(o) { for (const k in o) if (setting(k) && typeof o[k] === "string" && o[k].length < 200000 && localStorage.getItem(k) === null) try { localStorage.setItem(k, o[k]); } catch {} } // what was chosen here already stays
  /* key: {k, id, kept} of the old address. This browser gets an own entry in the list of the devices, the old one goes. Its progress is a copy of what may be here already, so no day counts twice.
     Connected here with the same key already (both addresses in use for a while): only the entry of the old one goes, and copy:2 says that what is here has a copy in it.
     Connected here with another key: that connection stays, and what lies behind the other key is added as a copy */
  async function move(key) {
    const m = me(); if (busy) await busy; if (m?.k === key.k) { save("learn.sync", {...m, ...(key.copy ? {copy:2} : {}), ...(key.id && key.id !== m.id ? {was:key.id} : {})}); return run(); }
    if (m) { const r = await room(key.k), got = await call("GET", r.path, r.auth); if (got.data) { store(same(collect(), JSON.parse(await unseal(r.s, "progress", got.data)).p)); fresh(); } return run(); }
    for (const k of ["base", "sent", "left"]) localStorage.removeItem("learn." + k); save("learn.sync", {k:key.k, v:0, id:random(9), ...await pair(), copy:1, ...(key.id ? {was:key.id} : {}), ...(key.kept ? {kept:1} : {})}); return run();
  }

  return {API, me, run, touch, refill, start, stop, remove, file, open, settings, setup, move, device, call, seal, unseal, derive, un64, bytes, hex, random, pair, give, take, merge, collect, load, save, on:f => listeners.push(f), devices:() => load("learn.base", {}).devs || {}, get problem() { return problem; }, get busy() { return !!busy; }};
})();

/* Who plays. Everybody gets a number from the store that stays the same for good; it is the name, too (user#482913), until there is one of their own. Asked for when it is needed first: after a round, in the profile, for a duel.
   learn.user  [number, password, since]   learn.nick  [name, when it was given]. Both are part of the progress, connected devices are the same user */
window.User = (() => {
  const {load, save} = Sync, clean = v => String(v || "").replace(/\s+/g, " ").trim().slice(0, 20), id = () => load("learn.user", [])[0] || "", name = () => clean(load("learn.nick", [])[0]);
  try { const old = clean(localStorage.getItem("learn.name")); if (old && !load("learn.nick", null)) save("learn.nick", [old, 0]); localStorage.removeItem("learn.name"); } catch {} // typed for a duel before there was a profile name
  function rename(v) { v = clean(v); if (/^user ?#/i.test(v)) v = ""; if (v !== name()) { save("learn.nick", [v, Date.now()]); Sync.touch(true); } return v; } // nobody can take the number of somebody else as a name
  let asked = null; const get = async () => { if (id()) return id(); const pass = Sync.random(24), r = await Sync.call("POST", "/u", pass, {}); if (r.id) { save("learn.user", [r.id, pass, Date.now()]); Sync.touch(true); } return id(); };
  const ensure = () => id() ? Promise.resolve(id()) : navigator.webdriver && !window.SYNC_API ? Promise.resolve("") : asked ||= (navigator.locks ? navigator.locks.request("learn.user", get) : get()).catch(() => "").finally(() => { asked = null; }); // robots get none
  return {id, name, shown:() => name() || (id() ? `user#${id()}` : ""), rename, ensure, soon:ms => Promise.race([ensure(), new Promise(r => setTimeout(r, ms))])};
})();
