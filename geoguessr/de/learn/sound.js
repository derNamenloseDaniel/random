/* made by learn/tools/translate.js from learn/sound.js and learn/tools/de/, do not edit */
/* Sounds and music for every page. The sounds are made here with the Web Audio API, the music comes from files (TRACKS).
     Sound.play("right", {n: streak})   one short sound. The names are in FX below. Never an error: unknown name, no audio or switched off = silence
     Sound.mood("quiz")                 what is done now, one of CHOICE, or "" for silence. It plays what is chosen for it. Normally found out by itself, see auto()
     Sound.html()                       the options (sounds, music for each situation, mute) as html. They work wherever they are put
     Sound.tracks                       the music with its credits
   Both are on at first. Music plays in quizzes, time rush, duels and lessons. Looking around on a map, the start page and the lobby of a party can have it, too, at first they are silent.
   Browsers allow sound only after the first click or key, what comes before is dropped. Another tab in front: silence, only a duel calls (CALLS).
   The other scripts hardly have to know about this one: the part "what happens on the page" listens from outside. Own calls, window.Sound?.play("..."): the countdown (round.js), the lobby (live.js, beside nudge) and the invitation of a friend (friends.js), an emote (live.js)
   All of it to listen to: tools/sounds.html. How it should sound, and why: tools/SOUND.md
   The machine that plays lives in the page that was opened first, so it goes on from page to page (spa.js). A page in the frame has everything else of this file and hands on what is to be heard: ROOM below
   Every call also sends the event "sound" on the document, detail: {name, heard}. The tests listen to it. */
