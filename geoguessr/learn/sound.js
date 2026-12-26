/* Sounds and quiet music for every page, all of it made here with the Web Audio API: no files, nothing to download.
     Sound.play("right", {n: streak})   one short sound. The names are in FX below. Never an error: unknown name, no audio or switched off = silence
     Sound.mood("quiz")                 the music for what is done now, one of MOODS. It cross-fades. Normally found out by itself, see auto()
     Sound.html()                       the options (sounds, music, mute) as html. They work wherever they are put
   Effects are on at first, music is off until somebody wants it: the maps are often open beside the game, which has its own.
   Browsers allow sound only after the first click or key, what comes before is dropped. Another tab in front: silence, only a duel calls (CALLS).
   The other scripts do not have to know about this one: the part "what happens on the page" listens from outside. A place that needs its own call: window.Sound?.play("...")
   Every call also sends the event "sound" on the document, detail: {name, heard}. The tests listen to it. */
"use strict";
window.Sound = (() => {
  const KEY = "learn.sound", FIRST = {fx:60, music:35, on:true, tune:false, mute:false}, AC = window.AudioContext || window.webkitAudioContext; // fx, music: volumes in percent, on, tune: effects and music are switched on
  const read = () => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} o = {...FIRST, ...(o && typeof o === "object" ? o : {})}; for (const k of ["fx", "music"]) o[k] = Math.max(5, Math.min(100, +o[k] || FIRST[k])); return o; };
  let S = read(); const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0], loud = v => (v / 100) ** 1.6; // Math.random, not chance(): that one belongs to the duels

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
    const c = b.c, g = strip(b, wet, pan), l = curtain(c, .4); l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + d); l.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + d); osc(c, l, type, hz(m), t, t + d + .02);
  }
  let hiss = null; function brush(b, t, v, f = 5200) { const c = b.c; if (hiss?.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate / 5 | 0, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), l = c.createBiquadFilter(), g = strip(b, .1); s.buffer = hiss; l.type = "bandpass"; l.frequency.value = f; l.Q.value = .8; s.connect(l); l.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(1e-4, t + .08); s.start(t); s.stop(t + .1); }

  /* ================ the effects. All in C major without half steps, so they fit each other and the music. t: when, o: what the caller says ================ */
  const FIVE = [0, 2, 4, 7, 9], five = i => 72 + 12 * Math.floor(i / 5) + FIVE[(i % 5 + 5) % 5], row = (b, t, l, gap, o) => l.forEach((m, i) => ping(b, t + i * gap, m, o)), chord = (b, t, l, o) => l.forEach((m, i) => ping(b, t + i * .012, m, {...o, pan:(i / (l.length - 1) - .5) * .6}));
  const FX = {
    right(b, t, {n = 1} = {}) { const i = Math.min(Math.max(n, 1), 8) - 1; ping(b, t, five(i), {v:.17, d:.22}); ping(b, t + .07, five(i + 2), {v:.22, d:.45}); }, // one step higher with every right answer in a row
    helped(b, t) { ping(b, t, 72, {v:.16, d:.35}); }, // right, but after a hint
    next(b, t) { ping(b, t, 67, {v:.12, d:.28}); }, // the right place was clicked after a miss
    combo(b, t, {n = 3} = {}) { const i = Math.min(4, n < 5 ? 0 : n < 10 ? 1 : n < 20 ? 2 : 3); row(b, t, [0, 1, 2, 4, 5].map(k => five(k + i)), .055, {v:.17, d:.4, wet:.3}); ping(b, t + .3, five(i + 7), {v:.09, d:.9, wet:.6}); },
    wrong(b, t, {soft} = {}) { const v = soft ? .14 : .26; mellow(b, t, 57, {v, d:.2, cut:700}); if (!soft) mellow(b, t + .11, 52, {v, d:.34, cut:600}); },
    show(b, t) { ping(b, t, 69, {v:.12, d:.3}); ping(b, t + .1, 64, {v:.12, d:.4}); }, // "Show me"
    late(b, t) { [64, 60, 57].forEach((m, i) => mellow(b, t + i * .1, m, {v:.24, d:.26, cut:800})); },
    hint(b, t) { ping(b, t, 79, {v:.09, d:.7, wet:.5, soft:.02}); ping(b, t + .13, 84, {v:.09, d:.9, wet:.5, soft:.02}); },
    tick(b, t, {left = 1} = {}) { wood(b, t, 79 + 5 * Math.max(0, 3 - left), .13); }, // time rush: the last seconds
    count(b, t) { ping(b, t, 72, {v:.24, d:.2}); wood(b, t, 60, .12); }, go(b, t) { chord(b, t, [72, 79, 84], {v:.15, d:.7, wet:.3}); },
    start(b, t) { ping(b, t, 67, {v:.13, d:.25}); ping(b, t + .09, 74, {v:.15, d:.45}); },
    end(b, t) { row(b, t, [64, 67, 72], .11, {v:.17, d:.6, wet:.3}); },
    perfect(b, t) { row(b, t, [60, 67, 72, 76, 79], .075, {v:.17, d:.5, wet:.3}); chord(b, t + .42, [72, 76, 79, 84], {v:.12, d:1.7, wet:.5}); },
    star(b, t, {n = 1} = {}) { row(b, t, [76, 79, 84].slice(0, n), .17, {v:.14, d:.5, wet:.35}); },
    points(b, t) { row(b, t, [84, 88, 84, 91], .065, {v:.075, d:.28, wet:.25}); },
    milestone(b, t) { row(b, t, [67, 72, 76], .1, {v:.17, d:.35}); chord(b, t + .32, [67, 72, 76, 84], {v:.13, d:1.6, wet:.5}); },
    chat(b, t) { pop(b, t, 520, 760, .05, .17); pop(b, t + .085, 640, 980, .05, .14); }, emote(b, t) { const f = rnd(380, 560); pop(b, t, f, f * 1.8, .08, .17); }, like(b, t) { pop(b, t, 560, 1150, .07, .14); ping(b, t + .09, 88, {v:.07, d:.5, wet:.4}); },
    join(b, t) { row(b, t, [67, 72, 76], .1, {v:.2, d:.45, wet:.3}); }, ready(b, t) { ping(b, t, 72, {v:.16, d:.2}); ping(b, t + .08, 79, {v:.18, d:.4}); }, knock(b, t) { [0, .16].forEach(k => { wood(b, t + k, 57, .34); wood(b, t + k, 69, .1); }); },
    match(b, t) { row(b, t, [60, 67, 72, 79], .1, {v:.24, d:.5, wet:.3}); }, invite(b, t) { [0, .62].forEach(k => row(b, t + k, [76, 72, 79], .11, {v:.2, d:.6, wet:.35})); }, // invite: for invitations that come later
    won(b, t) { [67, 67, 72].forEach((m, i) => ping(b, t + [0, .12, .24][i], m, {v:.2, d:.3})); chord(b, t + .42, [72, 76, 79, 84], {v:.15, d:1.8, wet:.5}); row(b, t + .6, [84, 88, 91], .09, {v:.06, d:.7, wet:.6}); },
    lost(b, t) { [72, 69, 67].forEach((m, i) => mellow(b, t + i * .16, m, {v:.2, d:.4, cut:1300, wet:.3})); [60, 64].forEach(m => mellow(b, t + .5, m, {v:.17, d:1.1, cut:1000, wet:.4})); },
    page(b, t) { brush(b, t, .05, 2600); ping(b, t + .015, 60, {v:.05, d:.12}); }, tap(b, t) { ping(b, t, 72, {v:.06, d:.1, wet:.1}); }
  };
  const CALLS = ["match", "invite", "join", "knock"]; // also heard while another tab is in front

  /* ================ the music. Written while it plays: chords that lead on by chance, a few notes above them, long waves in how much happens. So nothing comes back as a loop ================
     bpm, keys: chords (steps of C major) and what may follow, bars: how many beats a chord stays, pad: its volume, cut: how bright, lead: notes above, [volume, eighths of silence between two phrases],
     arp: [volume, how dense], bass: [volume, "slow" or "pulse"], brush: soft noise between the beats */
  const CALM = {0:[5, 3, 1], 5:[3, 1, 0], 3:[0, 4, 1, 5], 1:[4, 3, 5], 4:[0, 5, 3]}, DARK = {5:[3, 1, 2, 5], 3:[4, 5, 1], 1:[2, 5, 4], 2:[5, 3], 4:[5, 3]};
  const MOODS = {
    explore:{bpm:54, keys:CALM, bars:16, pad:.05, cut:750, lead:[.05, 22]}, learn:{bpm:50, keys:CALM, bars:18, pad:.05, cut:620, lead:[.036, 34]},
    quiz:{bpm:78, keys:CALM, bars:16, pad:.042, cut:850, lead:[.04, 44], arp:[.08, .62], bass:[.13, "slow"]}, rush:{bpm:108, keys:DARK, bars:16, pad:.042, cut:950, arp:[.1, .8], bass:[.16, "pulse"], brush:.016}, duel:{bpm:96, keys:DARK, bars:16, pad:.044, cut:900, lead:[.036, 50], arp:[.09, .72], bass:[.15, "pulse"], brush:.012},
    result:{bpm:60, keys:CALM, bars:12, pad:.052, cut:950, lead:[.055, 14]}
  };
  const step = d => 12 * Math.floor(d / 7) + [0, 2, 4, 5, 7, 9, 11][(d % 7 + 7) % 7];
  function score(b, mood) { // one mood. run(from, until) writes the notes of that time
    const o = MOODS[mood], c = b.c, e = 30 / o.bpm, from = +any(Object.keys(o.keys)), wave = rnd(0, 6), slow = rnd(60, 95); let t = 0, i = 0, d = from, voice = [55, 60, 64, 67], tones = [], pat = Array.from({length:8}, () => Math.random() * 5 | 0), rest = rnd(6, 14) | 0, left = 0, at = 5;
    function pad(len) { // four voices, each goes to the nearest note of the new chord
      const pcs = [d, d + 2, d + 4, d === 2 ? d + 6 : any([d + 6, d + 8])].map(k => (step(k) % 12 + 12) % 12), mid = 61 + rnd(-2, 2); tones = pcs; voice = pcs.map((p, n) => { const goal = (voice[n] + mid) / 2; return p + 12 * Math.round((goal - p) / 12); });
      const l = curtain(c, .3), g = strip(b, .55), k = o.cut * (1 + .3 * Math.sin(t / slow + wave)), end = t + len + 3.2; l.frequency.setValueAtTime(k * .6, t); l.frequency.linearRampToValueAtTime(k, t + len * .5); l.frequency.linearRampToValueAtTime(k * .55, end); l.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.pad, t + Math.min(3, len * .4)); g.gain.setValueAtTime(o.pad, t + len * .8); g.gain.linearRampToValueAtTime(0, end); for (const m of voice) for (const x of [-5, 5]) osc(c, l, "triangle", hz(m), t, end + .05, x + rnd(-1.5, 1.5));
    }
    function eighth() {
      const n = i % (o.bars * 2), life = .5 + .5 * Math.sin(t / slow * 2.2 + wave), s = t + rnd(0, .012); // life: how much happens right now, it comes and goes within minutes
      if (!n) { if (i) d = any(o.keys[d]); pad(o.bars * 2 * e); } const root = 36 + step(d);
      if (o.bass) { const [v, how] = o.bass; if (how === "slow" ? n % 8 === 0 || n % 8 === 5 && life > .6 : n % 2 === 0 || n % 8 === 7 && life > .4) mellow(b, s, root + (root < 40 ? 12 : 0) + (n % 8 === 5 ? 7 : 0), {v:v * (n % 8 ? .62 : 1), d:how === "slow" ? 1.1 : .32, cut:how === "slow" ? 420 : 520, wet:.05}); }
      if (o.arp) { if (n % 8 === 0) pat[Math.random() * 8 | 0] = Math.random() * 5 | 0; const [v, p] = o.arp, k = pat[i % 8]; if (k < 4 && Math.random() < p * (.45 + .55 * life)) mellow(b, s, tones[k] + 60 + (tones[k] < 4 && life > .5 ? 12 : 0), {v:v * rnd(.6, 1) * (n % 4 ? .8 : 1), d:.5, cut:1100 + 700 * life, wet:.35, pan:rnd(-.45, .45)}); }
      if (o.brush && n % 2) brush(b, s, o.brush * rnd(.5, 1) * (.3 + .7 * life), 6000);
      if (o.lead) { if (left) { if (Math.random() < .62) { at = Math.max(0, Math.min(9, at + any([-2, -1, -1, 1, 1, 2]))); ping(b, s + .02, five(at), {v:o.lead[0] * rnd(.6, 1), d:2.2, wet:.75, soft:.02, pan:rnd(-.35, .35), over:[[2, .14]]}); left--; } } else if (--rest <= 0) { left = 2 + (Math.random() * 4 | 0); rest = o.lead[1] * rnd(.6, 1.6) | 0; } }
      t += e; i++;
    }
    return {run(now, until) { if (t < now) t = now; while (t < until) eighth(); }};
  }

  /* ================ the machine ================ */
  let ctx = null, fx = null, tune = null, fxOut = null, tuneOut = null, scenes = [], mood = "explore", pump = 0, last = {}, off = 0; const asleep = () => document.hidden;
  const quiet = () => S.mute || !S.on && !S.tune, playing = () => S.tune && !S.mute && !asleep(), to = (p, v, s) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, s); };
  function build() {
    ctx = new AC(); const lid = ctx.createDynamicsCompressor(); lid.threshold.value = -12; lid.ratio.value = 8; lid.attack.value = .004; lid.release.value = .2; lid.connect(ctx.destination); // many sounds at once stay soft
    fxOut = ctx.createGain(); tuneOut = ctx.createGain(); fxOut.connect(lid); tuneOut.connect(lid); fxOut.gain.value = S.on && !S.mute ? 1.5 * loud(S.fx) : 0; tuneOut.gain.value = 0; fx = desk(ctx, fxOut);
  }
  const free = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : true; // the browser says when sound is allowed
  function wake() { // with every click and key until it runs. Without anything to hear there is no machine at all
    if (!AC || quiet() || !free()) return; try { if (!ctx) { if (navigator.audioSession) try { navigator.audioSession.type = "ambient"; } catch {} /* on an iPhone: own music goes on */ build(); } if (ctx.state !== "running" && !asleep()) ctx.resume().then(() => { level(); nap(); }, () => {}); else level(); } catch { ctx = null; }
  }
  function level() { // volumes, and whether there is music
    if (!ctx) return; to(fxOut.gain, S.on && !S.mute ? 1.5 * loud(S.fx) : 0, .02); to(tuneOut.gain, playing() ? loud(S.music) : 0, playing() ? .3 : .05);
    if (playing() && ctx.state === "running") { if (!pump) { tune ||= desk(ctx, tuneOut); if (!scenes.length) scene(); pump = setInterval(run, 400); run(); } } else if (pump) { clearInterval(pump); pump = 0; if (!asleep()) { for (const s of scenes) { fade(s, .1); setTimeout(() => s.outs.forEach(g => g.disconnect()), 800); } scenes = []; nap(); } }
  }
  const run = () => { const n = ctx.currentTime; scenes = scenes.filter(s => { if (s.end && n > s.end + 3) { s.outs.forEach(g => g.disconnect()); return false; } if (!s.end || n < s.end) s.score.run(n + .05, n + 1.6); return true; }); };
  const fade = (s, k) => { const n = ctx.currentTime; for (const {gain:g} of s.outs) { if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(n); else g.cancelScheduledValues(n); g.setTargetAtTime(0, n, k); } };
  function scene() { // the mood of now comes in, the one before goes out
    const n = ctx.currentTime, slow = scenes.length ? 3.6 : 1.5; for (const s of scenes) if (!s.end) { s.end = n + slow; fade(s, slow / 4); }
    const [dry, wet] = [tune.dry, tune.wet].map(to => { const g = ctx.createGain(); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + slow); g.connect(to); return g; }); scenes.push({score:score({c:ctx, dry, wet}, mood), outs:[dry, wet], end:0});
  }
  function play(name, o = {}) {
    const f = Object.hasOwn(FX, name) && FX[name], now = performance.now(), call = asleep() && CALLS.includes(name); let heard = false; if (!f || now - (last[name] ?? -1e4) < 45) return; last[name] = now;
    if (ctx && S.on && !S.mute && (!asleep() || call)) { heard = true; const go = () => { try { f(fx, ctx.currentTime + .01 + (o.in || 0), o); } catch {} }; if (ctx.state === "running") go(); else ctx.resume().then(go, () => {}); nap(asleep() ? 2600 : undefined); }
    document.dispatchEvent(new CustomEvent("sound", {detail:{name, heard, ...o}}));
  }
  const rest = () => { if (asleep() || !pump) ctx?.suspend().catch(() => {}); }, nap = (ms = 2e4) => { clearTimeout(off); off = setTimeout(rest, ms); }; // nothing to hear for a while: the machine stops. The next click starts it again before its sound comes
  function setMood(m) { if (!Object.hasOwn(MOODS, m) || m === mood) return; mood = m; document.dispatchEvent(new CustomEvent("mood", {detail:m})); if (pump) scene(); }
  document.addEventListener("visibilitychange", () => { clearTimeout(off); if (!ctx) return; level(); if (asleep()) nap(300); else wake(); });
  for (const k of ["pointerdown", "pointerup", "click", "keydown"]) addEventListener(k, () => { if (!ctx || ctx.state !== "running") wake(); }, {capture:true, passive:true});

  /* ================ the options: in the quiz options, in the profile, and at the small speaker in the corner of the map ================ */
  const icon = no => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.800v4.400h2.800L9.500 15.500v-11L5.800 7.800z" fill="currentColor"/>${no ? '<path d="M12.800 7.800l4.400 4.400M17.200 7.800l-4.400 4.400"/>' : '<path d="M12.300 7.500a3.600 3.600 0 0 1 0 5M14.600 5.200a6.800 6.800 0 0 1 0 9.600"/>'}</svg>`;
  const html = () => `<div class="snd${S.mute ? " off" : ""}" role="group" aria-label="Sound"><label class="ck"><input type="checkbox" data-snd="on"${S.on ? " checked" : ""}> Sounds</label><input type="range" min="5" max="100" step="5" data-snd="fx" value="${S.fx}" aria-label="Volume of the sounds"><label class="ck"><input type="checkbox" data-snd="tune"${S.tune ? " checked" : ""}> Music</label><input type="range" min="5" max="100" step="5" data-snd="music" value="${S.music}" aria-label="Volume of the music"><button type="button" class="mute" data-snd="mute" aria-pressed="${S.mute}" aria-label="Mute" title="Mute (M)">${icon(S.mute)}</button></div>`;
  function paint() {
    for (const e of document.querySelectorAll("[data-snd]")) { const k = e.dataset.snd; if (k === "mute") { const no = quiet(); if (e.dataset.no !== String(no)) { e.dataset.no = no; e.innerHTML = icon(no); } e.setAttribute("aria-pressed", no); } else if (e.type === "checkbox") e.checked = S[k]; else if (+e.value !== S[k]) e.value = S[k]; }
    for (const e of document.querySelectorAll(".snd")) e.classList.toggle("off", S.mute);
  }
  function set(o) { S = {...S, ...o}; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} paint(); if (quiet()) level(); else wake(); }
  function mute(v = !quiet()) { set(v ? {mute:true} : {mute:false, ...(S.on || S.tune ? {} : {on:true})}); if (!v) play("ready"); }
  addEventListener("storage", e => { if (e.key === KEY) { S = read(); paint(); level(); } }); // changed in another tab
  /* caught before anybody else: the profile takes every change for a new picture, and the arrow keys answer some quizzes */
  const own = e => e.target.closest?.("[data-snd]");
  addEventListener("input", e => { const i = own(e), k = i?.dataset.snd; if (!i) return; e.stopPropagation(); if (i.type === "range") set({[k]:+i.value, [k === "fx" ? "on" : "tune"]:true, mute:false}); }, true);
  addEventListener("change", e => { const i = own(e), k = i?.dataset.snd; if (!i) return; e.stopPropagation(); if (i.type === "checkbox") set({[k]:i.checked, ...(i.checked ? {mute:false} : {})}); if (k === "fx" || k === "on" && i.checked) play("right"); }, true);
  document.addEventListener("click", e => { const b = own(e); if (b?.dataset.snd === "mute" && !b.closest("#snd>button")) mute(); });
  addEventListener("keydown", e => {
    if (own(e)?.type === "range" && /^(Arrow|Page|Home|End)/.test(e.key)) return e.stopPropagation();
    if (e.key.toLowerCase() !== "m" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("select,textarea,[contenteditable],input:not([type=checkbox],[type=radio],[type=range])")) return; mute();
  }, true);
  function corner() { // beside the version icon. The mouse: pointing at it shows the options, a click mutes. A finger: a tap shows the options
    const at = document.querySelector("#stage") || document.body, box = document.createElement("div"); box.id = "snd"; if (at === document.body) box.className = "left"; box.innerHTML = `<button type="button" data-snd="mute" aria-label="Mute" aria-keyshortcuts="M">${icon(quiet())}</button><div class="sndcard" hidden>${html()}</div>`;
    const [b, card] = box.children; let wait = 0, by = "", keyed = false; const open = v => { clearTimeout(wait); card.hidden = !v; if (!v) keyed = false; }, soon = (v, ms) => { clearTimeout(wait); wait = setTimeout(open, ms, v); }; const ver = document.querySelector("#ver"); ver ? ver.before(box) : at.append(box);
    box.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") soon(true, 120); }); box.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !keyed) soon(false, 260); }); b.addEventListener("pointerdown", e => { by = e.pointerType; });
    b.onclick = e => { if (by === "touch" && e.detail) open(card.hidden); else mute(); by = ""; }; b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { keyed = true; open(true); } }); box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget) && !box.matches(":hover")) open(false); });
    addEventListener("pointerdown", e => { if (!card.hidden && !box.contains(e.target)) open(false); }, true); box.addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden) { e.stopPropagation(); b.focus(); open(false); } }); paint();
  }

  /* ================ what happens on the page. From outside: the functions of the other scripts are wrapped, a few places are watched ================ */
  const $ = s => document.querySelector(s), q = () => { try { return Q; } catch { return null; } }, test = () => { try { return lesson?.test; } catch { return null; } }; // both engines have a Q and a lesson
  function around(o, how) { for (const k in how) { const f = o?.[k], [before, after] = how[k]; if (typeof f === "function") o[k] = Object.assign(function (...a) { let was; try { was = before(...a); } catch {} const r = f.apply(this, a); try { after(was, ...a); } catch {} return r; }, f); /* what hangs on it stays, such as lessonEnd.close */ } } // {name: [before, after]}. after gets what before has returned
  const auto = () => { const r = q(), c = document.body.classList; setMood(c.contains("watching") ? "duel" : r && !r.over ? r.rival ? "duel" : r.rush ? "rush" : "quiz" : c.contains("teach") ? "learn" : $("#hud:not([hidden]) .rsum") ? "result" : "explore"); };
  const right = n => play(n === 3 || n === 5 || n >= 10 && n % 10 === 0 ? "combo" : "right", {n});
  const verdict = () => { const v = $("#hud .versus"); return !v || v.querySelector("[data-w=go]") || v.parentNode.querySelector("[data-w=go]") ? "" : v.classList.contains("win") ? "won" : v.classList.contains("loss") ? "lost" : "end"; }; // of a duel. "": none, or the other one still plays
  const extra = at => { if ($(".mark-new")) play("milestone", {in:at}); else if ($("#hud .gain,#lend .gain")) play("points", {in:at}); };
  function rounds() {
    around(window, {answer:[() => { const r = q(); return {r, streak:r.streak, open:r.reveal, helped:r.hinted}; }, (w, k) => {
      const r = w.r; if (r.streak > w.streak) w.helped ? play("helped") : right(r.streak); else if (!w.open && r.reveal) play(r.late ? "late" : k ? "wrong" : "show"); else if (w.open && !r.reveal) play("next"); else if (w.open && k) play("wrong", {soft:true}); }]});
    around(window, {hint:[() => { const r = q(); return [r?.hinted, r?.hints?.length].join(); }, w => { const r = q(); if ([r?.hinted, r?.hints?.length].join() !== w) play("hint"); }]});
    around(window, {begin:[() => q(), w => { const r = q(); if (r && r !== w && !r.over) play(r.rival?.live ? "go" : "start"); auto(); }]});
    around(window, {finish:[() => q(), r => { const v = verdict(), all = !r.missed.size; play(v && v !== "end" ? v : all ? "perfect" : "end", {in:.35}); extra(all || v ? 1.7 : 1.05); auto(); }]});
    around(window.Duel, {redo:[verdict, was => { const v = verdict(); if (v && v !== was) play(v); }]}); // the other one has finished, too
    let clock = []; around(window.Round, {ask:[() => {}, (w, r) => { // the last seconds of a question
      clock.forEach(clearTimeout); clock = []; if (!r.rush) return; const n = r.log.length, end = r.at0 + r.rush * 1000 - performance.now(); for (const left of [3, 2, 1]) if (left <= r.rush * .45) clock.push(setTimeout(() => { if (q() === r && !r.over && !r.reveal && r.log.length === n && !asleep()) play("tick", {left}); }, end - left * 1000)); }]});
    around(window.Round, {stop:[() => {}, () => { clock.forEach(clearTimeout); }]});
    around(window, {plusOne:[() => {}, (w, e, at) => { if (at === "end") { const n = test()?.streak; n ? right(n) : play("next"); } }]}); // the exercises of a lesson
    around(window, {lessonEnd:[() => {}, (w, o) => { const s = o.stars?.[0], all = !o.miss.length; play(all && !o.left ? "perfect" : "end"); if (s) play("star", {n:s, in:all && !o.left ? 1.1 : .5}); extra(1.7); }]});
    document.addEventListener("liked", () => { if ($("[data-like].pop[aria-pressed=true]")) play("like"); });
    document.addEventListener("click", e => { const r = q(); if ((!r || r.over) && !document.body.matches(".teach,.quiz,.picking") && e.target.closest?.("#map [data-k],#amap [data-k]")) play("tap"); }, true);
  }
  /* the lobby, the chat and the lesson have no functions one could wrap: what they show is compared with what they showed before */
  let had = {}, tell = 0; function look() {
    tell = 0; const n = s => document.querySelectorAll(s).length, seat = $("#duel .seats .seat:nth-child(2)"), log = $(".llog"), said = log?.querySelectorAll("p"), end = said?.length ? said[said.length - 1] : null, count = $("#duel .count b")?.textContent || "";
    const now = {lobby:!!$("#duel .seats"), count, here:seat && !seat.classList.contains("none") ? 1 : 0, yes:n("#duel .seat span.yes"), crowd:n(".lcrowd .wchip"), wait:n(".lwait .lknock"), log, said:said?.length || 0, end:end?.textContent || ""}, w = had; had = now;
    if (count && count !== w.count) play(asleep() ? w.count ? "" : "match" : "count", {left:+count}); if (now.lobby && w.lobby) { if (now.here > w.here || now.crowd > w.crowd) play("join"); else if (now.yes > w.yes) play("ready"); if (now.wait > w.wait) play("knock"); }
    if (log && w.log && now.said && (now.said > w.said || now.said === w.said && now.said > 39 && now.end !== w.end) && !end.matches(".own")) play("chat");
  }
  const later = () => { tell ||= 1; queueMicrotask(() => { if (tell) look(); }); };
  function watch() {
    const kids = {childList:true, subtree:true}, flew = l => { if (l.some(m => [...m.addedNodes].some(e => e.className === "emofly"))) play("emote"); }, duel = new MutationObserver(l => { flew(l); later(); }), hud = $("#hud"), teach = $("#teach"); let slide = null, no = null;
    if (hud) new MutationObserver(() => { auto(); if (hud.querySelector(".llog") || had.log) later(); }).observe(hud, {...kids, attributes:true, attributeFilter:["hidden"]});
    new MutationObserver(l => { flew(l); for (const m of l) for (const e of m.addedNodes) if (e.id === "duel") { duel.observe(e, {...kids, attributes:true, attributeFilter:["class"]}); later(); } }).observe(document.body, {childList:true});
    new MutationObserver(auto).observe(document.body, {attributes:true, attributeFilter:["class"]});
    if (teach) new MutationObserver(() => { const s = teach.querySelector("#tt"), n = teach.querySelector(".tmsg .no"); if (n && n !== no) play("wrong"); no = n; if (s && s !== slide && !test() && !$("#lend")) play("page"); if (s) slide = s; }).observe(teach, kids);
  }
  function start() { $("#qopts")?.insertAdjacentHTML("beforeend", html()); rounds(); watch(); paint(); auto(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  const loaded = () => setTimeout(corner); if (document.readyState === "complete") loaded(); else addEventListener("load", loaded); // after the version icon

  return {play, mood:setMood, mute, set, html, names:Object.keys(FX), moods:Object.keys(MOODS), get now() { return {...S, mood, quiet:quiet(), state:ctx?.state || "none", music:!!pump, scenes:scenes.length, volume:S.music}; },
    /* for the tests: writes a sound or some seconds of a mood into another context, without playing it */
    draw(c, what, o = {}) { const g = c.createGain(); g.gain.value = what in FX ? 1.5 * loud(o.volume ?? S.fx) : loud(o.volume ?? S.music); g.connect(c.destination); const b = desk(c, g); if (what in FX) FX[what](b, .02, o); else score(b, what).run(0, o.s || 30); }};
})();
