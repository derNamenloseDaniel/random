/* Sync of the learnable maps: a small store at Cloudflare, see README.md.
   It only ever sees encrypted progress. The key stays in the browsers of the user, their links and QR codes.
   Every thing is a Durable Object of its own: "r:<room>" the progress of one user, "p:<code>" an open window to connect a device, "i:<ip>" wrong codes.
   Live duels are something else, see class Match: two players, a lobby, and what each of them has answered. Gone after half an hour */
import { DurableObject } from "cloudflare:workers";

const MIN = 60e3, WINDOW = 30 * MIN, YEAR = 365 * 864e5, MAX = 600000; // MAX: characters of one progress
const HEAD = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,DELETE", "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Max-Age": "86400", "Cache-Control": "no-store" };
const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "Content-Type": "application/json" } });
const text = (v, max, min = 1) => typeof v === "string" && v.length >= min && v.length <= max;
const hash = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const same = (a, b) => typeof a === "string" && typeof b === "string" && a.length === b.length && crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));

export class Store extends DurableObject {
  get kv() { return this.ctx.storage.kv; }
  async keep(ms) { await this.ctx.storage.setAlarm(Date.now() + ms); }
  async alarm() { await this.ctx.storage.deleteAll(); }

  /* ---- a room ---- */
  async read(auth, v) {
    const r = this.kv.get("room"); if (!r || !same(r.auth, auth)) return { error: "gone" };
    if (r.moved) return { moved: r.moved }; return r.v === v ? { v } : { v: r.v, data: this.kv.get("data") };
  }
  async write(auth, v, data, moved, w) { // v: the version the sender knows, 0 = new. moved: a device was removed, the others find the new key here, each one only its own. w: the id of this change, sent again if the answer got lost
    const r = this.kv.get("room"); if (r && w && r.w === w && same(r.auth, auth)) return { v: r.v }; if (r ? !same(r.auth, auth) : v !== 0) return { error: "gone" }; if (r?.moved) return { moved: r.moved }; if (r && r.v !== v) return { error: "newer" };
    if (moved) { this.kv.put("room", { auth, v: v + 1, w, moved }); this.kv.delete("data"); } else { this.kv.put("data", data); this.kv.put("room", { auth, v: v + 1, w }); }
    await this.keep(2 * YEAR); return { v: v + 1 };
  }
  async drop(auth) { const r = this.kv.get("room"); if (r && same(r.auth, auth) && !r.moved) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } return {}; }

  /* ---- a window to connect one device: open, asked, done. The first device that gets the key closes it.
     An answer can get lost on the way: the same device may ask again and gets the same answer ---- */
  pair() { const p = this.kv.get("pair"); return p && p.until > Date.now() ? p : null; }
  async open(p) { if (this.pair()) return 0; const until = Date.now() + WINDOW; this.kv.put("pair", { ...p, state: "open", until }); await this.keep(WINDOW); return until; }
  async look(host) { const p = this.pair(); return p && same(p.host, host) ? { state: p.state, until: p.until, ask: p.state === "asked" ? { name: p.name, pub: p.pub } : undefined } : { error: "gone" }; }
  async shut(host) { const p = this.pair(); if (p && same(p.host, host)) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } return {}; }
  async claim(tid, who) { const p = this.pair(); if (!p || !same(p.tid, tid) || p.state === "done" && !same(p.who, who)) return { error: "gone" }; this.kv.put("pair", { ...p, state: "done", who }); return { box: p.box }; }
  async ask(pub, name) { const p = this.pair(); if (p?.id && p.pub === pub) return { id: p.id, until: p.until }; if (!p || p.state === "done") return { error: "gone" }; if (p.state === "asked") return { error: "busy" }; const id = crypto.randomUUID(); this.kv.put("pair", { ...p, state: "asked", id, pub, name }); return { id, until: p.until }; }
  async answer(host, a) { // no: this code is used up, the first device opens a new window
    const p = this.pair(); if (p?.answer && same(p.host, host)) return {}; if (!p || !same(p.host, host) || p.state !== "asked") return { error: "gone" }; this.kv.put("pair", { ...p, state: "done", box: null, answer: a }); return {};
  }
  async result(id) { const p = this.pair(); if (!p || !p.id || !same(p.id, id)) return { error: "gone" }; return p.answer || (p.state === "done" ? { error: "gone" } : { wait: 1 }); }

  /* ---- five wrong codes, then a break ---- */
  async tries() { return this.kv.get("n") || 0; }
  async wrong() { const n = (this.kv.get("n") || 0) + 1; this.kv.put("n", n); await this.keep(15 * MIN); return n; }
}

/* A live duel, "d:<code>". Both connect with a WebSocket. Lobby until both are ready, three seconds, then everybody plays the same questions and hears what the other one has answered.
   m: {quiz, phase: lobby | play | over, round, seed, start, who: [{id, name, ready, on, out, log: [[question, ms, how]], got: [places in the list], ms}], team}. ms: 0 until all questions are answered. team: both solve one round together, got tells the other one what is solved */
