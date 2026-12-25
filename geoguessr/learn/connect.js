/* The window to connect devices, opened from the profile. One device shows a QR code and six digits, the other one scans or types. Which one does what makes no difference: both get the progress of both.
   The way of the key: the QR code and the link carry a ticket that opens it once. Six digits are too short for that, so the first device has to allow it and hands the key over itself. See sync.js and sync/README.md */
"use strict";
window.Connect = (() => {
  const S = window.Sync, here = location.protocol === "file:" ? "https://dernamenlosedaniel.github.io/random/geoguessr/" : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href;
  const KIND = {iphone:"iPhone", ipad:"iPad", phone:"Android phone", tablet:"Android tablet", win:"Windows PC", mac:"Mac", chromebook:"Chromebook", linux:"Linux PC", other:"Device"}, nameOf = n => { const [k, b] = String(n).split("|"); return esc((KIND[k] || KIND.other) + (b ? ", " + b : "")); };
  let d = null, view = "", note = "", asked = null, timer = 0, typed = "", from = null; const q = s => d?.querySelector(s), pairing = () => { const p = S.load("learn.pair", null); return p && p.until > Date.now() ? p : null; };

  /* ---- a window of 30 minutes for one device ---- */
  async function open() { // the ticket T opens the box with the key, and it is only in the QR code and the link
    if (!S.me()) await S.start(); if (S.problem) throw Error(S.problem); const old = pairing(); if (old && old.k === S.me().k) return old;
    const T = S.random(16), t = S.un64(T), host = S.random(18), r = await S.call("POST", "/p", host, {tid:S.hex(await S.derive(t, "ticket", 128)), box:await S.seal(t, "box", S.me().k)}); if (!r.code) throw Error(r.error);
    const p = {code:r.code, until:r.until, host, T, k:S.me().k, had:Object.keys(S.devices())}; S.save("learn.pair", p); return p;
  }
  const linkOf = p => `${here}learnable-overview.html#join=${p.code}.${p.T}`, rescue = () => `${here}learnable-overview.html#key=${S.me().k}`;
  async function shut() { const p = pairing(); localStorage.removeItem("learn.pair"); if (p) await S.call("DELETE", "/p/" + p.code, p.host).catch(() => {}); }
  async function watch() { // the first device asks every few seconds whether somebody came
    clearTimeout(timer); const p = pairing(); if (!p) { if (view === "show") go("again"); return; }
    if (!document.hidden) try {
      const r = await S.call("GET", "/p/" + p.code, p.host); if (r.error === "gone") { localStorage.removeItem("learn.pair"); if (view === "show" || view === "ask") go("again"); return; }
      if (r.state === "asked" && !asked) { asked = r.ask; if (!d) show(); go("ask"); }
      if (r.state === "done") return arrived(p);
    } catch {}
    if (view === "show") count(); timer = setTimeout(watch, view === "show" || view === "ask" ? 2500 : 8000);
  }
  async function arrived(p) { // one device per window: it is closed now
    localStorage.removeItem("learn.pair"); asked = null; if (d) go("wait"); for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, 900 + i * 400)); await S.run(); if (Object.keys(S.devices()).some(x => !p.had.includes(x))) { note = "Connected. Both devices now have the same progress."; break; } } if (!d) show(); else go("list");
  }
  async function allow(yes) {
    const p = pairing(), a = asked; asked = null; if (!p || !a) return go("again"); if (!yes) { await S.call("POST", `/p/${p.code}/answer`, p.host, {no:1}).catch(() => {}); localStorage.removeItem("learn.pair"); return go("show"); }
    go("wait"); const r = await S.call("POST", `/p/${p.code}/answer`, p.host, await S.give(a.pub, p.k)); if (r.error) return go("again"); arrived(p);
  }

  /* ---- the other device ---- */
  const WHY = {gone:() => "This code or link is no longer valid. Open a new one on the other device.", wait:() => "Too many wrong codes. Please wait 15 minutes.", busy:() => "Another device is just using this code.", no:() => "The other device said no.", offline:() => "No connection. Please try again.", full:() => "The storage of this browser is full."};
  const why = e => (WHY[e.message || e] || WHY.offline)();
  async function join(k) { await shut(); await S.start(k); if (S.problem) throw Error(S.problem); note = "Connected. Both devices now have the same progress."; go("list"); }
  async function ticket(code, T) { const t = S.un64(T), r = await S.call("POST", `/p/${code}/claim`, "", {who:S.random(12), tid:S.hex(await S.derive(t, "ticket", 128))}); if (r.error) throw Error(r.error); await join(await S.unseal(t, "box", r.box)); }
  async function digits(code) {
    if (pairing()?.code === code) { note = "This is the code of this device. Type it on the other one."; return go("show"); }
    const me = await S.pair(), r = await S.call("POST", `/p/${code}/ask`, "", {pub:me.pub, name:S.device()}); if (r.error) throw Error(r.error); go("asking");
    while (d && view === "asking" && Date.now() < r.until) { await new Promise(r => setTimeout(r, 2000)); const a = await S.call("GET", `/p/${code}/answer?id=${r.id}`, "").catch(() => ({wait:1})); if (a.no) throw Error("no"); if (a.error) throw Error(a.error); if (a.box) return join(await S.take(me.priv, a)); }
    if (view === "asking") throw Error("gone");
  }
  const attempt = async (f, back) => { try { await f(); } catch (e) { note = why(e); go(back); } };

  /* ---- the window ---- */
  const btn = (id, t, main) => `<button type="button" class="btn${main ? " main" : ""}" data-b="${id}">${t}</button>`, head = t => `<header><h2>${t}</h2><button type="button" class="x" data-b="close" aria-label="Close">×</button></header>${note ? `<p class="cnote" role="status">${note}</p>` : ""}`;
  const minutes = p => { const n = Math.max(1, Math.ceil((p.until - Date.now()) / 6e4)); return n === 1 ? "Valid for 1 more minute" : `Valid for ${n} more minutes`; }, count = () => { const p = pairing(), e = q("#cleft"); if (p && e) e.textContent = minutes(p); };
  const when = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 90 ? m < 3 ? "just now" : `${m} minutes ago` : HIST.ago(t); };
  const safety = () => `<details class="csafe"><summary>In case the browser data gets deleted</summary>${S.me() ? `<p class="small soft">The rescue link brings everything back, on any device. Send it only to yourself: whoever has it can see and change your progress.</p><div class="crow">${btn("rescue", "Save rescue link")}</div>` : ""}<p class="small soft">A file is a copy of today. It does not stay up to date.</p><div class="crow">${btn("file", "Save as file")}<label class="btn">Load file<input type="file" id="cfile" accept=".json,application/json"></label></div></details>`;
  const VIEW = {
    show() { // both ways at once: this device shows a code, or the code of the other one is typed here
      const p = pairing(); if (!p) { attempt(async () => { await open(); go("show"); watch(); }, "again"); return `${head("Connect a device")}<p class="soft">One moment…</p>`; }
      return `${head("Connect a device")}<div class="cshow"><div class="cscan"><div class="cqr">${QR(linkOf(p))}</div><p>Or scan this with the camera of a phone or tablet.</p></div><div><p>Open the profile on the other device and type this code there:</p><p class="ccode" aria-label="Code ${p.code}">${p.code.slice(0, 3)} ${p.code.slice(3)}</p><p class="soft small" id="cleft">${minutes(p)}</p>${btn("link", navigator.share ? "Send link" : "Copy link")}</div></div>
        <form id="cform"><label for="cin">Does the other device show a code?</label><div class="crow"><input id="cin" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123 456" value="${esc(typed)}"><button class="btn">Connect</button></div></form>
        <p class="soft small">Your progress is stored encrypted, without name or e-mail address. Only your devices can read it.</p>${safety()}`;
    },
    again:() => `${head("Connect a device")}<div class="crow">${btn("show", "Show a new code", true)}</div>${safety()}`,
    ask:() => `${head("Allow this device?")}<p><b>${nameOf(asked?.name)}</b> wants to connect to your progress.</p><p class="soft small">Only allow it if you are just typing the code there yourself.</p><div class="crow">${btn("yes", "Allow", true)}${btn("no", "No")}</div>`,
    asking:() => `${head("Almost done")}<p>Now tap <b>Allow</b> on the other device.</p>`,
    wait:() => `${head("Connecting")}<p class="soft">One moment…</p>`,
    confirm:() => `${head("Connect this device?")}<p>${from.key ? "Your saved progress comes to this device." : "This device and the other one then have the same progress."} What you learned here is kept and added.</p><div class="crow">${btn("join", "Connect", true)}${btn("close", "No")}</div>`,
    list() {
      const m = S.me(), l = Object.entries(S.devices()).sort(([a, x], [b, y]) => (b === m?.id) - (a === m?.id) || y.at - x.at); if (!m) return VIEW.again();
      return `${head("Connected devices")}<ul class="cdev">${l.map(([id, x]) => `<li><span><b>${nameOf(x.n)}</b><small class="soft">${id === m.id ? "This device" : `Last used: ${when(x.at)}`}</small></span>${id === m.id ? "" : `<button type="button" class="btn" data-out="${esc(id)}">Remove</button>`}</li>`).join("")}</ul>
        <p class="soft small">${S.problem ? S.problem === "full" ? WHY.full() : "Could not sync. It will be tried again." : `Synced: ${when(m.at || Date.now())}`}</p><div class="crow">${btn("show", "Connect another device?", true)}</div>${safety()}<button type="button" class="link small" data-b="stop">Disconnect this device</button>`;
    }
  };
  function go(v) { if (!d) return; view = v; d.innerHTML = VIEW[v](); if (view !== v) return; note = ""; wire(); }
  function wire() {
    const f = q("#cform"), i = q("#cin"); if (i) i.oninput = () => { const n = i.value.replace(/\D/g, "").slice(0, 6); typed = i.value = n.length > 3 ? n.slice(0, 3) + " " + n.slice(3) : n; };
    if (f) f.onsubmit = e => { e.preventDefault(); const c = typed.replace(/\D/g, ""); if (c.length !== 6) return i.focus(); typed = ""; attempt(() => digits(c), "show"); };
    const c = q("#cfile"); if (c) c.onchange = async () => { try { S.open(await c.files[0].text()); note = "Loaded. Your progress here was kept."; } catch { note = "This file does not fit here."; } go(view); };
  }
  const said = (b, t) => { const w = b.textContent; b.textContent = t; setTimeout(() => b.textContent = w, 1800); };
  async function send(b, url, text) { if (navigator.share) try { return await navigator.share({title:"Learnable maps", text, url}); } catch (e) { if (e.name === "AbortError") return; } try { await navigator.clipboard.writeText(url); said(b, "Copied"); } catch { prompt("Copy this link:", url); } }
  const DO = {
    close:() => d.close(), show:() => go("show"), yes:() => allow(true).catch(e => { note = why(e); go("again"); }), no:() => allow(false),
    link:b => send(b, linkOf(pairing()), "Open this on the other device. The link works once, for 30 minutes."), rescue:b => { S.save("learn.sync", {...S.me(), kept:1}); send(b, rescue(), "My rescue link for the learnable maps. Keep it to yourself."); },
    file() { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([S.file()], {type:"application/json"})); a.href = u; a.download = `learnable-maps-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    join() { const w = from; go("wait"); attempt(() => w.key ? join(w.key) : ticket(w.code, w.T), "again"); },
    async stop() { if (!confirm("Disconnect this device? Its progress stays here, but it is no longer synced.")) return; await shut(); await S.stop(); note = "This device is no longer connected."; go("again"); }
  };
  function show(first) {
    if (d) return; d = document.createElement("dialog"); d.id = "connect"; d.setAttribute("aria-label", "Connect devices"); document.body.append(d); const back = document.activeElement;
    d.onclick = e => {
      if (e.target === d) return d.close(); const b = e.target.closest("[data-b],[data-out]"); if (!b) return; if (b.dataset.b) return DO[b.dataset.b](b);
      if (!confirm("Remove this device? It keeps what it has, but it gets nothing new and can no longer change anything here. Your old rescue link stops working.")) return; go("wait"); S.remove([b.dataset.out]).then(() => { note = "Removed."; }, e => { note = why(e); }).finally(() => go("list"));
    };
    d.onkeydown = e => e.stopPropagation(); const own = d; d.onclose = () => { own.remove(); if (d !== own) return; d = null; view = ""; typed = ""; note = ""; back?.focus?.({preventScroll:true}); if (pairing()) watch(); window.Profile?.draw(); }; d.showModal(); go(typeof first === "string" ? first : asked ? "ask" : S.me() && Object.keys(S.devices()).length > 1 ? "list" : "show"); watch();
  }
  /* the line in the profile */
  function line() {
    const m = S.me(), n = m ? Object.keys(S.devices()).length : 0; if (n > 1 || m?.kept) return `<button type="button" class="btn" data-connect>${ICON}<span><b>${n === 1 ? "1 device connected" : `${n} devices connected`}</b><small class="soft">${S.problem ? "Could not sync. It will be tried again." : `Synced: ${when(m.at || Date.now())}`}</small></span></button>`;
    return `<button type="button" class="btn" data-connect>${ICON}<span><b>Transfer and sync progress</b><small class="soft">${S.load("learn.left", 0) ? "This device was disconnected" : "To a phone, tablet or another browser"}</small></span></button>`;
  }
  const ICON = '<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M2 4.500h16v11H2zM7 19.500h6M20 9.500h6v11h-6z" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round"/></svg>';

  /* a link was opened: #join=<code>.<ticket> or #key=<key>. It is asked first, and the address is cleaned at once, so that it is not in the history */
  const h = /^#(?:join=(\d{6})\.([\w-]{22})|key=([\w-]{43}))$/.exec(location.hash); if (h) { from = {code:h[1], T:h[2], key:h[3]}; history.replaceState(null, "", location.pathname + location.search); }
  function begin() { if (from) show(from.key && S.me()?.k === from.key ? "list" : "confirm"); else if (pairing()) watch(); else if (S.me() && !S.me().kept && Object.keys(S.devices()).join() === S.me().id) S.stop(); } // a code was shown, but nobody came: nothing stays in the cloud
  S.on(() => { if (view === "list" && !d.querySelector("details[open]")) go("list"); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && pairing()) watch(); });
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", begin); else setTimeout(begin);

  /* ---- QR code: bytes, error correction M, versions 1 to 10 (213 bytes) ---- */
  function QR(text) {
    const data = [...new TextEncoder().encode(text)], EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BL = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5], raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = (v / 7 | 0) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r >> 3; };
    let v = 1; while (raw(v) - EC[v] * BL[v] < data.length + (v > 9 ? 3 : 2)) if (++v > 10) return ""; const cap = raw(v) - EC[v] * BL[v], bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
    put(4, 4); put(data.length, v > 9 ? 16 : 8); data.forEach(b => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0); const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let p = 236; words.length < cap; p ^= 253) words.push(p);
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) z = z << 1 ^ (z >> 7) * 285 ^ (y >> i & 1) * x; return z; }, div = Array(EC[v]).fill(0); div[EC[v] - 1] = 1; for (let i = 0, r = 1; i < EC[v]; i++, r = mul(r, 2)) for (let j = 0; j < EC[v]; j++) { div[j] = mul(div[j], r); if (j + 1 < EC[v]) div[j] ^= div[j + 1]; }
    const n = BL[v], short = n - raw(v) % n, len = raw(v) / n | 0, blocks = []; for (let i = 0, k = 0; i < n; i++) { const w = words.slice(k, k += len - EC[v] + (i < short ? 0 : 1)), e = Array(EC[v]).fill(0); for (const b of w) { const f = b ^ e.shift(); e.push(0); div.forEach((c, j) => e[j] ^= mul(c, f)); } blocks.push([w, e]); }
    const all = []; for (let i = 0; i <= len - EC[v]; i++) for (const [w] of blocks) if (i < w.length) all.push(w[i]); for (let i = 0; i < EC[v]; i++) for (const [, e] of blocks) all.push(e[i]);
    const N = v * 4 + 17, m = Array.from({length:N}, () => Array(N).fill(0)), fix = Array.from({length:N}, () => Array(N).fill(false)), set = (x, y, on) => { m[y][x] = +!!on; fix[y][x] = true; };
    for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (cx + x >= 0 && cx + x < N && cy + y >= 0 && cy + y < N) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
    const num = v > 1 ? (v / 7 | 0) + 2 : 0, step = num ? Math.ceil((v * 4 + 4) / (num * 2 - 2)) * 2 : 0, al = num ? [6, ...Array.from({length:num - 1}, (_, i) => N - 7 - i * step).reverse()] : []; al.forEach((a, i) => al.forEach((b, j) => { if (!(i === 0 && j === 0 || i === 0 && j === num - 1 || i === num - 1 && j === 0)) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
    const format = k => { let r = k; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const f = (k << 10 | r) ^ 0x5412, b = i => f >> i & 1; for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, b(i)); set(8, N - 8, 1); }; format(0);
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1F25; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, b = i / 3 | 0; set(a, b, f >> i & 1); set(b, a, f >> i & 1); } }
    let i = 0; for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? N - 1 - k : k; if (!fix[y][x] && i < all.length * 8) { m[y][x] = all[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2], flip = k => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fix[y][x] && MASK[k](x, y) === 0) m[y][x] ^= 1; };
    const bad = () => { let s = 0, dark = 0; for (const g of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < N; a++) { let run = 0, was = -1, row = ""; for (let b = 0; b < N; b++) { const c = g(a, b); row += c; if (c === was) { if (++run === 5) s += 3; else if (run > 5) s++; } else { was = c; run = 1; } } for (const p of ["10111010000", "00001011101"]) for (let k = row.indexOf(p); k >= 0; k = row.indexOf(p, k + 1)) s += 40; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10; };
    let best = [1e9, 0]; for (let k = 0; k < 8; k++) { flip(k); format(k); const b = bad(); if (b < best[0]) best = [b, k]; flip(k); } flip(best[1]); format(best[1]);
    return `<svg viewBox="-3 -3 ${N + 6} ${N + 6}" role="img" aria-label="QR code" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h${N + 6}v${N + 6}h-${N + 6}z"/><path fill="#111" d="${m.map((r, y) => r.map((c, x) => c ? `M${x} ${y}h1v1h-1z` : "").join("")).join("")}"/></svg>`;
  }
  return {show, line, QR};
})();
