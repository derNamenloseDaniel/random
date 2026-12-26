/* Emojis in a text field: ":joy:" becomes one when the second colon is typed, ":jo" opens a list above the field. live.js loads this when somebody goes into the chat.
     Emoji.attach(input, room, max)   is all a field needs. room(): how many UTF-16 units the receiver takes, 640 without it, max: how many characters, 160 without it (200 in chat.js)
     Emoji.put(text)             the shortcodes in a text, for the moment it is sent
     Emoji.show(html)            flags as our own pictures (img/world), Windows only has two letters for them. html: a text that is escaped already
   At most 160 characters: an emoji is one, even a family or a flag, and is never cut in half. */
window.Emoji = (() => {
  /* the emoji, the name that is shown, then other words for it. The first ones are the best answers to a word that fits several. German: tools/de/ui.txt */
  const LIST = [
    "😂 joy lol tears laugh", "❤️ heart love red_heart", "🤣 rofl rolling_on_the_floor lmao laugh", "😃 smiley d happy", "😄 smile happy",
    "😁 grin beaming", "😀 grinning", "😆 laughing satisfied haha xd", "😅 sweat_smile phew", "🙂 slight_smile",
    "🙃 upside_down", "😉 wink", "😊 blush", "😇 innocent angel halo", "😍 heart_eyes love",
    "🥰 smiling_face_with_3_hearts loved", "😘 kissing_heart kiss", "😋 yum tasty", "😛 stuck_out_tongue p tongue", "😜 stuck_out_tongue_winking_eye silly",
    "🤪 zany crazy", "🤨 raised_eyebrow sus doubt", "🧐 monocle inspect", "🤓 nerd", "😎 sunglasses cool",
    "🥳 partying_face party", "😏 smirk", "😒 unamused", "😔 pensive sad", "😟 worried",
    "😕 confused", "🙁 slight_frown", "😩 weary", "🥺 pleading please", "😢 cry sad tear",
    "😭 sob crying", "😤 triumph huff", "😠 angry", "😡 rage mad", "🤬 cursing swearing",
    "🤯 exploding_head mind_blown", "😳 flushed", "🥵 hot_face hot", "🥶 cold_face freezing", "😱 scream shocked",
    "😨 fearful", "😓 sweat", "🤗 hugging hug", "🤔 thinking think hmm", "🤭 hand_over_mouth giggle",
    "🤫 shushing quiet", "🤥 lying liar", "😶 no_mouth speechless", "😐 neutral_face", "😑 expressionless",
    "😬 grimacing awkward", "🙄 rolling_eyes eyeroll", "😮 open_mouth o wow", "😲 astonished", "🥱 yawning bored",
    "😴 sleeping sleep", "😪 sleepy", "🤤 drooling", "😵 dizzy_face", "🤐 zipper_mouth secret",
    "🥴 woozy", "🤢 nauseated", "🤮 vomiting puke", "😷 mask", "🤕 head_bandage hurt",
    "🤠 cowboy", "😈 smiling_imp evil", "👻 ghost boo", "💀 skull dead rip", "☠️ skull_crossbones",
    "👽 alien", "🤖 robot bot", "💩 poop", "🤡 clown", "🙈 see_no_evil",
    "👍 thumbsup +1 yes like good", "👎 thumbsdown -1 no dislike bad", "👌 ok_hand ok okay perfect", "🤌 pinched_fingers", "✌️ v peace victory",
    "🤞 crossed_fingers luck fingers_crossed", "🤟 love_you_gesture", "🤘 metal rock", "🤙 call_me", "👈 point_left",
    "👉 point_right", "👆 point_up_2 up", "👇 point_down down", "☝️ point_up", "👋 wave hi hello bye",
    "✋ raised_hand stop high_five", "🖖 vulcan", "👏 clap bravo applause", "🙌 raised_hands hooray", "🫶 heart_hands",
    "🤝 handshake gg deal good_game", "🙏 pray please thanks thx", "✍️ writing_hand", "💪 muscle strong flex", "👊 punch fist_bump",
    "✊ fist", "👀 eyes look", "👁️ eye", "🧠 brain smart", "🤷 shrug idk dunno",
    "🤦 facepalm", "🙋 raising_hand me", "🙅 no_good", "🕵️ detective spy", "🥷 ninja",
    "👑 crown king queen", "🧑‍🎓 student", "🧑‍🏫 teacher", "🧑‍🚀 astronaut", "🏃 runner running run",
    "🚶 walking", "💃 dancer dance", "🕺 man_dancing", "👨‍👩‍👧‍👦 family", "💔 broken_heart",
    "💯 100 hundred perfect", "💥 boom collision", "💦 sweat_drops", "💨 dash fast", "💤 zzz",
    "💡 bulb idea", "🔥 fire lit hot", "✨ sparkles", "⭐ star", "⚡ zap lightning",
    "🎉 tada party congrats", "🎈 balloon", "🎁 gift present", "🏆 trophy win winner", "🥇 first_place gold",
    "🥈 second_place silver", "🥉 third_place bronze", "🎯 dart bullseye", "🎮 video_game game", "🕹️ joystick",
    "🎲 game_die dice guess", "🧩 jigsaw puzzle", "♟️ chess_pawn chess", "⚔️ crossed_swords duel vs", "🛡️ shield",
    "🏁 checkered_flag finish", "🚩 triangular_flag", "🏳️ white_flag surrender", "🏴‍☠️ pirate_flag pirate", "🏳️‍🌈 rainbow_flag pride",
    "⚽ soccer football", "🏀 basketball", "🌍 earth_africa earth world globe", "🌎 earth_americas", "🌏 earth_asia",
    "🗺️ map world_map", "🧭 compass", "📍 round_pushpin pin location", "🏔️ mountain_snow mountain", "🌋 volcano",
    "🏜️ desert", "🏝️ island", "🏖️ beach", "🏡 house_with_garden home", "🏠 house",
    "🗽 statue_of_liberty", "🗼 tokyo_tower tower", "🗿 moyai easter_island", "⛩️ shinto_shrine", "🕌 mosque",
    "⛪ church", "🛣️ motorway road highway", "🚧 construction", "🛑 stop_sign", "🚦 vertical_traffic_light",
    "🚗 red_car car", "🚕 taxi", "🚌 bus", "🚚 truck", "🚜 tractor",
    "🏍️ motorcycle", "🛺 auto_rickshaw tuktuk", "🚲 bike bicycle", "🚂 steam_locomotive", "🚄 bullettrain_side train",
    "✈️ airplane plane", "🚀 rocket", "⛵ sailboat boat", "🚢 ship", "☀️ sunny sun",
    "⛅ partly_sunny", "☁️ cloud", "🌧️ cloud_rain rain", "❄️ snowflake snow", "⛄ snowman",
    "🌈 rainbow", "🌙 crescent_moon moon night", "🌊 ocean wave_water", "🌵 cactus", "🌴 palm_tree",
    "🌲 evergreen_tree tree", "🍀 four_leaf_clover", "🌹 rose", "🌸 cherry_blossom", "🌻 sunflower",
    "🐶 dog", "🐱 cat", "🐰 rabbit", "🦊 fox", "🐻 bear",
    "🐼 panda_face panda", "🐨 koala", "🐯 tiger", "🦁 lion_face lion", "🐷 pig",
    "🐸 frog", "🐵 monkey_face monkey", "🐧 penguin", "🦅 eagle", "🦉 owl",
    "🐴 horse", "🦄 unicorn", "🐝 bee", "🐢 turtle slow", "🐍 snake",
    "🐘 elephant", "🦒 giraffe", "🐪 camel", "🦘 kangaroo", "🦙 llama",
    "🐬 dolphin", "🐳 whale", "🐌 snail", "☕ coffee", "🍵 tea",
    "🍺 beer", "🍻 beers cheers", "🥂 champagne_glass", "🍷 wine_glass wine", "🍕 pizza",
    "🍔 hamburger burger", "🍟 fries", "🥨 pretzel", "🌮 taco", "🍣 sushi",
    "🍿 popcorn", "🎂 birthday cake", "🍫 chocolate_bar chocolate", "🍎 apple", "🍌 banana",
    "🍉 watermelon", "🥑 avocado", "🌶️ hot_pepper spicy", "🧀 cheese", "✅ white_check_mark check correct done",
    "❌ x cross wrong", "❓ question what", "❗ exclamation important", "⁉️ interrobang", "⚠️ warning",
    "🚫 no_entry_sign forbidden", "🆘 sos help", "🔔 bell", "🔇 mute", "🎵 musical_note music",
    "🎧 headphones", "⏰ alarm_clock", "⏳ hourglass wait", "⏱️ stopwatch time", "🔍 mag search",
    "📷 camera", "📱 phone mobile", "💻 computer laptop", "📚 books study", "📖 book",
    "✏️ pencil", "📈 chart_up", "📉 chart_down", "💰 moneybag money", "💎 gem diamond",
    "🔑 key", "🔒 lock", "🧳 luggage travel", "💣 bomb", "🔴 red_circle",
    "🟢 green_circle", "🔵 blue_circle", "⬅️ arrow_left", "➡️ arrow_right", "⬆️ arrow_up",
    "⬇️ arrow_down", "🔁 repeat again rematch"
  ];
  const LANDS = "ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et fi fj fk fm fo fr ga gb gd ge gg gh gi gl gm gn gq gr gs gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pn pr ps pt pw py qa ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu ws xk ye za zm zw".split(" "), NAMES = {cd:"DR Congo", cg:"Republic of the Congo", hk:"Hong Kong", mo:"Macau", ps:"Palestine", tr:"Turkey"}, MORE = {us:"usa america", gb:"uk britain", ae:"uae", nl:"holland", cz:"czech_republic", ci:"ivory_coast", mm:"burma"};
  const PATH = document.currentScript.src.replace(/\/([a-z]{2}\/)?learn\/emoji\.js.*/, "/learn/img/world/"), MAX = 160, ONE = /\p{Regional_Indicator}{2}|[^](?:[\p{M}\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]|\u200d[^])*/gu; // one character as people see it, the same as in sync/worker.js
  const fold = s => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/\p{M}/gu, ""), slug = s => fold(s).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const names = l => { try { return new Intl.DisplayNames([l], {type:"region"}); } catch { return null; } }, lang = document.documentElement.lang || "en", own = names(lang), en = names("en"), nameIn = (d, c) => (d?.of(c.toUpperCase()) || c.toUpperCase()).replace(/ \(.*/, "");
  const flagOf = c => String.fromCodePoint(...[...c].map(x => 0x1f1a5 + x.toUpperCase().charCodeAt(0))), codeOf = f => [...f].map(x => String.fromCharCode(x.codePointAt(0) - 0x1f1a5)).join("").toLowerCase(), land = c => NAMES[c] || nameIn(own, c);
  const ALL = LIST.map(l => { const [e, ...n] = l.split(" "); return {e, n, f:n.map(fold)}; }).concat(LANDS.map(c => { const n = [slug(land(c)), c, "flag_" + c, slug(nameIn(en, c)), ...(MORE[c] || "").split(" ").filter(Boolean)]; return {e:flagOf(c), c, n, f:n}; }));
  const exact = q => { q = fold(q); return ALL.find(x => x.f.includes(q)); };
  function find(q, max) { // the best ones first: the whole word, its beginning, the beginning of a part of it, anywhere in it. n: the word that fits, if it gives this one, else the first name; for a flag its country. The code of a country comes second at the latest
    q = fold(q); const rate = n => n === q ? 0 : n.startsWith("flag_") && !q.startsWith("flag") ? 9 : n.startsWith(q) ? 1 : n.includes("_" + q) ? 3 : q.length > 2 && n.includes(q) ? 4 : 9, l = [];
    for (const x of ALL) { const r = x.f.map(rate), best = Math.min(...r), i = r.indexOf(best); if (best < 9) l.push([x.c ? best ? best + .2 : 1.1 : best, {e:x.e, c:x.c, n:x.n[x.c || exact(x.f[i]) !== x ? 0 : i]}]); }
    const out = l.sort((a, b) => a[0] - b[0]).map(r => r[1]), i = out.findIndex(x => x.c === q); if (i > 1) out.splice(1, 0, ...out.splice(i, 1)); return out.slice(0, max);
  }

  /* ---- in a text ---- */
  const beside = s => /(\d|[/@]\S*)$/.test(s); // 12:30:15 is a time, and an address stays as it is
  function put(s) { const re = /:([\p{L}\p{N}_+-]{1,40})(?=:)/gu; let r = "", i = 0, m; while ((m = re.exec(s))) { const x = !beside(s.slice(0, m.index)) && exact(m[1]); if (x) { r += s.slice(i, m.index) + x.e; i = ++re.lastIndex; } } return r + s.slice(i); }
  const picture = c => `<img class="eflag" src="${PATH}${c}.webp" alt="${flagOf(c)}">`, show = h => h.replace(/\p{Regional_Indicator}{2}/gu, f => { const c = codeOf(f); return LANDS.includes(c) ? picture(c) : f; });
  const cut = (s, right, room, max) => { const l = (s.match(ONE) || []).slice(0, Math.max(0, max - (right.match(ONE) || []).length)); let n = right.length + l.join("").length; while (l.length && n > room) n -= l.pop().length; return l.join(""); };

  /* ---- a field with the list. The list lies above everything and never takes the focus ---- */
  let count = 0, open = null;
  function attach(input, room = () => 640, max = MAX) {
    if (input.dataset.emoji) return; const ul = document.createElement("ul"), id = input.dataset.emoji = "emoji" + ++count; let list = [], at = 0, from = -1, shut = -1, was = null; // from: where the colon is, shut: the one whose list was closed
    ul.id = id; ul.className = "emolist"; ul.hidden = true; ul.setAttribute("role", "listbox"); ul.setAttribute("aria-label", "Emojis"); if (ul.showPopover) ul.popover = "manual"; input.after(ul); input.removeAttribute("maxlength");
    for (const [k, v] of Object.entries({role:"combobox", "aria-autocomplete":"list", "aria-haspopup":"listbox", "aria-controls":id, "aria-expanded":"false"})) input.setAttribute(k, v);
    const place = () => { // above the field, on phones in what the keyboard leaves free
      if (!input.isConnected) return close(); const r = input.getBoundingClientRect(), v = window.visualViewport, top = v?.offsetTop || 0, end = top + (v?.height || innerHeight), f = (input.form || input).getBoundingClientRect(), above = r.top - top - 10, below = end - r.bottom - 10, up = above > 100 || above >= below;
      ul.style.maxHeight = Math.max(46, up ? above : below) + "px"; ul.style.left = f.left + "px"; ul.style.width = f.width + "px"; ul.style.top = (up ? r.top - 5 - ul.offsetHeight : r.bottom + 5) + "px";
    };
    const mark = () => { [...ul.children].forEach((e, i) => e.setAttribute("aria-selected", i === at)); const e = ul.children[at]; input.setAttribute("aria-activedescendant", e.id); if (e.offsetTop < ul.scrollTop) ul.scrollTop = e.offsetTop - 4; else if (e.offsetTop + e.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = e.offsetTop + e.offsetHeight - ul.clientHeight + 4; };
    function close() { if (ul.hidden) return; if (ul.isConnected) ul.hidePopover?.(); ul.hidden = true; was = open = null; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    function write(left, right) { input.value = left + right; input.setSelectionRange(left.length, left.length); input.dispatchEvent(new Event("input", {bubbles:true})); }
    function take(i) { const {e} = list[i], right = input.value.slice(input.selectionStart), left = input.value.slice(0, from) + e; close(); write(left, right); }
    function look() {
      const end = input.selectionStart, left = input.value.slice(0, end), m = end === input.selectionEnd && document.activeElement === input && /(?:^|[^\p{L}\p{N}:]):(\p{L}[\p{L}\p{N}_+-]*)$/u.exec(left); from = m ? end - m[1].length - 1 : -1; if (from !== shut) shut = -1;
      const q = m && shut < 0 && !beside(left.slice(0, from)) ? m[1] : ""; if (q && q === was) return; list = q ? find(q, innerWidth < 600 ? 6 : 8) : []; if (!list.length) return close();
      ul.innerHTML = list.map((x, i) => `<li role="option" id="${id}-${i}" data-i="${i}" aria-label="${x.n.replace(/_/g, " ")}"><span>${x.c ? picture(x.c) : x.e}</span>:${x.n}:</li>`).join(""); was = q; at = 0; if (ul.hidden) { ul.hidden = false; ul.showPopover?.(); } open = place; input.setAttribute("aria-expanded", "true"); ul.scrollTop = 0; place(); mark();
    }
    function typed(e) {
      if (!e?.isComposing) { // a keyboard that is still putting a word together must not be disturbed
        const end = input.selectionStart, left = input.value.slice(0, end), right = input.value.slice(end), text = left.endsWith(":") ? put(left) : left, fits = cut(text, right, room(), max); if (fits !== left) return write(fits, right);
      } look();
    }
    input.addEventListener("input", typed); input.addEventListener("compositionend", () => typed()); input.addEventListener("click", look); input.addEventListener("keyup", look); input.addEventListener("blur", close);
    input.addEventListener("keydown", e => {
      if (ul.hidden || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return; const n = list.length;
      if (e.key === "ArrowDown") at = (at + 1) % n; else if (e.key === "ArrowUp") at = (at + n - 1) % n; else if (e.key === "Enter" || e.key === "Tab") take(at); else if (e.key === "Escape") { shut = from; close(); } else return;
      e.preventDefault(); e.stopPropagation(); if (!ul.hidden) mark();
    });
    ul.addEventListener("mousedown", e => e.preventDefault()); ul.addEventListener("click", e => { e.stopPropagation(); const l = e.target.closest("li"); if (l) take(+l.dataset.i); }); typed();
  }
  const again = e => { if (!e?.target?.classList?.contains("emolist")) open?.(); }; addEventListener("scroll", again, true); addEventListener("resize", again); for (const t of ["scroll", "resize"]) window.visualViewport?.addEventListener(t, again);
  return {attach, put, show, find, get on() { return !!open; }};
})();