"use strict";
window.Sound = (() => {
  /* ================ the music, all of it free. files: the same piece again and again, the quietest first, one of them is heard at a time. What a file has to be like, and how to add one: tools/SOUND.md
       bpm, bars   how long the loop is. The time comes from here, not from the length of the file
       start       seconds in the file before the loop starts. The file goes on a little after it, too: that hides the seam in every browser
       volume      10 ** ((-21.6 - loudness of the loudest file in LUFS) / 20)
       turns       it does not climb with the round: after so many times round the next file comes, there and back
       title, author, license, source   for the credits ================ */
  const file = (k, n) => Array.from({length:n}, (_, i) => `${k}-${i + 1}.mp3`), CC0 = {author:"Abstraction (Tallbeard Studios)", license:"CC0 1.0", source:"https://tallbeard.itch.io/music-loop-bundle"};
  const TRACKS = {
    nevermiss:{name:"Never Miss", title:"Never Miss", files:file("nevermiss", 3), bpm:140, bars:16, start:.5, volume:.473, ...CC0},
    pulse:{name:"Pulse", title:"Sketchbook 2025-12-11", files:file("pulse", 4), bpm:184, bars:16, start:.5, volume:.462, ...CC0},
    cloak:{name:"Cloak of Darkness", title:"Cloak of Darkness", files:file("cloak", 3), bpm:140, bars:8, start:.5, volume:.501, ...CC0},
    space:{name:"Lost in Space", title:"Lost in Space", files:file("space", 1), bpm:120, bars:24, start:.5, volume:.661, turns:1, ...CC0},
    layers:{name:"Layers", title:"Sketchbook 2024-07-19", files:file("layers", 4), bpm:130, bars:32, start:.5, volume:.531, turns:2, ...CC0},
    drift:{name:"Drift", title:"Sketchbook 2025-12-17", files:file("drift", 2), bpm:115, bars:16, start:.5, volume:.543, turns:3, ...CC0}
  };
  const GAME = ["nevermiss", "pulse", "cloak"], CHOICE = {quiz:GAME, rush:GAME, duel:GAME, learn:["space"], explore:["layers", "drift"], home:["layers", "drift", "space"], lobby:["layers", "drift", "space", ...GAME]}; // what can be chosen for each situation, or "": silence
  const KEY = "learn.sound", FIRST = {fx:60, music:35, on:true, mute:false, quiz:"pulse", rush:"nevermiss", duel:"cloak", learn:"space", explore:"", home:"", lobby:""}, AC = window.AudioContext || window.webkitAudioContext; // fx, music: volumes in percent, on: effects
  function read() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} o = o && typeof o === "object" ? o : {}; if (o.tune === false) o = {quiz:"", rush:"", duel:"", ...o}; if (o.calm === false) o = {learn:"", ...o}; /* saved when there were two switches: off stays off */ o = {...FIRST, ...o}; delete o.tune; delete o.calm;
    for (const k of ["fx", "music"]) o[k] = Math.max(5, Math.min(100, +o[k] || FIRST[k])); for (const m in CHOICE) if (o[m] !== "" && !CHOICE[m].includes(o[m])) o[m] = FIRST[m]; return o;
  }
  let S = read(); const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), loud = v => (v / 100) ** 1.6; // Math.random, not chance(): that one belongs to the duels

  /* ================ instruments. A desk is where sounds go in: dry, or with some room around them ================ */
  function room(c) { // the echo of a large soft room: noise that fades and gets darker
    const n = c.sampleRate * 2.4 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .35 * (1 - t) ** 2 + .03; y += k * (Math.random() * 2 - 1 - y); d[i] = y * (1 - t) ** 3.2 * Math.min(1, i / 400); } } return b;
  }
  function desk(c, to) { const dry = c.createGain(), wet = c.createGain(), rev = c.createConvolver(); rev.buffer = room(c); dry.connect(to); wet.connect(rev); rev.connect(to); return {c, dry, wet}; }
  function strip(b, wet, pan = 0) { // one way in, for one note
    const c = b.c, g = c.createGain(); let e = g; if (pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = pan; g.connect(e); } e.connect(b.dry); if (wet) { const s = c.createGain(); s.gain.value = wet; e.connect(s); s.connect(b.wet); } return g;
  }
  function osc(c, to, type, f, t, end, tune = 0) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = tune; o.connect(to); o.start(t); o.stop(end); return o; }
  function ping(b, t, m, {v = .25, d = .5, wet = .2, soft = .005, over = [[2, .22], [3.98, .06]], pan = 0} = {}) { // a soft bell or marimba: the overtones are gone first
    const c = b.c, to = strip(b, wet, pan); for (const [k, a] of [[1, 1], ...over]) { const f = hz(m) * k, g = c.createGain(), len = d / Math.sqrt(k); if (f > 9000) continue; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + soft); g.gain.exponentialRampToValueAtTime(1e-4, t + soft + len); g.connect(to); osc(c, g, "sine", f, t, t + soft + len + .02); }
  }
  const wood = (b, t, m, v = .2) => ping(b, t, m, {v, d:.09, wet:.08, soft:.002, over:[[2.76, .25]]});
  function pop(b, t, f, to, d, v) { const c = b.c, g = strip(b, .06), o = osc(c, g, "sine", f, t, t + d + .05); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + d + .04); }
  const curtain = (c, q) => { const l = c.createBiquadFilter(); l.type = "lowpass"; l.Q.value = q; try { l.frequency.automationRate = l.Q.automationRate = l.gain.automationRate = l.detune.automationRate = "k-rate"; } catch {} return l; }; // k-rate: less work for the processor
  function mellow(b, t, m, {v = .2, d = .4, cut = 900, wet = .15, pan = 0, type = "triangle"} = {}) { // a plucked string behind a curtain
    const c = b.c, g = strip(b, wet, pan), l = curtain(c, .4); l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + d); l.connect(g); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + d); osc(c, l, type, hz(m), t, t + d + .02);
  }
  let hiss = null; function brush(b, t, v, f = 5200) { const c = b.c; if (hiss?.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate / 5 | 0, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), l = c.createBiquadFilter(), g = strip(b, .1); s.buffer = hiss; l.type = "bandpass"; l.frequency.value = f; l.Q.value = .8; s.connect(l); l.connect(g); g.gain.value = 0; /* else the first sample is at full volume */ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(1e-4, t + .08); s.start(t); s.stop(t + .1); }

  /* ================ the effects. All in C major without half steps, so they fit each other and the music. t: when, o: what the caller says ================ */
  const FIVE = [0, 2, 4, 7, 9], five = i => 72 + 12 * Math.floor(i / 5) + FIVE[(i % 5 + 5) % 5], row = (b, t, l, gap, o) => l.forEach((m, i) => ping(b, t + i * gap, m, o)), chord = (b, t, l, o) => l.forEach((m, i) => ping(b, t + i * .012, m, {...o, pan:(i / (l.length - 1) - .5) * .6}));
  const ding = (b, t, m, v, d) => ping(b, t, m, {v, d, wet:.4, soft:.004, over:[[2, .4], [2.99, .22], [4.2, .1]]}); // a bell with some metal in it
  const FX = {
    right(b, t, {n = 1} = {}) { const i = Math.min(Math.max(n, 1), 8) - 1; ping(b, t, five(i), {v:.17, d:.22}); ping(b, t + .07, five(i + 2), {v:.22, d:.45}); }, // one step higher with every right answer in a row
    helped(b, t) { ping(b, t, 72, {v:.16, d:.35}); }, // right, but after a hint
    next(b, t) { ping(b, t, 67, {v:.12, d:.28}); }, // the right place was clicked after a miss
    combo(b, t, {n = 3} = {}) { const i = Math.min(4, n < 5 ? 0 : n < 10 ? 1 : n < 20 ? 2 : 3); row(b, t, [0, 1, 2, 4, 5].map(k => five(k + i)), .055, {v:.17, d:.4, wet:.3}); ping(b, t + .3, five(i + 7), {v:.09, d:.9, wet:.6}); },
    wrong(b, t, {soft} = {}) { const v = soft ? .14 : .26; mellow(b, t, 57, {v, d:.2, cut:700}); if (!soft) mellow(b, t + .11, 52, {v, d:.34, cut:600}); },
    show(b, t) { ping(b, t, 69, {v:.12, d:.3}); ping(b, t + .1, 64, {v:.12, d:.4}); }, // "Show me"
    late(b, t) { [64, 60, 57].forEach((m, i) => mellow(b, t + i * .1, m, {v:.24, d:.26, cut:800})); },
    hint(b, t) { ping(b, t, 79, {v:.09, d:.7, wet:.5, soft:.02}); ping(b, t + .13, 84, {v:.09, d:.9, wet:.5, soft:.02}); },
    tick(b, t, {left = 1} = {}) { wood(b, t, 79 + 5 * Math.max(0, 3 - left), left > 4 ? .06 : left > 3 ? .09 : .13); }, // time rush: the last seconds, they build up
    count(b, t) { ping(b, t, 72, {v:.24, d:.2}); wood(b, t, 60, .12); }, go(b, t) { chord(b, t, [72, 79, 84], {v:.15, d:.7, wet:.3}); },
    start(b, t) { ping(b, t, 67, {v:.13, d:.25}); ping(b, t + .09, 74, {v:.15, d:.45}); },
    end(b, t) { row(b, t, [64, 67, 72], .11, {v:.17, d:.6, wet:.3}); },
    perfect(b, t) { row(b, t, [60, 67, 72, 76, 79], .075, {v:.17, d:.5, wet:.3}); chord(b, t + .42, [72, 76, 79, 84], {v:.12, d:1.7, wet:.5}); },
    star(b, t, {n = 1} = {}) { row(b, t, [76, 79, 84].slice(0, n), .17, {v:.14, d:.5, wet:.35}); },
    points(b, t) { row(b, t, [84, 88, 84, 91], .065, {v:.075, d:.28, wet:.25}); },
    milestone(b, t) { row(b, t, [67, 72, 76], .1, {v:.17, d:.35}); chord(b, t + .32, [67, 72, 76, 84], {v:.13, d:1.6, wet:.5}); },
    toss(b, t, {soft} = {}) { const v = soft ? .5 : 1; brush(b, t, .09 * v, 1500); pop(b, t, 300, 620, .09, .05 * v); }, splat(b, t, {soft} = {}) { const v = soft ? .5 : 1; brush(b, t, .2 * v, 900); pop(b, t, 260, 110, .07, .16 * v); }, // a snowball flies and lands
    chat(b, t) { pop(b, t, 520, 760, .05, .17); pop(b, t + .085, 640, 980, .05, .14); }, emote(b, t, {many = 0} = {}) { const f = rnd(380, 560), v = 1 / (1 + many * .7); pop(b, t, f, f * 1.8, .08, .17 * v); }, like(b, t) { pop(b, t, 560, 1150, .07, .14); ping(b, t + .09, 88, {v:.07, d:.5, wet:.4}); },
    join(b, t) { row(b, t, [67, 72, 76], .1, {v:.2, d:.45, wet:.3}); }, ready(b, t) { ping(b, t, 72, {v:.16, d:.2}); ping(b, t + .08, 79, {v:.18, d:.4}); }, taken(b, t) { row(b, t, [72, 76, 84], .08, {v:.13, d:.4, wet:.3}); }, declined(b, t) { [64, 60].forEach((m, i) => mellow(b, t + i * .11, m, {v:.14, d:.2, cut:700})); }, knock(b, t) { [0, .16].forEach(k => { wood(b, t + k, 57, .34); wood(b, t + k, 69, .1); }); },
    match(b, t) { row(b, t, [60, 67, 72, 79], .1, {v:.24, d:.5, wet:.3}); }, invite(b, t) { [0, .62].forEach(k => row(b, t + k, [76, 72, 79], .11, {v:.2, d:.6, wet:.35})); }, // invite: for invitations that come later
    won(b, t) { [67, 67, 72].forEach((m, i) => ping(b, t + [0, .12, .24][i], m, {v:.2, d:.3})); chord(b, t + .42, [72, 76, 79, 84], {v:.14, d:1.8, wet:.5}); row(b, t + .6, [84, 88, 91], .09, {v:.06, d:.7, wet:.6}); ding(b, t + .42, 72, .05, 2.8); }, // over it a bell that rings on
    rival(b, t) { [0, .2].forEach(k => ding(b, t + k, 79, .1, 1.3)); }, // the other one of a duel has finished, I have not
    lost(b, t) { [72, 69, 67].forEach((m, i) => mellow(b, t + i * .16, m, {v:.2, d:.4, cut:1300, wet:.3})); [60, 64].forEach(m => mellow(b, t + .5, m, {v:.17, d:1.1, cut:1000, wet:.4})); },
    page(b, t) { brush(b, t, .05, 2600); ping(b, t + .015, 60, {v:.05, d:.12}); }, tap(b, t) { ping(b, t, 72, {v:.06, d:.1, wet:.1}); }
  };
  const CALLS = ["match", "invite", "join", "knock"]; // also heard while another tab is in front

  /* ================ one piece of music. clip(i): its file number i, decoded, or null as long as it is not there. keep(i): the others are not needed any more.
     run(from, until, step) starts the next time round. Another file comes in at the start of a bar, in step with the one before, and takes one bar. Without a step it only goes on ================ */
  let step = 0, pin = null; // 0 to 3: how far the round is, see heat(). pin: tools/sounds.html holds it
  function record(b, o, clip, keep) {
    const c = b.c, bar = 240 / o.bpm, len = bar * o.bars, lap = .012, n = o.files.length, out = c.createGain(), all = new Set(), nth = k => o.turns ? 0 : Math.round(k * (n - 1) / 3); out.gain.value = o.volume; out.connect(b.dry);
    let t0 = null, next = 0, laps = [], on = null, since = 0, busy = 0, way = 1; const voice = (i, buf, v) => { const g = c.createGain(); g.gain.value = v; g.connect(out); return {i, buf, g, all:new Set()}; };
    function sound(v, p, t) { // one time round, which began at p, from t on
      const s = c.createBufferSource(), g = c.createGain(), end = p + len; s.buffer = v.buf; s.connect(g); g.connect(v.g); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + lap); g.gain.setValueAtTime(1, end); g.gain.linearRampToValueAtTime(0, end + lap);
      s.start(t, o.start + t - p, end - t + lap); for (const l of [all, v.all]) l.add(s); s.onended = () => { all.delete(s); v.all.delete(s); g.disconnect(); if (v !== on && !v.all.size) v.g.disconnect(); };
    }
    const rounds = (now, until) => { while (next < until) { const t = Math.max(now, next); if (next + len - t > .1) { laps.push(next); sound(on, next, t); } next += len; } }; // the page was busy: it comes in at the right place
    return {load(k) { clip(nth(k)); }, get at() { return t0; }, get i() { return on ? on.i : -1; }, stop() { for (const s of all) try { s.stop(); } catch {} all.clear(); }, run(now, until, k) {
      const go = k !== undefined; if (!on) { const i = nth(k), buf = go && clip(i); if (!buf) return; on = voice(i, buf, 1); t0 = next = since = now; } rounds(now, until); laps = laps.filter(p => p + len > now); if (!go || now < busy || n < 2) return;
      let i = o.turns ? on.i : nth(k); if (o.turns && now > since + (o.turns - .5) * len) { if (!o.files[i + way]) way = -way; i += way; } const buf = i !== on.i && clip(i); if (!buf) return; // the next file is loaded only now
      const unit = o.turns ? len : bar, at = t0 + Math.ceil((now - t0) / unit - 1e-6) * unit, end = at + bar, was = on; rounds(now, at + .01); on = voice(i, buf, 0); for (const p of laps) if (p + len > at + .01) sound(on, p, Math.max(p, at));
      for (const [v, x, y] of [[on, 0, 1], [was, 1, 0]]) { v.g.gain.setValueAtTime(x, at); v.g.gain.linearRampToValueAtTime(y, end); } for (const s of was.all) s.stop(end + .05); busy = end; since = at; if (o.turns) keep?.(i);
    }};
  }

  /* ================ the machine. ROOM: the one of the shell, if this page is in its frame. guest: the page in the frame, {S, mood, heat(), lead()}, as soon as it is ready ================ */
  const ROOM = window.SPA?.host?.Sound?.room, sys = window.SPA?.own || window, me = {of:window, get S() { return S; }, get mood() { return mood; }, heat:() => heat(q()), lead:() => !!q()?.lead}; let guest = null;
  function hand(g) { if (!g) return; guest = g; S = {...g.S}; if (g.mood !== mood) { mood = g.mood; trial = null; } }
  const tried = () => ROOM ? ROOM.trial : trial?.name;
  let ctx = null, fx = null, fxOut = null, tuneOut = null, scenes = [], mood = "", trial = null, back = null, pump = 0, last = {}, off = 0, away = false, dead = false, eyes = 0, born = 0; const asleep = () => document.hidden; // trial: a short listen, {name, s: seconds}
  const track = () => trial?.name || S[mood] || "", quiet = () => S.mute || !S.on && !Object.keys(CHOICE).some(m => S[m]), playing = () => !!track() && !S.mute && !asleep(), to = (p, v, s) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, s); };
  function build() {
    const c = ctx = new AC(); born = performance.now(); c.onstatechange = () => { if (c !== ctx || c.state !== "running") return; level(); if (!asleep()) { nap(); trust(); } }; /* an iPhone starts it again by itself, too, and resume() does not always answer */ const lid = ctx.createDynamicsCompressor(); lid.threshold.value = -12; lid.ratio.value = 8; lid.attack.value = .004; lid.release.value = .2; lid.connect(ctx.destination); // many sounds at once stay soft
    fxOut = ctx.createGain(); tuneOut = ctx.createGain(); back = ctx.createGain(); back.connect(tuneOut); fxOut.connect(lid); tuneOut.connect(lid); fxOut.gain.value = S.on && !S.mute ? 1.5 * loud(S.fx) : 0; tuneOut.gain.value = 0; fx = desk(ctx, fxOut);
  }
  /* After another app was in front, an iPhone may leave a machine that does not start any more, or one that says "running" and stands still. So its clock is looked at. If it stands, the next click makes a new one. One that only starts late is looked at again when it runs. Quick clicks do not put the look off, and there is at most one new machine in two seconds: during a call none of them starts */
  function trust() { if (!away || !ctx || eyes) return; const c = ctx, t = c.currentTime; eyes = sys.setTimeout(() => { eyes = 0; if (c !== ctx || asleep() || quiet()) return; if (c.state === "running" && c.currentTime > t) { away = dead = false; level(); } else dead = true; }, 700); }
  function renew() { const c = ctx; dead = false; clearTimeout(eyes); eyes = 0; clearInterval(pump); pump = 0; for (const s of scenes) try { over(s); } catch {} scenes = []; kept.l.forEach((k, i) => { if (!k.buf) delete kept.l[i]; }); ctx = null; c.onstatechange = null; c.close().catch(() => {}); }
  const free = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : true; // the browser says when sound is allowed
  function wake(g) { // with every click and key until it runs. Without anything to hear there is no machine at all
    if (ROOM) return ROOM.wake(me); hand(g); if (!AC || quiet() || !free()) return; try { if (dead && ctx && performance.now() - born > 2000) renew(); if (!ctx) { if (navigator.audioSession) try { navigator.audioSession.type = "ambient"; } catch {} /* on an iPhone: own music goes on */ build(); } if (ctx.state !== "running" && !asleep()) ctx.resume().then(() => { level(); nap(); }, () => {}); else level(); trust(); } catch { ctx = null; }
  }
  function level(g) { // volumes, and whether there is music
    if (ROOM) return ROOM.level(me); hand(g); if (!playing()) trial = null; if (!ctx) return; to(fxOut.gain, S.on && !S.mute ? 1.5 * loud(S.fx) : 0, .02); to(tuneOut.gain, playing() ? loud(S.music) : 0, playing() ? .3 : S.mute || asleep() ? .05 : .5);
    if (playing() && ctx.state === "running") { if (scenes.at(-1)?.name !== track()) scene(); pump ||= sys.setInterval(run, 400); run(); } else if (pump) { clearInterval(pump); pump = 0; if (!asleep()) { const k = S.mute ? .1 : .5; for (const s of scenes) { fade(s, k); sys.setTimeout(over, k * 6000, s); } scenes = []; nap(); } }
  }
  const over = s => { s.out.disconnect(); s.score.stop(); };
  function run() {
    const n = ctx.currentTime, r = guest || me, s = scenes.at(-1); step = pin ?? r.heat(); if (trial && s?.score.at && n > s.score.at + trial.s) { trial = null; return level(); }
    scenes = scenes.filter(s => { if (s.end && n > s.end + 3) { over(s); return false; } const k = trial ? pin ?? 2 : step; if (!s.end && !trial && r.lead() && s.score.at === null) s.score.load(k); /* it starts when the countdown is over */ else if ((!s.end || n < s.end) && n + .2 > s.from) s.score.run(Math.max(s.from, n) + .05, n + 1.6, s.end ? undefined : k); return true; });
  }
  const fade = (s, k) => { const n = ctx.currentTime, g = s.out.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(n); else g.cancelScheduledValues(n); g.setTargetAtTime(0, n, k); };
  /* only here something is loaded: one file, when it is needed. Only the piece that plays is kept, a minute of music takes 21 MB once it is decoded. A file that cannot be had is silence */
  const HERE = (document.currentScript?.src || location.href).replace(/\/\w\w\/learn\//, "/learn/"); let kept = {name:"", l:[]}; // the German pages use the same files
  function load(o, i) {
    const k = {buf:null, gone:false}; (async () => { const u = new URL(o.files[i], new URL("music/", HERE)); if (u.protocol === "file:") throw 0; /* a browser does not read a file for a page that is one */ const a = await sys.fetch(u); if (!a.ok) throw 0; const b = await ctx.decodeAudioData(await a.arrayBuffer()); if (b.duration < 240 / o.bpm * o.bars + o.start) throw 0; return b; })().then(b => { k.buf = b; if (pump) run(); }, () => { k.gone = true; }); return k;
  }
  function scene() { // the music of now comes in, the one before goes out
    const n = ctx.currentTime, more = scenes.length > 0, name = track(), o = TRACKS[name], out = ctx.createGain(); for (const s of scenes) if (!s.end) { s.end = n + 2; fade(s, .45); } // two pieces at once do not fit: the new one starts when the old one is nearly gone
    if (kept.name !== name) kept = {name, l:[]}; const {l} = kept; l.forEach((k, i) => { if (k.gone) delete l[i]; }); /* another try */ out.connect(back); scenes.push({name, out, end:0, from:more ? n + 1.3 : n, score:record({c:ctx, dry:out}, o, i => (l[i] ||= load(o, i)).buf, i => l.forEach((k, j) => { if (j !== i) delete l[j]; }))});
  }
  function listen(name, s = 9, g = null) { if (ROOM) return ROOM.listen(name, s, me); hand(g); trial = Object.hasOwn(TRACKS, name) && name !== S[mood] ? {name, s} : null; wake(); if (ctx) level(); } // what plays anyway needs no trial
  const LOUDER = {count:1, go:.8, combo:.8, perfect:2.2, milestone:2, end:1.2, won:3, lost:2, match:1, rival:1.4}; // the music steps back for them, for so many seconds
  function stepBack(s, wait = 0) { if (!pump) return; const n = ctx.currentTime + wait, g = back.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(n); else g.cancelScheduledValues(n); g.setTargetAtTime(.35, n, .06); g.setTargetAtTime(1, n + s, .5); }
  function play(name, o = {}) {
    if (ROOM) { const heard = ROOM.play(name, o); if (heard !== undefined) document.dispatchEvent(new CustomEvent("sound", {detail:{name, heard, ...o}})); return heard; }
    const f = Object.hasOwn(FX, name) && FX[name], now = performance.now(), call = asleep() && CALLS.includes(name); let heard = false; if (!f || now - (last[name] ?? -1e4) < 45) return; last[name] = now;
    if (ctx && S.on && !S.mute && (!asleep() || call)) { heard = true; const go = () => { try { f(fx, ctx.currentTime + .01 + (o.in || 0), o); if (LOUDER[name]) stepBack(LOUDER[name], o.in); } catch {} }; if (ctx.state === "running") go(); else ctx.resume().then(go, () => {}); nap(asleep() ? 2600 : undefined); }
    document.dispatchEvent(new CustomEvent("sound", {detail:{name, heard, ...o}})); return heard;
  }
  const rest = () => { if (asleep() || !pump) ctx?.suspend().catch(() => {}); }, nap = (ms = 2e4) => { clearTimeout(off); off = sys.setTimeout(rest, ms); }; // nothing to hear for a while: the machine stops. The next click starts it again before its sound comes
  function setMood(m) { if (m === mood || m && !Object.hasOwn(CHOICE, m)) return; mood = m; trial = null; document.dispatchEvent(new CustomEvent("mood", {detail:m})); level(); }
  sys.addEventListener("visibilitychange", () => { clearTimeout(off); if (!ctx) return; level(); if (asleep()) { away = true; nap(300); } else wake(); }, true);
  for (const k of ["pointerdown", "pointerup", "click", "keydown"]) addEventListener(k, () => { if (!ctx || ctx.state !== "running" || dead || playing() && !pump) wake(); }, {capture:true, passive:true});

  /* ================ the options: at the speaker with the zoom buttons of the map ================ */
  const icon = no => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.800v4.400h2.800L9.500 15.500v-11L5.800 7.800z" fill="currentColor"/>${no ? '<path d="M12.800 7.800l4.400 4.400M17.200 7.800l-4.400 4.400"/>' : '<path d="M12.300 7.500a3.600 3.600 0 0 1 0 5M14.600 5.200a6.800 6.800 0 0 1 0 9.600"/>'}</svg>`;
  const WHERE = [["quiz", "im Quiz"], ["rush", "im Time Rush"], ["duel", "im Duell"], ["learn", "beim Lernen"], ["explore", "auf der Karte"], ["home", "auf der Startseite"], ["lobby", "in der Lobby"]], pick = ([m, t]) => `<span class="ck">${t}</span><select data-snd="${m}" aria-label="Song ${t}">${[["", "Keine Musik"], ...CHOICE[m].map(k => [k, "♪ " + TRACKS[k].name])].map(([k, n]) => `<option value="${k}"${S[m] === k ? " selected" : ""}>${n}</option>`).join("")}</select><button type="button" class="hear" data-hear="${m}" aria-label="Anhören" title="Anhören"${S[m] ? "" : " disabled"}>▶</button>`;
  const html = () => `<div class="snd${S.mute ? " off" : ""}" role="group" aria-label="Ton"><label class="ck"><input type="checkbox" data-snd="on"${S.on ? " checked" : ""}> Töne</label><input type="range" min="5" max="100" step="5" data-snd="fx" value="${S.fx}" aria-label="Lautstärke der Töne"><span class="ck">Musik</span><input type="range" min="5" max="100" step="5" data-snd="music" value="${S.music}" aria-label="Lautstärke der Musik"><p class="tunes">Welcher Song läuft …</p>${WHERE.map(pick).join("")}<button type="button" class="mute" data-snd="mute" aria-pressed="${quiet()}" aria-label="Stumm" title="Stumm (M)">${icon(quiet())}</button></div>`;
  function paint() {
    for (const e of document.querySelectorAll("[data-snd]")) { const k = e.dataset.snd; if (k === "mute") { const no = quiet(); if (e.dataset.no !== String(no)) { e.dataset.no = no; e.innerHTML = icon(no); } e.setAttribute("aria-pressed", no); } else if (e.type === "checkbox") e.checked = S[k]; else if (e.value !== String(S[k])) e.value = S[k]; }
    for (const e of document.querySelectorAll("[data-hear]")) e.disabled = !S[e.dataset.hear];
    for (const e of document.querySelectorAll(".snd")) e.classList.toggle("off", S.mute);
    mark();
  }
  let ear = ""; // the row whose song is tried
  function mark() { // in the menu: the place where I am, and the song that is heard right now. On the start page without a song of its own these are two rows
    const l = document.querySelectorAll(".snd [data-hear]"); if (!l.length) return; const n = (ROOM || shared).now(), m = at(q()), on = n.heard && !quiet() ? n.trial ? ear : n.mood : "";
    for (const b of l) { const k = b.dataset.hear, s = b.previousElementSibling, t = s.previousElementSibling, here = k === m, plays = k === on && !!S[k]; if (t.classList.contains("here") !== here) { t.classList.toggle("here", here); t.title = here ? "Du bist hier" : ""; } if (b.classList.contains("plays") !== plays) { for (const e of [s, b]) e.classList.toggle("plays", plays); s.title = plays ? "Läuft gerade" : ""; } }
  }
  function set(o) { S = {...S, ...o}; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} paint(); if ("home" in o) auto(); if (quiet()) level(); else wake(); }
  function mute(v = !quiet()) { set(v ? {mute:true} : {mute:false, ...(S.on || Object.keys(CHOICE).some(m => S[m]) ? {} : {on:true})}); if (!v) play("ready"); }
  addEventListener("storage", e => { if (e.key === KEY) { S = read(); paint(); level(); } }); // changed in another tab
  /* caught before anybody else: the profile takes every change for a new picture, and the arrow keys answer some quizzes */
  const own = e => e.target.closest?.("[data-snd]");
  addEventListener("input", e => { const i = own(e), k = i?.dataset.snd; if (!i) return; e.stopPropagation(); if (i.type === "range") set({[k]:+i.value, ...(k === "fx" ? {on:true} : {}), mute:false}); }, true);
  addEventListener("change", e => { const i = own(e), k = i?.dataset.snd; if (!i) return; e.stopPropagation(); if (i.type === "checkbox") set({[k]:i.checked, ...(i.checked ? {mute:false} : {})}); if (k === "fx" || k === "on" && i.checked) play("right");
    if (k in CHOICE) { ear = k; set({[k]:i.value, ...(i.value ? {mute:false} : {})}); listen(i.value); mark(); } if (k === "music" && !playing()) listen(Object.keys(CHOICE).map(m => S[m]).find(Boolean)); }, true); // a short listen
  document.addEventListener("click", e => { const h = e.target.closest?.("[data-hear]"); if (h) { ear = h.dataset.hear; const n = S[ear]; if (S.mute) set({mute:false}); if (tried() === n) { trial = null; ROOM ? ROOM.hush() : level(); } else listen(n); return; } const b = own(e); if (b?.dataset.snd === "mute" && !b.closest("#snd>button")) mute(); });
  addEventListener("keydown", e => {
    if (own(e)?.type === "range" && /^(Arrow|Page|Home|End)/.test(e.key) || own(e)?.matches("select") && e.key !== "Escape") return e.stopPropagation();
    if (e.key.toLowerCase() !== "m" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("select,textarea,[contenteditable],input:not([type=checkbox],[type=radio],[type=range])")) return; mute();
  }, true);
  let place = () => {}; const busy = () => document.body.matches(".quiz,.teach,.watching");
  function corner() { // on the map at the top left, on phones with the zoom buttons. A lesson in a window over the map: it shows through at the same place, on phones it is in the window. The mouse: pointing at it shows the options, a click mutes. A finger: a tap shows the options, during a quiz, a lesson and a duel it mutes, and holding it shows them
    const small = matchMedia("(max-width:820px)"), stage = document.querySelector("#stage"), home = () => stage ? small.matches && document.querySelector("#zoom") || stage : small.matches && document.querySelector("body>.foot") || document.body, box = document.createElement("div"); box.id = "snd"; if (!stage) box.className = "left"; box.innerHTML = `<button type="button" data-snd="mute" aria-label="Stumm" aria-keyshortcuts="M">${icon(quiet())}</button><div class="sndcard" hidden>${html()}</div>`;
    const [b, card] = box.children; let wait = 0, by = "", keyed = false, held = 0; const open = v => { clearTimeout(wait); card.style.translate = ""; card.hidden = !v; mark(); if (!v) { keyed = false; return; } const r = card.getBoundingClientRect(); card.style.translate = Math.max(0, 8 - r.left) + Math.min(0, document.documentElement.clientWidth - 8 - r.right) + "px " + (stage && !small.matches ? Math.min(0, innerHeight - 8 - r.bottom) : 0) + "px"; /* never past the edge */ }, soon = (v, ms) => { clearTimeout(wait); wait = setTimeout(open, ms, v); }, chooses = () => card.contains(document.activeElement) && document.activeElement.matches("select"); // its list lies outside of the card
    place = () => { const mid = document.body.classList.contains("teach") && document.querySelector("#teach.mid:not([hidden])"), l = mid && small.matches && mid.querySelector(".tfoot #tb"), to = l ? l.parentNode : mid ? document.body : home(), r = mid && !l && stage.getBoundingClientRect(); box.classList.toggle("mid", !!r); box.style.cssText = r ? `left:${r.left + 14}px;top:${r.top + 14}px` : ""; if (box.parentNode === to) return; card.hidden = true; l ? l.after(box) : to.append(box); }; place(); window.mapButtons?.(); small.addEventListener("change", place);
    box.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") soon(true, 120); }); box.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !keyed && !chooses()) soon(false, 260); });
    b.addEventListener("pointerdown", e => { by = e.pointerType; clearTimeout(held); held = by === "touch" ? setTimeout(() => { held = -1; open(true); }, 450) : 0; }); for (const k of ["pointerup", "pointercancel"]) b.addEventListener(k, () => { if (held > 0) clearTimeout(held); }); b.addEventListener("contextmenu", e => { if (by === "touch") e.preventDefault(); });
    b.onclick = e => { if (held === -1) held = 0; else if (by === "touch" && e.detail && !busy()) open(card.hidden); else mute(); by = ""; }; b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { keyed = true; open(true); } }); box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget) && !box.matches(":hover")) open(false); });
    addEventListener("pointerdown", e => { if (!card.hidden && !box.contains(e.target)) open(false); }, true); box.addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden) { e.stopPropagation(); b.focus(); open(false); } }); paint();
  }

  /* ================ what happens on the page. From outside: the functions of the other scripts are wrapped, a few places are watched ================ */
  const $ = s => document.querySelector(s), q = () => { try { return Q; } catch { return null; } }, test = () => { try { return lesson?.test; } catch { return null; } }; // both engines have a Q and a lesson
  function around(o, how) { for (const k in how) { const f = o?.[k], [before, after] = how[k]; if (typeof f === "function") o[k] = Object.assign(function (...a) { let was; try { was = before(...a); } catch {} const r = f.apply(this, a); try { after(was, ...a); } catch {} return r; }, f); /* what hangs on it stays, such as lessonEnd.close */ } } // {name: [before, after]}. after gets what before has returned
  /* how far the music climbs, 0 to 3: one for each quarter of the round, by what I have solved or the other one has done, whoever is further. The clock does not count: a long quiz was at the last part after 3 minutes. One more when the time of a question runs out, but the last part belongs to the last quarter */
  function heat(r) {
    if (pin !== null) return pin; if (!r || r.over || !r.keys?.length) return 0; const n = r.keys.length, now = window.Round?.held || performance.now(), v = r.rival, theirs = v?.live && !v.team ? v.ms ? 1 : v.log.length / n : 0;
    const left = r.rush >= 8 && r.at0 && !r.lead && !r.reveal ? r.rush - (now - r.at0) / 1000 : 1e3; const part = Math.min(3, Math.floor(4 * Math.max(r.solved.size / n, theirs))); return part < 2 && left < Math.max(4, r.rush * .4) ? part + 1 : part;
  }
  let done = null; const bell = r => { const v = r?.rival; if (v?.live && !v.team && v.ms && !r.over && done !== v) { done = v; play("rival"); } };
  let stay = ""; // the start page without a song of its own: what was playing when it opened goes on, it never begins there
  const at = r => { const c = document.body.classList; return c.contains("watching") ? "duel" : r && !r.over ? r.rival ? "duel" : r.rush ? "rush" : "quiz" : c.contains("teach") ? "learn" : $("#duel.lobby") ? "lobby" : window.begin ? "explore" : "home"; }; // a result lies on or beside the map, also after a duel: the music of the map
  const auto = () => { const r = q(), m = at(r); step = heat(r); bell(r); setMood(m === "home" && !S.home ? stay : m); place(); };
  const right = n => play(n === 3 || n === 5 || n >= 10 && n % 10 === 0 ? "combo" : "right", {n});
  const verdict = () => { const v = $("#hud .versus"); return !v || v.querySelector("[data-w=go]") || v.parentNode.querySelector("[data-w=go]") ? "" : v.classList.contains("win") ? "won" : v.classList.contains("loss") ? "lost" : "end"; }; // of a duel. "": none, or the other one still plays
  const extra = at => { if ($(".mark-new")) play("milestone", {in:at}); else if ($("#hud .gain,#lend .gain")) play("points", {in:at}); };
  function rounds() {
    around(window, {answer:[() => { const r = q(); return {r, streak:r.streak, open:r.reveal, helped:r.hinted}; }, (w, k) => {
      const r = w.r; if (r.streak > w.streak) w.helped ? play("helped") : right(r.streak); else if (!w.open && r.reveal) play(r.late ? "late" : k ? "wrong" : "show"); else if (w.open && !r.reveal) play("next"); else if (w.open && k) play("wrong", {soft:true}); }]});
    around(window, {hint:[() => { const r = q(); return [r?.hinted, r?.hints?.length].join(); }, w => { const r = q(); if ([r?.hinted, r?.hints?.length].join() !== w) play("hint"); }]});
    around(window, {begin:[() => q(), w => { const r = q(); if (r && r !== w && !r.over && !r.lead && !r.rival?.live) play("start"); /* else the countdown has said it, see Round.count */ auto(); }]});
    around(window, {finish:[() => q(), r => { const v = verdict(), all = !r.missed.size; play(v && v !== "end" ? v : all ? "perfect" : "end", {in:.35}); extra(all || v ? 1.7 : 1.05); auto(); }]});
    around(window.Duel, {redo:[verdict, was => { const v = verdict(); if (v && v !== was) play(v); }]}); // the other one has finished, too
    let clock = []; around(window.Round, {ask:[() => {}, (w, r) => { // the last seconds of a question
      clock.forEach(clearTimeout); clock = []; if (!r.rush || r.lead) return; /* after the countdown it asks again */ const n = r.log.length, end = r.at0 + r.rush * 1000 - performance.now(); for (const left of [5, 4, 3, 2, 1]) if (left <= r.rush * .45) clock.push(setTimeout(() => { if (q() === r && !r.over && !r.reveal && !window.Round?.held && r.log.length === n && !asleep()) play("tick", {left}); }, end - left * 1000)); }]});
    around(window.Round, {stop:[() => {}, () => { clock.forEach(clearTimeout); }]});
    around(window, {plusOne:[() => {}, (w, e, at) => { if (at === "end") { const n = test()?.streak; n ? right(n) : play("next"); } }]}); // the exercises of a lesson
    around(window, {lessonEnd:[() => {}, (w, o) => { const s = o.stars?.[0], all = !o.miss.length; play(all && !o.left ? "perfect" : "end"); if (s) play("star", {n:s, in:all && !o.left ? 1.1 : .5}); extra(1.7); }]});
    document.addEventListener("liked", () => { if ($("[data-like].pop[aria-pressed=true]")) play("like"); });
    document.addEventListener("click", e => { const r = q(); if ((!r || r.over) && !document.body.matches(".teach,.quiz,.picking") && e.target.closest?.("#map [data-k],#amap [data-k]")) play("tap"); }, true);
  }
  /* join, ready, chat and the start of a duel are called by live.js, the countdown by round.js. The rest of the lobby is compared with what it was before, in the open window and while it is put aside (#dpill):
     my own Ready, somebody more who watches, somebody who asks to join, a quiz a guest suggests */
  let had = {}, tell = 0; function look() {
    tell = 0; const l = window.Live?.state, host = !!l?.me?.host, w = had, now = had = {on:!!l?.me, ready:!!l?.me?.ready, crowd:l?.crowd?.length || 0, wait:host && l.wait?.length || 0, tip:host && l.you?.tip ? JSON.stringify(l.you.tip) : ""}; if (!now.on || !w.on || l.phase === "play") return;
    if (now.wait > w.wait) play("knock"); if (now.tip && now.tip !== w.tip) play("invite"); if (now.crowd > w.crowd) play("join"); if (now.ready && !w.ready) play("ready");
  }
  const later = () => { tell ||= 1; queueMicrotask(() => { if (tell) look(); }); };
  function watch() {
    const kids = {childList:true, subtree:true}, still = l => l.every(m => m.target.matches(".emosky,.ptair,.slot,.seat,.wchip")), /* emotes and snowballs: nothing has happened */ duel = new MutationObserver(l => { if (still(l)) return; later(); if (l.some(m => m.target.id === "duel" && m.type === "attributes")) auto(); }), hud = $("#hud"), teach = $("#teach"); let slide = null, no = null;
    if (hud) new MutationObserver(auto).observe(hud, {...kids, attributes:true, attributeFilter:["hidden"]});
    new MutationObserver(l => { auto(); for (const m of l) for (const e of m.addedNodes) if (e.id === "duel" || e.id === "dpill") { duel.observe(e, {...kids, attributes:true, attributeFilter:["class"]}); later(); } }).observe(document.body, {childList:true});
    new MutationObserver(auto).observe(document.body, {attributes:true, attributeFilter:["class"]});
    if (teach) new MutationObserver(() => { place(); const s = teach.querySelector("#tt"), n = teach.querySelector(".tmsg .no"); if (n && n !== no) play("wrong"); no = n; if (s && s !== slide && !test() && !$("#lend")) play("page"); if (s) slide = s; }).observe(teach, kids);
  }
  function start() { if (ROOM && !window.begin) { const n = ROOM.now(); if (n.heard && !n.trial && !S.mute && S[n.mood]) stay = n.mood; } rounds(); watch(); paint(); auto(); sys.setInterval(() => { if (!asleep()) mark(); }, 500); if (ROOM) level(); /* also when the mood is the one of the start: silence */ }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  const loaded = () => setTimeout(corner); if (document.readyState === "complete") loaded(); else addEventListener("load", loaded); // after the version icon

  const now = () => { const s = scenes.at(-1), on = !!s && !s.end && s.score.i >= 0; return {...S, volume:S.music, mood, step, quiet:quiet(), state:ctx?.state || "none", music:!!pump && on, heard:!!pump && scenes.some(s => s.score.i >= 0), /* also while one song goes over into the next */ piece:pump ? s?.name || "" : "", version:on ? s.score.i + 1 : 0, trial:!!trial, scenes:scenes.length, since:s?.score.at ?? null, kept:kept.l.filter(k => k?.buf).length}; };
  const shared = {wake, level, listen, play, now, hush() { trial = null; level(); }, get trial() { return trial?.name; }, pin(n) { pin = n; step = n ?? 0; if (pump) run(); },
    left(w) { if (guest?.of !== w) { guest = {of:w, S, mood:"", heat:() => 0, lead:() => false}; level(guest); } }}; // the page in the frame has no sounds of its own: silence

  return {play, room:shared, mood:setMood, listen, mute, set, html, names:Object.keys(FX), choice:CHOICE, first:FIRST, tracks:TRACKS, step:n => (ROOM || shared).pin(n), get now() { return {...(ROOM || shared).now(), mood}; },
    /* for the tests: writes a sound or some seconds of a piece into another context, without playing it. o: {volume}. A piece: {bufs: its decoded files, s: seconds, steps:[[second, step], ...], track: another line than the one of TRACKS} */
    draw(c, what, o = {}) { const g = c.createGain(), T = o.track || TRACKS[what]; g.gain.value = T ? loud(o.volume ?? S.music) : 1.5 * loud(o.volume ?? S.fx); g.connect(c.destination); if (!T) return FX[what](desk(c, g), .02, o); const m = record({c, dry:g}, T, i => o.bufs[i]), go = t => m.run(t, t + 1.6, (o.steps || [[0, 0]]).findLast(x => x[0] <= t)[1]); go(0); for (let t = .4; t < o.s; t += .4) c.suspend(t).then(() => { go(c.currentTime); c.resume(); }); }};
})();