const HOW = ["ok", "hint", "no", "late"], LEFT = 3400, whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const right = l => Array.isArray(l) && l.length === 3 && whole(l[0], 5000) && whole(l[1], 1e8) && HOW.includes(l[2]);
export class Match extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  get m() { return this.ctx.storage.kv.get("m"); }
  set m(v) { this.ctx.storage.kv.put("m", v); }
  async stay() { await this.ctx.storage.setAlarm(Date.now() + WINDOW); }
  async alarm() { for (const ws of this.ctx.getWebSockets()) try { ws.close(4000, "over"); } catch {} await this.ctx.storage.deleteAll(); }
  async open(quiz) { if (this.m) return false; this.m = { quiz, phase: "lobby", round: 0, seed: 0, start: 0, who: [] }; await this.stay(); return true; }
  async look(id) { const m = this.m; return !m ? { error: "gone" } : this.seat(m, id) < 0 ? { error: "busy" } : { quiz: m.quiz }; }
  seat(m, id) { // who has left makes room for somebody else, but not during a duel
    const i = m.who.findIndex(p => p.id === id); return i >= 0 ? i : m.who.length < 2 ? m.who.length : m.phase === "play" ? -1 : m.who.findIndex(p => !p.on);
  }
  tell(m) { // each one gets the whole state from the own side. The ids stay here
    const side = p => p && { name: p.name, ready: p.ready, on: p.on, out: p.out, log: p.log, got: p.got || [], ms: p.ms };
    for (const ws of this.ctx.getWebSockets()) {
      const i = m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]); if (i < 0) continue;
      try { ws.send(JSON.stringify({ t: "state", quiz: m.quiz, team: !!m.team, seat: i, phase: m.phase, round: m.round, seed: m.seed, in: Math.max(0, m.start - Date.now()), me: side(m.who[i]), you: side(m.who[1 - i]) })); } catch {}
    }
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get("id"), name = q.get("name").slice(0, 20), m = this.m, i = m ? this.seat(m, id) : -1; if (i < 0) return say({ error: m ? "busy" : "gone" }, 409);
    for (const ws of this.ctx.getWebSockets(id)) try { ws.close(4001, "again"); } catch {}
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server, [id]);
    const old = m.who[i], same = old?.id === id; m.who[i] = same ? { ...old, on: true, name } : { id, name, ready: false, on: true, out: false, log: [], got: [], ms: 0 }; if (!same && m.phase === "over") m.phase = "lobby";
    this.m = m; await this.stay(); this.tell(m); return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, text) {
    let v; try { if (typeof text !== "string" || text.length > 60000) return; v = JSON.parse(text); } catch { return; }
    const m = this.m, i = m ? m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]) : -1; if (i < 0 || !v) return; const p = m.who[i], you = m.who[1 - i], now = m.phase === "play" && v.r === m.round && !p.ms && !p.out;
    if (v.t === "name") { p.name = String(v.v).slice(0, 20); this.m = m; return this.tell(m); }
    if (v.t === "team" && m.phase !== "play") { m.team = !!v.v; for (const w of m.who) w.ready = false; this.m = m; return this.tell(m); }
    if (v.t === "got" && now && m.team && Array.isArray(v.i) && v.i.length <= m.quiz.n && v.i.every(x => whole(x, m.quiz.n - 1))) {
      p.got = [...new Set([...(p.got || []), ...v.i])]; this.m = m; if (you) for (const s of this.ctx.getWebSockets(you.id)) try { s.send(JSON.stringify({ t: "got", r: m.round, i: v.i })); } catch {} return;
    }
    if (v.t === "ready" && m.phase !== "play") {
      p.ready = !!v.v; if (p.ready && you?.ready && you.on) { Object.assign(m, { phase: "play", round: m.round + 1, seed: crypto.getRandomValues(new Uint32Array(1))[0] % 1e9, start: Date.now() + LEFT }); for (const w of m.who) Object.assign(w, { ready: false, out: false, log: [], got: [], ms: 0 }); await this.stay(); }
      this.m = m; return this.tell(m);
    }
    if (v.t === "a" && now && right(v.l) && p.log.length < m.quiz.n && !p.log.some(l => l[0] === v.l[0])) {
      p.log.push(v.l); this.m = m; if (you) for (const s of this.ctx.getWebSockets(you.id)) try { s.send(JSON.stringify({ t: "a", r: m.round, l: v.l })); } catch {} return;
    }
    if (v.t === "log" && now && Array.isArray(v.l) && v.l.length <= m.quiz.n && v.l.length >= p.log.length && v.l.every(right)) { p.log = v.l; if (whole(v.ms, 1e8)) p.ms = v.ms; return this.after(m); } // everything at once: at the end, and when the connection was lost
    if (v.t === "quit") {
      if (m.phase === "play") { p.out = true; return this.after(m); } m.who.splice(i, 1); for (const w of m.who) w.ready = false; if (m.phase === "over") m.phase = "lobby"; this.m = m; this.tell(m); try { ws.close(4002, "bye"); } catch {}
    }
  }
  after(m) { if (m.phase === "play" && m.who.every(p => p.ms || p.out)) m.phase = "over"; this.m = m; this.tell(m); }
  async webSocketClose(ws) { this.gone(ws); try { ws.close(1000, "bye"); } catch {} }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const m = this.m, id = this.ctx.getTags(ws)[0], p = m?.who.find(p => p.id === id); if (!p || !p.on || this.ctx.getWebSockets(id).some(s => s !== ws && s.readyState === 1)) return; p.on = p.ready = false; this.m = m; this.tell(m);
  }
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: HEAD });
    try {
      const url = new URL(req.url), q = url.searchParams, [kind, id, what] = url.pathname.split("/").slice(1), m = req.method, ip = req.headers.get("CF-Connecting-IP") || "local";
      if (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success) return say({ error: "slow" }, 429);
      if (+req.headers.get("Content-Length") > MAX + 9000) return say({ error: "large" }, 413);
      const store = env.LOCAL ? env.STORE : env.STORE.jurisdiction("eu"), at = n => store.get(store.idFromName(n)); // stored in the EU
      const auth = await hash((req.headers.get("Authorization") || "").replace(/^Bearer /, "")), body = m === "PUT" || m === "POST" ? await req.json() : {}, out = r => say(r, r.error ? { gone: 404, newer: 409, busy: 409 }[r.error] || 400 : 200);

      if (kind === "r" && /^[0-9a-f]{32}$/.test(id)) {
        if (m === "GET") return out(await at("r:" + id).read(auth, +q.get("v") || 0));
        if (m === "PUT") {
          const { v, data, moved, w } = body; if (!Number.isInteger(v) || v < 0 || !(moved ? typeof moved === "object" && JSON.stringify(moved).length < 40000 : text(data, MAX))) return say({ error: "bad" }, 400);
          return out(await at("r:" + id).write(auth, v, data, moved, text(w, 40) ? w : ""));
        }
        if (m === "DELETE") return out(await at("r:" + id).drop(auth));
      }
      if (kind === "p" && !id && m === "POST") {
        if (!/^[0-9a-f]{32}$/.test(body.tid) || !text(body.box, 400)) return say({ error: "bad" }, 400);
        for (let i = 0; i < 8; i++) {
          const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"), until = await at("p:" + code).open({ tid: body.tid, box: body.box, host: auth }); if (until) return say({ code, until });
        }
        return say({ error: "full" }, 503);
      }
      if (kind === "p" && /^\d{6}$/.test(id)) {
        const p = at("p:" + id);
        if (m === "GET" && !what) return out(await p.look(auth));
        if (m === "GET" && what === "answer") return out(await p.result(q.get("id") || ""));
        if (m === "DELETE") return out(await p.shut(auth));
        if (m === "POST" && what === "answer") { const { no, pub, box } = body; if (!no && !(text(pub, 200) && text(box, 400))) return say({ error: "bad" }, 400); return out(await p.answer(auth, no ? { no: 1 } : { pub, box })); }
        if (m === "POST" && (what === "ask" || what === "claim")) {
          if (what === "ask" ? !(text(body.pub, 200) && text(body.name, 60)) : !(text(body.tid, 32, 32) && text(body.who, 40))) return say({ error: "bad" }, 400);
          const guard = at("i:" + await hash("learnable " + ip)); if (await guard.tries() >= 5) return say({ error: "wait" }, 429);
          const r = what === "ask" ? await p.ask(body.pub, body.name) : await p.claim(body.tid, body.who); if (r.error === "gone") await guard.wrong(); return out(r);
        }
      }
      if (kind === "d") {
        const duel = n => { const e = env.LOCAL ? env.MATCH : env.MATCH.jurisdiction("eu"); return e.get(e.idFromName("d:" + n)); }, me = q.get("id") || "";
        if (!id && m === "POST") {
          const { page, query, title, what: tags, n, check } = body; if (!/^learnable-[a-z-]{1,60}\.html$/.test(page) || !text(query, 400, 0) || !text(title, 80) || !Array.isArray(tags) || tags.length > 8 || !tags.every(w => text(w, 80)) || !whole(n, 5000) || !n || !text(check, 12)) return say({ error: "bad" }, 400);
          for (let i = 0; i < 8; i++) { const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"); if (await duel(code).open({ page, query, title, what: tags, n, check })) return say({ code }); }
          return say({ error: "full" }, 503);
        }
        if (/^\d{6}$/.test(id) && m === "GET" && /^[\w-]{16,40}$/.test(me)) {
          const guard = at("i:" + await hash("learnable duel " + ip)), name = q.get("name") || ""; if (await guard.tries() >= 10) return say({ error: "wait" }, 429);
          if (what === "ws") return req.headers.get("Upgrade") === "websocket" && text(name, 80, 0) ? duel(id).fetch(`https://duel/?id=${me}&name=${encodeURIComponent(name)}`, { headers: { Upgrade: "websocket" } }) : say({ error: "bad" }, 400);
          const r = await duel(id).look(me); if (r.error === "gone") await guard.wrong(); return out(r);
        }
      }
      return say({ error: "unknown" }, 404);
    } catch (e) { const bad = e instanceof SyntaxError; return say({ error: bad ? "bad" : "broken" }, bad ? 400 : 500); }
  }
};
