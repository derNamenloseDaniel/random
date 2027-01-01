// Browser tests of the learnable maps.
//   node run.js [--live] [--jobs 4] [--changed] [--quick] [--list] [suite ...]     no suite = all of them; one after the other, at low priority
// --jobs N     N at a time, the longest first (times.json); suites with several pages become one job per page. What fails is printed at once and runs once more alone: only what is red twice counts.
// --changed    the suites for what differs from origin/main. --quick: only those that end within a minute, for a first answer; it names the ones it left out. --list: only say which.
// known_red.txt: checks that were red before, "suite | start of the line after FAIL". They are counted and shown, but are no new fault. One that is green again is named: take it out.
// --live tests the published pages instead of the files in this repo. Chrome is taken from the CHROME variable or its usual place on Windows.
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const SUITES = { // name: file, extra argument
  lesson_ar: ["teach_test.js", "ar"], lesson_vn: ["teach_test.js", "vn"], chapters: ["chap_test.js"],
  lessons_1: ["lessons_test.js", "districts-germany,states-germany,states-usa,states-mexico,states-brazil,provinces-vietnam,cantons-switzerland,states-austria,provinces-canada"],
  lessons_2: ["lessons_test.js", "highway-signs-usa,highway-signs-canada,highways-usa,highways-south-africa,highways-norway,phone-codes-brazil,phone-codes-mexico,phone-codes-south-africa,phone-codes-russia,phone-codes-vietnam-old"],
  big_rounds: ["big_round_test.js"], // the whole map in one round: a break, what was missed, writing, then a real round on GeoGuessr
  lesson_write: ["lesson_write_test.js"], // the lesson with written names, and what is new in a finished lesson
  /* both ways in every lesson of CHANGES (history.js): click it, write it */
  write_1: ["write_all_test.js", "listed,phone,phone-codes-argentina,phone-codes-vietnam,phone-codes-vietnam-old,phone-codes-brazil,phone-codes-russia,phone-codes-greece,phone-codes-ghana,postal-codes-kenya,states-nigeria,phone-codes-croatia,phone-codes-kazakhstan,phone-codes-kyrgyzstan,phone-codes-romania,phone-codes-sweden,de/phone-codes-argentina"],
  write_2: ["write_all_test.js", "special,phone-codes-south-africa,phone-codes-usa,phone-codes-germany,phone-codes-italy,phone-codes-france,phone-codes-south-korea,phone-codes-portugal,phone-codes-czechia,phone-codes-slovakia,phone-codes-colombia,phone-codes-serbia,phone-codes-slovenia,de/phone-codes-germany"],
  write_3: ["write_all_test.js", "phone-codes-spain,phone-codes-mexico,phone-codes-japan,phone-codes-thailand,phone-codes-turkey,road-numbers-britain,road-numbers-finland,road-numbers-ireland,road-numbers-poland,road-numbers-thailand,road-numbers-new-zealand,road-numbers-iceland,road-numbers-denmark,road-numbers-bulgaria,road-numbers-hungary,road-numbers-estonia,de/road-numbers-finland"],
  write_4: ["write_all_test.js", "states-usa,states-germany,states-mexico,states-brazil,cantons-switzerland,departments-france,prefectures-japan,de/states-germany,de/departments-france"],
  write_5: ["write_all_test.js", "provinces-indonesia,provinces-peru,provinces-philippines,provinces-spain,provinces-vietnam,world,de/provinces-vietnam,de/world"],
  search: ["search_test.js"], // what a search engine finds on the published site
  moving: ["moving_test.js"], // the move to another address: two sites on this computer, starts the store too
  lessons_3: ["lessons_test.js", "pole-plates-japan,poles-indonesia,poles-india,languages-india"],
  lessons_4: ["lessons_test.js", "provinces-indonesia,kabupaten-indonesia,provinces-philippines,clues-indonesia,clues-india,clues-australia,world"], lessons_5: ["lessons_test.js", "provinces-spain,road-letters-spain,provinces-peru,road-lines-world"], lessons_japan: ["lessons_test.js", "prefectures-japan,phone-codes-japan"], lessons_france: ["lessons_test.js", "departments-france"], lessons_6: ["lessons_test.js", "writing-world,plates-world,bollards-world,poles-world,pairs-world"], lessons_chevrons: ["lessons_test.js", "chevrons-world", "1440,390,320"],
  lessons_7: ["lessons_test.js", "road-numbers-ireland,road-numbers-britain,road-numbers-poland,road-numbers-finland,road-numbers-thailand,road-letters-malaysia,road-numbers-new-zealand,road-numbers-iceland,road-numbers-denmark,road-numbers-netherlands,road-numbers-belgium,road-letters-chile,road-numbers-latvia,road-numbers-estonia,road-numbers-hungary,road-numbers-bulgaria,road-numbers-ukraine,road-numbers-ecuador,pole-letters-taiwan"], digits: ["quiz_test.js", "learnable-road-numbers-ireland.html", "learnable-road-numbers-britain.html", "learnable-road-numbers-poland.html", "learnable-road-numbers-finland.html", "learnable-road-numbers-thailand.html"], codes_korea: ["quiz_test.js", "learnable-phone-codes-south-korea.html"], roads_zealand: ["quiz_test.js", "learnable-road-numbers-new-zealand.html"], roads_iceland: ["quiz_test.js", "learnable-road-numbers-iceland.html"], letters_malaysia: ["quiz_test.js", "learnable-road-letters-malaysia.html"], codes_colombia: ["quiz_test.js", "learnable-phone-codes-colombia.html"], roads_ukraine: ["quiz_test.js", "learnable-road-numbers-ukraine.html"], roads_ecuador: ["quiz_test.js", "learnable-road-numbers-ecuador.html"], codes_sweden: ["quiz_test.js", "learnable-phone-codes-sweden.html"], codes_kyrgyzstan: ["quiz_test.js", "learnable-phone-codes-kyrgyzstan.html"], codes_kazakhstan: ["quiz_test.js", "learnable-phone-codes-kazakhstan.html"], codes_croatia: ["quiz_test.js", "learnable-phone-codes-croatia.html"], codes_czechia: ["quiz_test.js", "learnable-phone-codes-czechia.html"], codes_slovakia: ["quiz_test.js", "learnable-phone-codes-slovakia.html"], codes_portugal: ["quiz_test.js", "learnable-phone-codes-portugal.html"], codes_greece: ["quiz_test.js", "learnable-phone-codes-greece.html"], codes_africa: ["quiz_test.js", "learnable-postal-codes-kenya.html", "learnable-phone-codes-ghana.html", "learnable-states-nigeria.html"], numbers_denmark: ["quiz_test.js", "learnable-road-numbers-denmark.html"], numbers_netherlands: ["quiz_test.js", "learnable-road-numbers-netherlands.html"], numbers_belgium: ["quiz_test.js", "learnable-road-numbers-belgium.html"], letters_chile: ["quiz_test.js", "learnable-road-letters-chile.html"], numbers_latvia: ["quiz_test.js", "learnable-road-numbers-latvia.html"], codes_lithuania: ["quiz_test.js", "learnable-phone-codes-lithuania.html"], codes_macedonia: ["quiz_test.js", "learnable-phone-codes-north-macedonia.html"], codes_montenegro: ["quiz_test.js", "learnable-phone-codes-montenegro.html"], codes_bosnia: ["quiz_test.js", "learnable-phone-codes-bosnia.html"], numbers_estonia: ["quiz_test.js", "learnable-road-numbers-estonia.html"], codes_slovenia: ["quiz_test.js", "learnable-phone-codes-slovenia.html"], codes_serbia: ["quiz_test.js", "learnable-phone-codes-serbia.html"], numbers_hungary: ["quiz_test.js", "learnable-road-numbers-hungary.html"], numbers_bulgaria: ["quiz_test.js", "learnable-road-numbers-bulgaria.html"], codes_romania: ["quiz_test.js", "learnable-phone-codes-romania.html"], letters_taiwan: ["quiz_test.js", "learnable-pole-letters-taiwan.html"],
  lessons_8: ["lessons_test.js", "phone-codes-turkey,phone-codes-thailand,phone-codes-germany"], lessons_9: ["lessons_test.js", "phone-codes-france,phone-codes-italy"],
  lessons_codes: ["lessons_test.js", "phone-codes-spain,phone-codes-sweden,phone-codes-lithuania,phone-codes-north-macedonia,phone-codes-montenegro,phone-codes-bosnia,phone-codes-slovenia,phone-codes-serbia,phone-codes-croatia,phone-codes-romania,phone-codes-czechia,phone-codes-slovakia,phone-codes-colombia,phone-codes-portugal,phone-codes-greece,phone-codes-ghana,postal-codes-kenya,states-nigeria,phone-codes-south-korea,phone-codes-kazakhstan,phone-codes-kyrgyzstan,country-codes-world"], codes_spain: ["quiz_test.js", "learnable-phone-codes-spain.html"], codes_world: ["clue_test.js", "learnable-country-codes-world.html@end", "learnable-country-codes-world.html@call", "learnable-country-codes-world.html@mix"],
  quiz_phone_4: ["quiz_test.js", "learnable-phone-codes-turkey.html", "learnable-phone-codes-thailand.html"], quiz_phone_5: ["quiz_test.js", "learnable-phone-codes-germany.html"], quiz_phone_6: ["quiz_test.js", "learnable-phone-codes-france.html", "learnable-phone-codes-italy.html"],
  clues: ["clue_test.js", "learnable-clues-indonesia.html", "learnable-clues-india.html", "learnable-road-lines-world.html@special", "learnable-clues-australia.html@sign"], writing: ["clue_test.js", "learnable-writing-world.html@script", "learnable-writing-world.html@letter", "learnable-writing-world.html@street"], plates: ["clue_test.js", "learnable-plates-world.html@plate", "learnable-plates-world.html@both"], bollards: ["clue_test.js", "learnable-bollards-world.html@easy", "learnable-bollards-world.html@middle", "learnable-bollards-world.html@hard"], chevrons: ["clue_test.js", "learnable-chevrons-world.html@easy", "learnable-chevrons-world.html@pairs"], chevrons_all: ["chevrons_test.js"], poles: ["clue_test.js", "learnable-poles-world.html@easy", "learnable-poles-world.html@middle", "learnable-poles-world.html@hard"], pairs: ["clue_test.js", "learnable-pairs-world.html@asia", "learnable-pairs-world.html@europe", "learnable-pairs-world.html@america"], write: ["write_test.js"], // clue maps; flags, written answers and several capitals
  rounds: ["all3_test.js"], picks_1: ["pick_test.js", "flags,parts,plates,lesson"], picks_2: ["pick_test.js", "kinds"], picks_3: ["pick_test.js", "street,has"], // what the wrong pick looks like
  page_ar: ["learn_test.js", "ar"], page_vn: ["learn_test.js", "vn"], overview: ["over_test.js"], world_map: ["atlas_test.js"], world: ["world_test.js"], rush: ["rush_test.js"], likes: ["likes_test.js"], pictures: ["look_test.js"], level: ["level_test.js"],
  names_1: ["mention_test.js", "highway,cantons,canada"], names_2: ["mention_test.js", "phone-codes,languages,pole"], names_3: ["mention_test.js", "states,districts,departments,provinces,road-letters,kabupaten,clues,world,road-lines,writing,plates-w,plates-u,country-codes,bollards,chevrons,poles-w,pairs-w,road-numbers"], // every place named in a text
  address: ["address_test.js"], refs_1: ["refs_test.js", "argentina1440,argentina1440road,argentina390"], refs_2: ["refs_test.js", "vietnam1440,vietnam1440road,vietnam390"], cities: ["mark_test.js"], places_names: ["places_names_test.js", "names"], places_layout: ["places_names_test.js", "layout"], places_pages: ["places_names_test.js", "pages"], sizes: ["size_test.js"], hover: ["hover_test.js"], move: ["move_test.js"], back: ["back_test.js"], clicks_1: ["near_test.js", "argentina"], clicks_2: ["near_test.js", "vietnam"], close: ["close_test.js"], card: ["card_test.js"], glide: ["glide_test.js"], still_1: ["still_test.js", "provinces-canada,states-usa,provinces-spain,states-germany,provinces-vietnam,cities-world"], still_2: ["still_test.js", "highways-usa,road-letters-spain,plates-world,bollards-world"], still_3: ["still_test.js", "phone-codes-argentina,phone-codes-germany,phone-codes-spain,phone-codes-turkey"], lessons_green: ["lessons_test.js", "green,twin"], /* names on the map stay in a quiz; a solved area is no mistake in a lesson */ steady_1: ["steady_test.js", "1/4"], steady_2: ["steady_test.js", "2/4"], steady_3: ["steady_test.js", "3/4"], steady_4: ["steady_test.js", "4/4"], result_1: ["result_test.js", "1/4"], result_2: ["result_test.js", "2/4"], result_3: ["result_test.js", "3/4"], result_4: ["result_test.js", "4/4"], score: ["score_test.js"], best: ["best_test.js"], history: ["history_test.js", "pages"], pictures_1: ["history_test.js", "0"], pictures_2: ["history_test.js", "1"], pictures_3: ["history_test.js", "2"], zone: ["zone_test.js"], eye: ["eye_test.js"], bars: ["bars_test.js"], dots: ["dots_test.js"], pointer: ["pointer_test.js"], four: ["four_test.js"], bubbles: ["tips_test.js"], towntips: ["city_test.js"], version: ["version_test.js"], fresh: ["fresh_test.js"], hard: ["hard_test.js"], mix: ["mix_test.js"], fit_codes: ["fit_test.js", "phone-codes"], fit_roads: ["fit_test.js", "road"], again: ["again_test.js"], nudge: ["nudge_test.js"], zoom: ["zoom_test.js"], journey: ["journey_test.js"], feel: ["feel_test.js"], duel: ["duel_test.js"], preview: ["preview_test.js"], live: ["live_test.js"], live_countries: ["live_test.js", "countries"], high: ["high_test.js"], area: ["area_test.js"], same: ["same_test.js"], told: ["told_test.js"], steps: ["steps_test.js"], green_old: ["green_test.js", "old"], green_1: ["green_test.js", "0"], green_2: ["green_test.js", "1"], green_3: ["green_test.js", "2"], green_4: ["green_test.js", "3"], codes: ["codes_check.js"],
  nav: ["nav_test.js"], app: ["app_test.js"], settings: ["settings_test.js"], // the menu, and every option in one window
  daily_1: ["daily_test.js", "days,files,start,midnight,old,oldpals,two,miss,mix,mixstore"], daily_2: ["daily_test.js", "round,reload,store"], daily_3: ["daily_test.js", "pals,palspage"], daily_4: ["daily_test.js", "calendar,words"], // the quiz of the day, starts the store too
  tray: ["tray_test.js"], motion: ["motion_test.js"], // movement: once, calm in a round, can be switched off
  spa: ["spa_test.js"], // from page to page while the music goes on
  sound: ["sound_test.js"], // nothing is played, the browser is muted
  overlap_later: ["overlap_test.js", "later"], overlap_share: ["overlap_test.js", "share"], overlap_settings: ["overlap_test.js", "settings"], overlap_1: ["overlap_test.js", "proof,sound,mail,area,viewer"], overlap_8: ["overlap_test.js", "nav,tray,daily"], overlap_2: ["overlap_test.js", "codes,brazil,vietnam"], overlap_3: ["overlap_test.js", "argentina,roads"], overlap_4: ["overlap_test.js", "japan,signs,australia"], overlap_5: ["overlap_test.js", "world"], overlap_6: ["overlap_test.js", "photos,overview"], overlap_7: ["overlap_test.js", "every"], overlap_9: ["overlap_test.js", "asia,southam"], overlap_12: ["overlap_test.js", "north"], overlap_10: ["overlap_test.js", "europe"], overlap_11: ["overlap_test.js", "europe2"],  overlap_africa: ["overlap_test.js", "africa"], overlap_duel: ["overlap_test.js", "duel"], // nothing covers anything, on every size and in both languages. Needs the German pages
  runs: ["runs_test.js"], // the rounds before: what is saved, the window, two devices
  sync: ["sync_test.js"], // several devices, starts the store of sync/ on this computer
  friends_1: ["friends_test.js", "even"], friends_2: ["friends_test.js", "odd"], // the same with friends
  chat: ["chat_test.js"], // messages between friends
  many: ["many_test.js"], points: ["points_test.js"], resume: ["resume_test.js"], boast: ["boast_test.js"], hints: ["hints_test.js"],
  emoji: ["emoji_test.js"], // in the chat of a live duel
  float: ["float_test.js"], // floating texts, and what becomes of a suggestion in a live duel
  unseen: ["unseen_test.js"], // the word "New", from the quiz up to the menu
  later: ["later_test.js"], // the watch list, starts the store too
  use: ["use_test.js"], // how useful each quiz is for GeoGuessr
  next: ["next_test.js"], // the button to the next map when everything is learned
  panel: ["panel_test.js"], // the side panel: what stands in which order, and that nothing in it moves
  go: ["go_test.js"], // the button that starts a quiz, and "Only in GeoGuessr"
  party: ["party_test.js"], party_2: ["party_test.js", "waiting"], // the party: without a quiz, by code and link, up to six people. And the card, settings and snowballs
  load: ["load_test.js"], // six people who send as fast as they may, and a page that was asleep: what is there at once, what moves below the lobby, what stays behind
  cosmetics: ["cosmetics_test.js"], // badges, frames and titles, and how others see them
  honors: ["honor_test.js"], // the titles that only one person has
  data: ["data_check.js"], home: ["home_test.js"], due: ["due_test.js"], fourth: ["fourth_check.js"], tips: ["fourth_test.js"], old: ["old_test.js"], // data of the pages with quiz.js, no browser
  language_1: ["language_test.js", "source,pages_1,pages_2"], language_2: ["language_test.js", "start,friends,device"], language_3: ["language_test.js", "errors"], language_4: ["language_test.js", "round_1"], language_5: ["language_test.js", "round_2"], language_6: ["language_test.js", "duel,daily,rest"], language_7: ["language_test.js", "lobby"], language_8: ["language_test.js", "party"], // everything there is on the German pages is clicked, nothing may be English. What is read: language.js, in all suites
  german_flag: ["lang_test.js", "flag,windows"], german_1: ["lang_test.js", "overview,states,cantons,canada,districts"], german_2: ["lang_test.js", "phone,world"], german_3: ["lang_test.js", "road-l,clues,pole,languages,writing,plates-w,plates-u,country-codes,bollards,chevrons,poles-w,pairs-w,road-numbers"], german_4: ["lang_test.js", "highway,departments,provinces-i,provinces-p,provinces-v,kabupaten"], // the pages in another language
  quiz_usa: ["quiz_test.js", "learnable-states-usa.html", "learnable-highway-signs-usa.html"], quiz_usa_roads: ["quiz_test.js", "learnable-highways-usa.html"],
  quiz_codes_usa: ["quiz_test.js", "learnable-phone-codes-usa.html@state"], quiz_codes_usa_city: ["quiz_test.js", "learnable-phone-codes-usa.html@city"], quiz_codes_usa_all: ["quiz_test.js", "learnable-phone-codes-usa.html@all"], quiz_plates_usa: ["quiz_test.js", "learnable-plates-usa.html", "learnable-clues-australia.html@plate"], lessons_usa: ["lessons_test.js", "phone-codes-usa,plates-usa"],
  quiz_america: ["quiz_test.js", "learnable-provinces-canada.html", "learnable-highway-signs-canada.html", "learnable-states-mexico.html", "learnable-states-brazil.html", "learnable-provinces-vietnam.html"],
  quiz_phone_1: ["quiz_test.js", "learnable-phone-codes-mexico.html", "learnable-phone-codes-brazil.html"], quiz_phone_2: ["quiz_test.js", "learnable-phone-codes-south-africa.html", "learnable-phone-codes-vietnam-old.html"], quiz_phone_3: ["quiz_test.js", "learnable-phone-codes-russia.html"],
  quiz_roads: ["quiz_test.js", "learnable-highways-south-africa.html"], quiz_roads_no: ["quiz_test.js", "learnable-highways-norway.html"],
  quiz_asia: ["quiz_test.js", "learnable-pole-plates-japan.html", "learnable-poles-indonesia.html", "learnable-poles-india.html", "learnable-languages-india.html"],
  quiz_indonesia: ["quiz_test.js", "learnable-provinces-indonesia.html", "learnable-kabupaten-indonesia.html"], quiz_philippines: ["quiz_test.js", "learnable-provinces-philippines.html"], quiz_world: ["quiz_test.js", "learnable-world.html"], biggest: ["cities_test.js"], quiz_cities: ["quiz_test.js", "learnable-cities-world.html"], lessons_cities: ["lessons_test.js", "cities-world"], // the biggest cities of every country
  road_lines: ["lines_test.js"], quiz_japan: ["quiz_test.js", "learnable-prefectures-japan.html"], codes_japan: ["quiz_test.js", "learnable-phone-codes-japan.html"], quiz_france: ["quiz_test.js", "learnable-departments-france.html"], quiz_peru: ["quiz_test.js", "learnable-provinces-peru.html"], quiz_spain: ["quiz_test.js", "learnable-provinces-spain.html"], signs_spain: ["clue_test.js", "learnable-road-letters-spain.html@r", "learnable-road-letters-spain.html@i", "learnable-road-letters-spain.html@n", "learnable-road-letters-spain.html@p", "learnable-road-letters-spain.html@c"],
  quiz_europe: ["quiz_test.js", "learnable-states-germany.html", "learnable-districts-germany.html", "learnable-states-austria.html", "learnable-cantons-switzerland.html"],
};
const args = process.argv.slice(2), value = n => { const i = args.indexOf(n); return i < 0 ? 0 : +args.splice(i, 2)[1] || 1; }, jobs = value("--jobs") || 1, live = args.includes("--live"), quick = args.includes("--quick"), out = path.join(__dirname, "shots"), root = path.join(__dirname, "..");
let names = args.filter(a => !a.startsWith("--"));
if (names.some(n => !SUITES[n])) { console.error("Suites: " + Object.keys(SUITES).join(" ")); process.exit(2); }
const base = live ? require("../geoguessr/learn/tools/site.js").at : pathToFileURL(path.join(root, "geoguessr")).href + "/";
fs.mkdirSync(out, { recursive: true });
const read = f => fs.existsSync(path.join(__dirname, f)) ? fs.readFileSync(path.join(__dirname, f), "utf8") : "", TIMES = JSON.parse(read("times.json") || "{}"); // seconds of each job
const KNOWN = read("known_red.txt").split(/\r?\n/).filter(l => l.includes(" | ") && !l.startsWith("#")).map(l => ({ suite: l.split(" | ")[0], text: l.slice(l.indexOf(" | ") + 3), seen: false }));

