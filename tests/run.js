// Browser tests of the learnable maps.
//   node run.js [--live] [suite ...]     no suite = all of them; one after the other, at low priority
// --live tests the published pages instead of the files in this repo. Chrome is taken from the CHROME variable or its usual place on Windows.
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), { pathToFileURL } = require("url");
const SUITES = { // name: file, extra argument
  lesson_ar: ["teach_test.js", "ar"], lesson_vn: ["teach_test.js", "vn"], chapters: ["chap_test.js"],
  lessons_1: ["lessons_test.js", "districts-germany,states-germany,states-usa,states-mexico,states-brazil,provinces-vietnam,cantons-switzerland,states-austria,provinces-canada"],
  lessons_2: ["lessons_test.js", "highway-signs-usa,highway-signs-canada,highways-usa,highways-south-africa,highways-norway,phone-codes-brazil,phone-codes-mexico,phone-codes-south-africa,phone-codes-russia,phone-codes-vietnam-old"],
  moving: ["moving_test.js"], // the move to another address: two sites on this computer, starts the store too
  lessons_3: ["lessons_test.js", "pole-plates-japan,poles-indonesia,poles-india,languages-india"],
  lessons_4: ["lessons_test.js", "provinces-indonesia,kabupaten-indonesia,provinces-philippines,clues-indonesia,clues-india,clues-australia,world"], lessons_5: ["lessons_test.js", "provinces-spain,road-letters-spain,provinces-peru,road-lines-world"], lessons_japan: ["lessons_test.js", "prefectures-japan,phone-codes-japan"], lessons_france: ["lessons_test.js", "departments-france"], lessons_6: ["lessons_test.js", "writing-world,plates-world,bollards-world,poles-world,pairs-world"], lessons_chevrons: ["lessons_test.js", "chevrons-world", "1440,390,320"],
  lessons_7: ["lessons_test.js", "road-numbers-ireland,road-numbers-britain,road-numbers-poland,road-numbers-finland,road-numbers-thailand"], digits: ["quiz_test.js", "learnable-road-numbers-ireland.html", "learnable-road-numbers-britain.html", "learnable-road-numbers-poland.html", "learnable-road-numbers-finland.html", "learnable-road-numbers-thailand.html"],
  lessons_8: ["lessons_test.js", "phone-codes-turkey,phone-codes-thailand,phone-codes-germany"], lessons_9: ["lessons_test.js", "phone-codes-france,phone-codes-italy"],
  lessons_codes: ["lessons_test.js", "phone-codes-spain,country-codes-world"], codes_spain: ["quiz_test.js", "learnable-phone-codes-spain.html"], codes_world: ["clue_test.js", "learnable-country-codes-world.html@end", "learnable-country-codes-world.html@call", "learnable-country-codes-world.html@mix"],
  quiz_phone_4: ["quiz_test.js", "learnable-phone-codes-turkey.html", "learnable-phone-codes-thailand.html"], quiz_phone_5: ["quiz_test.js", "learnable-phone-codes-germany.html"], quiz_phone_6: ["quiz_test.js", "learnable-phone-codes-france.html", "learnable-phone-codes-italy.html"],
  clues: ["clue_test.js", "learnable-clues-indonesia.html", "learnable-clues-india.html", "learnable-road-lines-world.html@special", "learnable-clues-australia.html@sign"], writing: ["clue_test.js", "learnable-writing-world.html@script", "learnable-writing-world.html@letter", "learnable-writing-world.html@street"], plates: ["clue_test.js", "learnable-plates-world.html@plate", "learnable-plates-world.html@both"], bollards: ["clue_test.js", "learnable-bollards-world.html@easy", "learnable-bollards-world.html@middle", "learnable-bollards-world.html@hard"], chevrons: ["clue_test.js", "learnable-chevrons-world.html@easy", "learnable-chevrons-world.html@pairs"], chevrons_all: ["chevrons_test.js"], poles: ["clue_test.js", "learnable-poles-world.html@easy", "learnable-poles-world.html@middle", "learnable-poles-world.html@hard"], pairs: ["clue_test.js", "learnable-pairs-world.html@asia", "learnable-pairs-world.html@europe", "learnable-pairs-world.html@america"], write: ["write_test.js"], // clue maps; flags, written answers and several capitals
  rounds: ["all3_test.js"], picks_1: ["pick_test.js", "flags,parts,plates,lesson"], picks_2: ["pick_test.js", "kinds"], // what the wrong pick looks like
  page_ar: ["learn_test.js", "ar"], page_vn: ["learn_test.js", "vn"], overview: ["over_test.js"], world_map: ["atlas_test.js"], world: ["world_test.js"], rush: ["rush_test.js"], likes: ["likes_test.js"], pictures: ["look_test.js"], level: ["level_test.js"],
  names_1: ["mention_test.js", "highway,cantons,canada"], names_2: ["mention_test.js", "phone-codes,languages,pole"], names_3: ["mention_test.js", "states,districts,departments,provinces,road-letters,kabupaten,clues,world,road-lines,writing,plates-w,plates-u,country-codes,bollards,chevrons,poles-w,pairs-w,road-numbers"], // every place named in a text
  address: ["address_test.js"], refs_1: ["refs_test.js", "argentina1440,argentina1440road,argentina390"], refs_2: ["refs_test.js", "vietnam1440,vietnam1440road,vietnam390"], cities: ["mark_test.js"], sizes: ["size_test.js"], hover: ["hover_test.js"], move: ["move_test.js"], back: ["back_test.js"], clicks_1: ["near_test.js", "argentina"], clicks_2: ["near_test.js", "vietnam"], close: ["close_test.js"], card: ["card_test.js"], glide: ["glide_test.js"], steady_1: ["steady_test.js", "1/4"], steady_2: ["steady_test.js", "2/4"], steady_3: ["steady_test.js", "3/4"], steady_4: ["steady_test.js", "4/4"], result_1: ["result_test.js", "1/4"], result_2: ["result_test.js", "2/4"], result_3: ["result_test.js", "3/4"], result_4: ["result_test.js", "4/4"], score: ["score_test.js"], history: ["history_test.js", "pages"], pictures_1: ["history_test.js", "0"], pictures_2: ["history_test.js", "1"], pictures_3: ["history_test.js", "2"], zone: ["zone_test.js"], eye: ["eye_test.js"], bars: ["bars_test.js"], dots: ["dots_test.js"], pointer: ["pointer_test.js"], four: ["four_test.js"], bubbles: ["tips_test.js"], towntips: ["city_test.js"], version: ["version_test.js"], fresh: ["fresh_test.js"], hard: ["hard_test.js"], mix: ["mix_test.js"], fit_codes: ["fit_test.js", "phone-codes"], fit_roads: ["fit_test.js", "road"], again: ["again_test.js"], nudge: ["nudge_test.js"], zoom: ["zoom_test.js"], journey: ["journey_test.js"], feel: ["feel_test.js"], duel: ["duel_test.js"], preview: ["preview_test.js"], live: ["live_test.js"], live_countries: ["live_test.js", "countries"], high: ["high_test.js"], area: ["area_test.js"], same: ["same_test.js"], told: ["told_test.js"], steps: ["steps_test.js"], green_old: ["green_test.js", "old"], green_1: ["green_test.js", "0"], green_2: ["green_test.js", "1"], green_3: ["green_test.js", "2"], green_4: ["green_test.js", "3"], codes: ["codes_check.js"],
  nav: ["nav_test.js"], // the menu
  daily_1: ["daily_test.js", "days,files,start,midnight,old,oldpals,two,miss,mix,mixstore"], daily_2: ["daily_test.js", "round,reload,store"], daily_3: ["daily_test.js", "pals,palspage"], // the quiz of the day, starts the store too
  tray: ["tray_test.js"], motion: ["motion_test.js"], // movement: once, calm in a round, can be switched off
  spa: ["spa_test.js"], // from page to page while the music goes on
  sound: ["sound_test.js"], // nothing is played, the browser is muted
  overlap_later: ["overlap_test.js", "later"], overlap_share: ["overlap_test.js", "share"], overlap_1: ["overlap_test.js", "proof,sound,mail,area,viewer"], overlap_8: ["overlap_test.js", "nav,tray,daily"], overlap_2: ["overlap_test.js", "codes,brazil,vietnam"], overlap_3: ["overlap_test.js", "argentina,roads"], overlap_4: ["overlap_test.js", "japan,signs,australia"], overlap_5: ["overlap_test.js", "world"], overlap_6: ["overlap_test.js", "photos,overview"], overlap_7: ["overlap_test.js", "every"], overlap_duel: ["overlap_test.js", "duel"], // nothing covers anything, on every size and in both languages. Needs the German pages
  sync: ["sync_test.js"], // several devices, starts the store of sync/ on this computer
  friends_1: ["friends_test.js", "even"], friends_2: ["friends_test.js", "odd"], // the same with friends
  chat: ["chat_test.js"], // messages between friends
  many: ["many_test.js"], points: ["points_test.js"], resume: ["resume_test.js"], boast: ["boast_test.js"], hints: ["hints_test.js"],
  emoji: ["emoji_test.js"], // in the chat of a live duel
  float: ["float_test.js"], // floating texts, and what becomes of a suggestion in a live duel
  later: ["later_test.js"], // the watch list, starts the store too
  use: ["use_test.js"], // how useful each quiz is for GeoGuessr
  next: ["next_test.js"], // the button to the next map when everything is learned
  panel: ["panel_test.js"], // the side panel: what stands in which order, and that nothing in it moves
  go: ["go_test.js"], // the button that starts a quiz, and "Only in GeoGuessr"
  party: ["party_test.js"], party_2: ["party_test.js", "waiting"], // the party: without a quiz, by code and link, up to six people. And the card, settings and snowballs
  load: ["load_test.js"], // six people who send as fast as they may, and a page that was asleep: what is there at once, what moves below the lobby, what stays behind
  cosmetics: ["cosmetics_test.js"], // badges, frames and titles, and how others see them
  honors: ["honor_test.js"], // the titles that only one person has
  data: ["data_check.js"], home: ["home_test.js"], fourth: ["fourth_check.js"], tips: ["fourth_test.js"], old: ["old_test.js"], // data of the pages with quiz.js, no browser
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
const args = process.argv.slice(2), live = args.includes("--live"), names = args.filter(a => !a.startsWith("--")), out = path.join(__dirname, "shots");
if (names.some(n => !SUITES[n])) { console.error("Suites: " + Object.keys(SUITES).join(" ")); process.exit(2); }
const base = live ? require("../geoguessr/learn/tools/site.js").at : pathToFileURL(path.join(__dirname, "..", "geoguessr")).href + "/";
fs.mkdirSync(out, { recursive: true });

const run = name => new Promise(done => {
  const [file, ...extra] = SUITES[name], t0 = Date.now(); let log = "";
  const p = spawn(process.execPath, [path.join(__dirname, file), ...(/_check\.js$/.test(file) ? [] : [require.resolve("puppeteer-core"), base, out]), ...extra]);
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch {}
  const timer = setTimeout(() => { log += "\nFAIL stopped after 4 minutes"; p.kill(); }, 240000);
  p.stdout.on("data", d => log += d); p.stderr.on("data", d => log += d);
  p.on("close", () => {
    clearTimeout(timer); const good = /^ALL PASSED/m.test(log) && !/^FAIL/m.test(log), n = (log.match(/^ok /gm) || []).length;
    console.log(`${good ? "passed" : "FAILED"}  ${name}: ${n} checks in ${Math.round((Date.now() - t0) / 1000)} s`);
    if (!good) console.log(log.split("\n").filter(l => !l.startsWith("ok ")).join("\n").slice(0, 6000));
    done(good);
  });
});
(async () => { let bad = 0; for (const n of names.length ? names : Object.keys(SUITES)) if (!await run(n)) bad++; process.exit(bad ? 1 : 0); })();
