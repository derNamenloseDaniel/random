/* made by learn/tools/translate.js from learn/emoji.js and learn/tools/de/, do not edit */
/* Emojis in a text field: ":joy:" becomes one when the second colon is typed, ":jo" opens a list above the field. live.js loads this when somebody goes into the chat.
     Emoji.attach(input, room, max)   is all a field needs. room(): how many UTF-16 units the receiver takes, 640 without it, max: how many characters, 160 without it (200 in chat.js)
     Emoji.put(text)             the shortcodes in a text, for the moment it is sent
     Emoji.show(html)            flags as our own pictures (img/world), Windows only has two letters for them. html: a text that is escaped already
   At most 160 characters: an emoji is one, even a family or a flag, and is never cut in half. */
window.Emoji = (() => {
  /* the emoji, the name that is shown, then other words for it. The first ones are the best answers to a word that fits several. German: tools/de/ui.txt */
  const LIST = [
    "😂 freudentränen lachen lol tränen joy tears laugh", "❤️ herz liebe heart love red_heart", "🤣 totlachen rofl lachen boden rolling_on_the_floor lmao laugh", "😃 strahlen d fröhlich smiley happy", "😄 lachend fröhlich glücklich smile happy",
    "😁 grinsen zähne grin beaming", "😀 grinsend lächeln grinning", "😆 haha xd lachen laughing satisfied", "😅 puh schwitzen glück_gehabt sweat_smile phew", "🙂 lächeln slight_smile",
    "🙃 kopfüber ironie upside_down", "😉 zwinkern wink", "😊 freuen rot_werden lächeln blush", "😇 unschuldig engel innocent angel halo", "😍 verliebt herzaugen liebe heart_eyes love",
    "🥰 geliebt herzen liebe smiling_face_with_3_hearts loved", "😘 kuss kussmund kissing_heart kiss", "😋 lecker hunger yum tasty", "😛 zunge p stuck_out_tongue tongue", "😜 zunge_zwinkern frech stuck_out_tongue_winking_eye silly",
    "🤪 verrückt zany crazy", "🤨 augenbraue skeptisch raised_eyebrow sus doubt", "🧐 monokel genau monocle inspect", "🤓 streber nerd", "😎 cool sonnenbrille sunglasses",
    "🥳 feiern party partying_face", "😏 schmunzeln süffisant smirk", "😒 genervt unamused", "😔 bedrückt traurig pensive sad", "😟 besorgt worried",
    "😕 verwirrt confused", "🙁 unzufrieden slight_frown", "😩 erschöpft weary", "🥺 bitte_bitte flehen pleading please", "😢 weinen traurig träne cry sad tear",
    "😭 heulen weinen sob crying", "😤 schnauben triumph huff", "😠 sauer angry", "😡 wütend wut rage mad", "🤬 fluchen cursing swearing",
    "🤯 umgehauen kopf_explodiert exploding_head mind_blown", "😳 rot peinlich flushed", "🥵 heiß hot_face hot", "🥶 kalt frieren cold_face freezing", "😱 schreien schock scream shocked",
    "😨 angst fearful", "😓 anstrengend sweat", "🤗 umarmen umarmung hugging hug", "🤔 denken hmm nachdenken thinking think", "🤭 kichern hoppla hand_over_mouth giggle",
    "🤫 psst leise shushing quiet", "🤥 lügen lying liar", "😶 sprachlos no_mouth speechless", "😐 neutral neutral_face", "😑 ausdruckslos expressionless",
    "😬 grimasse unangenehm grimacing awkward", "🙄 augenrollen rolling_eyes eyeroll", "😮 wow o staunen open_mouth", "😲 erstaunt astonished", "🥱 gähnen langweilig yawning bored",
    "😴 schlafen sleeping sleep", "😪 schläfrig sleepy", "🤤 sabbern drooling", "😵 schwindelig dizzy_face", "🤐 geheimnis mund_zu zipper_mouth secret",
    "🥴 benommen woozy", "🤢 übel nauseated", "🤮 kotzen vomiting puke", "😷 maske mask", "🤕 verletzt head_bandage hurt",
    "🤠 cowboy", "😈 teuflisch böse smiling_imp evil", "👻 gespenst geist ghost boo", "💀 totenkopf tot skull dead rip", "☠️ giftig skull_crossbones",
    "👽 außerirdischer alien", "🤖 roboter robot bot", "💩 kacke haufen poop", "🤡 clown", "🙈 nichts_sehen affe see_no_evil",
    "👍 daumen_hoch +1 gut ja thumbsup yes like good", "👎 daumen_runter -1 schlecht nein thumbsdown no dislike bad", "👌 ok okay perfekt ok_hand perfect", "🤌 italienisch pinched_fingers", "✌️ frieden sieg v peace victory",
    "🤞 daumen_drücken glück crossed_fingers luck fingers_crossed", "🤟 hab_dich_lieb love_you_gesture", "🤘 rock metal", "🤙 ruf_an call_me", "👈 links point_left",
    "👉 rechts point_right", "👆 oben point_up_2 up", "👇 unten point_down down", "☝️ zeigefinger point_up", "👋 winken hallo tschüss wave hi hello bye",
    "✋ hand stopp raised_hand stop high_five", "🖖 vulkanier vulcan", "👏 klatschen applaus bravo clap applause", "🙌 jubel hurra raised_hands hooray", "🫶 herz_hände heart_hands",
    "🤝 händedruck gg gutes_spiel handshake deal good_game", "🙏 danke bitte beten pray please thanks thx", "✍️ schreiben writing_hand", "💪 stark muskeln kraft muscle strong flex", "👊 faust punch fist_bump",
    "✊ faust_hoch fist", "👀 augen schauen eyes look", "👁️ auge eye", "🧠 gehirn schlau brain smart", "🤷 schulterzucken keine_ahnung shrug idk dunno",
    "🤦 hand_vor_kopf facepalm", "🙋 melden ich raising_hand me", "🙅 auf_keinen_fall no_good", "🕵️ detektiv detective spy", "🥷 ninja",
    "👑 krone könig crown king queen", "🧑‍🎓 lernen studium student", "🧑‍🏫 unterricht teacher", "🧑‍🚀 weltall astronaut", "🏃 laufen rennen runner running run",
    "🚶 gehen walking", "💃 tanzen dancer dance", "🕺 tänzer man_dancing", "👨‍👩‍👧‍👦 familie family", "💔 herz_gebrochen broken_heart",
    "💯 100 hundert hundred perfect", "💥 bumm knall boom collision", "💦 tropfen sweat_drops", "💨 schnell weg dash fast", "💤 zzz",
    "💡 idee glühbirne bulb idea", "🔥 feuer fire lit hot", "✨ glitzer sparkles", "⭐ stern star", "⚡ blitz zap lightning",
    "🎉 glückwunsch konfetti party tada congrats", "🎈 luftballon balloon", "🎁 geschenk gift present", "🏆 pokal gewonnen trophy win winner", "🥇 erster gold first_place",
    "🥈 zweiter silber second_place silver", "🥉 dritter bronze third_place", "🎯 volltreffer ziel dart bullseye", "🎮 spielen spiel video_game game", "🕹️ joystick",
    "🎲 würfel raten game_die dice guess", "🧩 puzzle jigsaw", "♟️ schach chess_pawn chess", "⚔️ duell schwerter crossed_swords duel vs", "🛡️ schild_schutz shield",
    "🏁 zielflagge ziel checkered_flag finish", "🚩 rote_flagge triangular_flag", "🏳️ weiße_flagge aufgeben white_flag surrender", "🏴‍☠️ piratenflagge pirat pirate_flag pirate", "🏳️‍🌈 regenbogenflagge rainbow_flag pride",
    "⚽ fußball soccer football", "🏀 basketball", "🌍 erde welt afrika earth_africa earth world globe", "🌎 erde_amerika earth_americas", "🌏 erde_asien earth_asia",
    "🗺️ karte weltkarte map world_map", "🧭 kompass compass", "📍 nadel ort round_pushpin pin location", "🏔️ berg mountain_snow mountain", "🌋 vulkan volcano",
    "🏜️ wüste desert", "🏝️ insel island", "🏖️ strand beach", "🏡 zuhause house_with_garden home", "🏠 haus house",
    "🗽 freiheitsstatue statue_of_liberty", "🗼 turm tokyo_tower tower", "🗿 osterinsel moyai easter_island", "⛩️ schrein shinto_shrine", "🕌 moschee mosque",
    "⛪ kirche church", "🛣️ autobahn straße motorway road highway", "🚧 baustelle construction", "🛑 stoppschild stop_sign", "🚦 ampel vertical_traffic_light",
    "🚗 auto red_car car", "🚕 taxi", "🚌 bus", "🚚 lkw truck", "🚜 traktor tractor",
    "🏍️ motorrad motorcycle", "🛺 tuktuk rikscha auto_rickshaw", "🚲 fahrrad bike bicycle", "🚂 dampflok steam_locomotive", "🚄 zug bullettrain_side train",
    "✈️ flugzeug airplane plane", "🚀 rakete rocket", "⛵ boot sailboat boat", "🚢 schiff ship", "☀️ sonne sunny sun",
    "⛅ bewölkt partly_sunny", "☁️ wolke cloud", "🌧️ regen cloud_rain rain", "❄️ schnee snowflake snow", "⛄ schneemann snowman",
    "🌈 regenbogen rainbow", "🌙 mond nacht crescent_moon moon night", "🌊 meer welle ocean wave_water", "🌵 kaktus cactus", "🌴 palme palm_tree",
    "🌲 tanne baum evergreen_tree tree", "🍀 kleeblatt four_leaf_clover", "🌹 rose", "🌸 kirschblüte cherry_blossom", "🌻 sonnenblume sunflower",
    "🐶 hund dog", "🐱 katze cat", "🐰 hase rabbit", "🦊 fuchs fox", "🐻 bär bear",
    "🐼 panda panda_face", "🐨 koala", "🐯 tiger", "🦁 löwe lion_face lion", "🐷 schwein pig",
    "🐸 frosch frog", "🐵 affe monkey_face monkey", "🐧 pinguin penguin", "🦅 adler eagle", "🦉 eule owl",
    "🐴 pferd horse", "🦄 einhorn unicorn", "🐝 biene bee", "🐢 schildkröte langsam turtle slow", "🐍 schlange snake",
    "🐘 elefant elephant", "🦒 giraffe", "🐪 kamel camel", "🦘 känguru kangaroo", "🦙 lama llama",
    "🐬 delfin dolphin", "🐳 wal whale", "🐌 schnecke snail", "☕ kaffee coffee", "🍵 tee tea",
    "🍺 bier beer", "🍻 prost anstoßen beers cheers", "🥂 sekt champagne_glass", "🍷 wein wine_glass wine", "🍕 pizza",
    "🍔 burger hamburger", "🍟 pommes fries", "🥨 brezel pretzel", "🌮 taco", "🍣 sushi",
    "🍿 popcorn", "🎂 geburtstag kuchen birthday cake", "🍫 schokolade chocolate_bar chocolate", "🍎 apfel apple", "🍌 banane banana",
    "🍉 wassermelone watermelon", "🥑 avocado", "🌶️ chili scharf hot_pepper spicy", "🧀 käse cheese", "✅ haken richtig fertig white_check_mark check correct done",
    "❌ x kreuz falsch cross wrong", "❓ frage was question what", "❗ ausrufezeichen wichtig exclamation important", "⁉️ was_zum interrobang", "⚠️ warnung achtung warning",
    "🚫 verboten no_entry_sign forbidden", "🆘 hilfe sos help", "🔔 glocke bell", "🔇 stumm mute", "🎵 musik musical_note music",
    "🎧 kopfhörer headphones", "⏰ wecker alarm_clock", "⏳ sanduhr warten hourglass wait", "⏱️ stoppuhr zeit stopwatch time", "🔍 lupe suchen mag search",
    "📷 kamera camera", "📱 handy phone mobile", "💻 laptop rechner computer", "📚 bücher lernen books study", "📖 buch book",
    "✏️ bleistift pencil", "📈 aufwärts chart_up", "📉 abwärts chart_down", "💰 geld moneybag money", "💎 diamant gem diamond",
    "🔑 schlüssel key", "🔒 schloss lock", "🧳 koffer reisen luggage travel", "💣 bombe bomb", "🔴 kreis_rot red_circle",
    "🟢 kreis_grün green_circle", "🔵 kreis_blau blue_circle", "⬅️ pfeil_links arrow_left", "➡️ pfeil_rechts arrow_right", "⬆️ pfeil_hoch arrow_up",
    "⬇️ pfeil_runter arrow_down", "🔁 nochmal revanche repeat again rematch"
  ];
  const LANDS = "ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et fi fj fk fm fo fr ga gb gd ge gg gh gi gl gm gn gq gr gs gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pn pr ps pt pw py qa ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu ws xk ye za zm zw".split(" "), NAMES = {cd:"DR Kongo", cg:"Republik Kongo", hk:"Hongkong", mo:"Macau", ps:"Palästina", tr:"Türkei"}, MORE = {us:"usa amerika", gb:"uk grossbritannien england_uk", ae:"uae", nl:"holland", cz:"czech_republic", ci:"ivory_coast", mm:"burma"};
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