// one job = one process
const PAGED = { "quiz_test.js": 1, "clue_test.js": 1, "lessons_test.js": 1 };
const jobsOf = name => {
  const [file, ...extra] = SUITES[name]; if (jobs < 2 || !PAGED[file]) return [{ name, suite: name, file, extra }];
  const parts = file === "lessons_test.js" ? extra[0].split(",").map(p => [p, ...extra.slice(1)]) : extra.map(p => [p]);
  return parts.length < 2 ? [{ name, suite: name, file, extra }] : parts.map(p => ({ name: `${name}:${p[0].replace(/^learnable-|\.html/g, "")}`, suite: name, file, extra: p }));
};

// which suites a change needs. Shared files: the suites that use what is in them, on a page of each kind
const FILES = {
  "quiz.js": "still_1 still_2 places_names places_layout quiz_spain signs_spain quiz_europe quiz_america quiz_usa clues writing lessons_5 lessons_4 steady_1 result_1 picks_1 picks_3 settings spa",
  "quiz.css": "places_layout quiz_spain signs_spain clues steady_1 overlap_1",
  "map-quiz.js": "still_3 page_ar page_vn area same four tips refs_1 refs_2 lesson_ar lesson_vn again places_names settings",
  "map-quiz.css": "page_ar page_vn area overlap_1",
  "teach.js": "big_rounds lesson_write write_1 write_2 write_4 write_5 lessons_1 lessons_2 lessons_green", "profile.js": "lesson_write overview points", "lesson.js": "big_rounds rounds write_1 lessons_green lesson_ar lesson_vn chapters steps", "history.js": "history best boast result_1 due points lesson_write runs", "picker.js": "picks_1 picks_2 go many rush overlap_1", "picker.css": "picks_1 go overlap_1",
  "theme.css": "overlap_1 overlap_2 overlap_8 nav eye", "nav.js": "nav app spa back", "app.js": "app", "nav.css": "nav overlap_8", "settings.js": "settings nav overlap_settings", "tips.js": "tips hover pointer", "refs.js": "refs_1 refs_2", "towns.js": "dots cities places_names", "city-tips.js": "cities towntips",
  "party.js": "party party_2 load", "live.js": "live duel party load", "friends.js": "friends_1 friends_2 chat", "daily-page.js": "daily_1 daily_2 daily_3 daily_4", "send.js": "boast", "home.js": "home overview", "lang.js": "language_1 german_flag motion search", "new-site.js": "search moving", "music.js": "sound spa", "sounds.js": "sound", "version.js": "version", "unseen.js": "unseen", "atlas.js": "world_map unseen", "overview.js": "overview unseen due", "related.js": "unseen", "sync.js": "sync best friends_1",
};
const pages = keys => Object.keys(SUITES).filter(s => SUITES[s].slice(1).some(a => a.split(",").some(x => keys.includes(x.replace(/^learnable-|\.html.*$/g, "")))));
function changed() {
  const G = path.join(root, "geoguessr"), git = (...a) => require("child_process").execFileSync("git", ["-c", "core.quotepath=off", ...a], { cwd: root, encoding: "utf8", maxBuffer: 1 << 29, stdio: ["ignore", "pipe", "ignore"] });
  const from = git("merge-base", "origin/main", "HEAD").trim(), list = git("diff", "--name-only", from).split("\n").filter(f => /^(geoguessr\/(?!de\/|go\/)|tests\/)/.test(f)), want = new Set(["data", "version", "language_1"]), open = []; // de/ and go/ are written by the build
  const onlyV = f => { const l = git("diff", "-U0", from, "--", f).split("\n").filter(l => /^[-+](?![-+])/.test(l)), s = c => l.filter(x => x[0] === c).map(x => x.slice(1).replace(/\?v=[\w.]+/g, "")).join("\n"); return s("-") === s("+"); }; // nothing but another ?v= in it
  const all = fs.readdirSync(G).filter(p => /^learnable-.*\.html$/.test(p)).map(p => [p.slice(10, -5), fs.readFileSync(path.join(G, p), "utf8")]);
  for (const f of list) {
    const n = path.basename(f), test = f.startsWith("tests/"); if (/\/(tools|index|preview)\//.test(f) || !/\.(js|css|html)$/.test(n)) continue;
    let hits = [];
    if (test) hits = Object.keys(SUITES).filter(s => SUITES[s][0] === n);
    else if (/\.html$/.test(n)) { if (onlyV(f)) continue; hits = pages([n.replace(/^learnable-|\.html$/g, "")]); }
    else if (/learn\/(data|geo|cities|places|labels)\//.test(f)) hits = pages(all.filter(p => p[1].includes(n)).map(p => p[0]));
    else hits = (FILES[n] || "").split(" ").filter(s => SUITES[s]);
    if (hits.length) hits.forEach(s => want.add(s)); else if (!test) open.push(f);
  }
  if (open.length) console.log("No suite is named for: " + open.join(", ") + ". Choose some yourself.");
  return [...want];
}

if (args.includes("--changed")) names = [...new Set([...names, ...changed()])]; else if (!names.length) names = Object.keys(SUITES);
let list = names.flatMap(jobsOf), left = []; const time = j => TIMES[j.name] ?? 60; // not measured: a minute
if (quick) { left = list.filter(j => time(j) > 60); list = list.filter(j => time(j) <= 60); }
if (jobs > 1) list.sort((a, b) => time(b) - time(a));
if (args.includes("--list")) { console.log(list.map(j => j.name).join(" ")); if (left.length) console.log("left out: " + left.map(j => j.name).join(" ")); process.exit(0); }

const start = Date.now(), run = j => new Promise(done => {
  const t0 = Date.now(); let log = "";
  const p = spawn(process.execPath, [path.join(__dirname, j.file), ...(/_check\.js$/.test(j.file) ? [] : [require.resolve("puppeteer-core"), base, out]), ...j.extra]);
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch {}
  const timer = setTimeout(() => { log += "\nFAIL stopped after 4 minutes"; p.kill(); }, 240000);
  p.stdout.on("data", d => log += d); p.stderr.on("data", d => log += d);
  p.on("close", () => {
    clearTimeout(timer); const s = Math.round((Date.now() - t0) / 1000), reds = log.split(/\r?\n/).filter(l => l.startsWith("FAIL")), old = reds.filter(l => { const k = KNOWN.find(k => k.suite === j.suite && l.slice(4).trim().startsWith(k.text)); if (k) k.seen = true; return k; });
    const fresh = reds.filter(l => !old.includes(l)), whole = /^ALL PASSED/m.test(log) || old.length > 0 && /^\d+ FAILED/m.test(log); // whole: it came to its end
    done({ j, s, log, old, fresh, good: whole && !fresh.length, n: (log.match(/^ok /gm) || []).length });
  });
});
const tell = (r, more = "") => {
  console.log(`${r.good ? "passed" : "FAILED"}  ${r.j.name}: ${r.n} checks in ${r.s} s${r.old.length ? `, ${r.old.length} known red` : ""}${more}`);
  if (!r.good) console.log(r.log.split(/\r?\n/).filter(l => !l.startsWith("ok ") && !r.old.includes(l)).join("\n").slice(0, 6000));
};
(async () => {
  if (jobs > 1) console.log(`${list.length} jobs, ${jobs} at a time`);
  const bad = [], ran = new Set(), queue = [...list], took = {};
  await Promise.all(Array.from({ length: jobs }, async () => { for (let j; j = queue.shift();) { const r = await run(j); ran.add(j.suite); took[j.name] = r.s; tell(r, !r.good && jobs > 1 ? ", runs once more alone at the end" : ""); if (!r.good) bad.push(j); } }));
  let red = bad.length; if (jobs > 1) { red = 0; for (const j of bad) { const r = await run(j); tell(r, r.good ? ", green when alone: it does not like company" : ", red twice"); if (!r.good) red++; } }
  const green = KNOWN.filter(k => !k.seen && ran.has(k.suite)); if (green.length) console.log("Known red, but green now:\n" + green.map(k => `${k.suite} | ${k.text}`).join("\n"));
  if (left.length) console.log(`Left out by --quick (${left.length}): ${left.map(j => j.name).join(" ")}`);
  if (process.env.TIMES) fs.writeFileSync(path.join(__dirname, "times.json"), JSON.stringify(Object.fromEntries(Object.entries({ ...TIMES, ...took }).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + "\n"); // TIMES=1: remember how long each job took
  console.log(`${red ? red + " red" : "all green"}, ${Math.round((Date.now() - start) / 1000)} s`); process.exit(red ? 1 : 0);
})();
