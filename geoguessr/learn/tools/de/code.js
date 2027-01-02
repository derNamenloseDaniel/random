/* German: what is more than a text. Used by tools/translate.js
   words    the script learn/words.js of the German pages: nouns with article and plural, labels, other names of places
   scripts  {name: [[what stands in the script after the texts were translated, what stands there instead], ...]}
   pages    the same for a page
   value    values in the data that follow a rule
   said     values in the data that a script puts into German itself when it shows them */
const NOUNS = { // noun: gender, plural
  Kanton:"m Kantone", Hinweis:"m Hinweise", Landkreis:"m Landkreise", Provinz:"f Provinzen", Département:"n Départements", Nummer:"f Nummern", Linie:"f Linien", Schrift:"f Schriften", Buchstabengruppe:"f Buchstabengruppen", Wort:"n Wörter", Kennzeichen:"n Kennzeichen", Paar:"n Paare", Leitpfosten:"m Leitpfosten", Bundesstaat:"m Bundesstaaten", Bundesland:"n Bundesländer", Nationalstraße:"f Nationalstraßen", Regionalstraße:"f Regionalstraßen",
  Straße:"f Straßen", Provinzstraße:"f Provinzstraßen", Stadtstraße:"f Stadtstraßen", Straßenschild:"n Straßenschilder", Präfektur:"f Präfekturen", "US Highway":"m US Highways", Interstate:"f Interstates", "US-Highway":"m US-Highways", Kabupaten:"n Kabupaten", Gebiet:"n Gebiete", Zone:"f Zonen", Vorwahl:"f Vorwahlen", Endung:"f Endungen", Ländercode:"m Ländercodes", Insel:"f Inseln", Inselgruppe:"f Inselgruppen", Region:"f Regionen", "alte Provinz":"f alte Provinzen", Land:"n Länder", Hauptstadt:"f Hauptstädte", Stadt:"f Städte",
  Schild:"n Schilder", Abspannseil:"n Abspannseile", Mastspitze:"f Mastspitzen", Mast:"m Masten", Flagge:"f Flaggen", Kontinent:"m Kontinente", Teil:"m Teile", Ort:"m Orte", "Größte Stadt":"f größten Städte", Hauptort:"m Hauptorte", Form:"f Formen", Farbe:"f Farben", Sprache:"f Sprachen", Streifen:"m Streifen", Sektor:"m Sektoren", Block:"m Blöcke", Frage:"f Fragen"
};
/* names in the texts that are written differently on the English pages. Together with data.txt: English name -> German name */
const NAMES = { Tenerife:"Teneriffa",
  "Paraguay River":"Río Paraguay", "Paraná River":"Río Paraná", "Uruguay River":"Río Uruguay",
  Galilee:"Galiläa", "Sea of Galilee":"See Genezareth", "Mount Hermon":"Berg Hermon", "Dead Sea":["Totes Meer", "Tote Meer", "Toten Meer"], "Kiryat Shmona":"Kirjat Schmona",
  Tyrol:"Tirol", Carinthia:"Kärnten", Styria:"Steiermark", Vienna:"Wien", "Lower Austria":"Niederösterreich", "Upper Austria":"Oberösterreich", Bavaria:"Bayern", Hesse:"Hessen", Saxony:"Sachsen", "Mecklenburg-Western Pomerania":"Mecklenburg-Vorpommern", "North Rhine-Westphalia":"Nordrhein-Westfalen",
  "Black Forest":"Schwarzwald", "Lake Constance":"Bodensee", "Lake Erie":"Eriesee", "Lake Huron":"Huronsee", "Lake Michigan":"Michigansee", "Lake Ontario":["Ontariosee", "Ontariosees"], "North Sea":"Nordsee", "Lake Lucerne":"Vierwaldstättersee", "Lake Zug":["Zugersee", "Zugersees"], Emirates:["Emirate", "Emiraten"], Rhine:["Rhein", "Rheins"], Alps:"Alpen", Andes:"Anden", Patagonia:"Patagonien",
  Atlantic:"Atlantik", "Atlantic provinces":"Atlantikprovinzen", "Pacific coast":"Pazifikküste", Pacific:["Pazifik", "Pazifikseite", "Pazifikküste"], Caribbean:"Karibik", Gulf:["Golf", "Golfs"], "Gulf coast":"Golfküste", "Gulf of Mexico":["Golf von Mexiko", "Golfs von Mexiko"], "Indian Ocean":["Indischen Ozean", "Indischer Ozean"], "Caspian Sea":["Kaspischen Meer", "Kaspisches Meer", "Kaspische Meer", "Kaspischen Meeres"],
  "Isthmus of Tehuantepec":"Isthmus von Tehuantepec", "Baja California peninsula":"Halbinsel Baja California", US:["USA", "US"], Chinese:["chinesischen", "chinesische"], Cambodian:"Kambodscha", "Hạ Long Bay":"Hạ-Long-Bucht", "Mekong Delta":["Mekongdelta", "Mekongdeltas"], "Red River Delta":"Delta des Roten Flusses", "Red River delta":"Delta des Roten Flusses", "Central Highlands":"Zentrales Hochland",
  "Kruger Park":["Kruger-Park", "Kruger-Parks"], "Kruger park":["Kruger-Park", "Kruger-Parks"], Drakensberg:["Drakensberge", "Drakensbergen"], "Cape provinces":"Kap-Provinzen", "West Coast":["West-Coast-Straße", "Westküste"], "North Island":"Nordinsel", "South Island":"Südinsel", "East Coast":"Ostküste", "Blyde River Canyon":"Blyde-River-Schlucht",
  Appalachians:"Appalachen", Rockies:"Rocky Mountains", Cascades:"Kaskadenkette", "New England":["Neuengland", "Neuenglands"], "Delmarva Peninsula":"Delmarva-Halbinsel", California:"Kalifornien", Florida:["Florida", "Floridas"],
  Basels:"Basel", Appenzells:"Appenzell", Vatican:"Vatikan", Bengal:"Bengalen", Bengali:["Bengalisch", "Bengalisches", "bengalische", "bengalischer"], "Lake Toba":["Tobasee", "Tobasees"], Singapore:"Singapur", "Maluku islands":"Molukken", "North and West Sumatra":"Nord- und Westsumatra", "Fuji river":"Fluss Fuji",
  "Central America":"Mittelamerika", "Congo basin":"Kongobecken", "Baltic states":["baltischen Staaten", "Baltikum"], "East Jerusalem":"Ostjerusalem", Karachi:"Karatschi", "Dar es Salaam":"Daressalam", Benelux:"Benelux-Staaten",
  Mediterranean:["Mittelmeer", "Mittelmeers"], "Mediterranean coast":"Mittelmeerküste", "Mount Fuji":"Fuji", "Mount Aso":"Vulkan Aso", "Lake Biwa":["Biwa-See", "Biwa-Sees"], "Noto peninsula":"Halbinsel Noto", "Oki Islands":["Oki-Inseln"], "Inland Sea":"Inlandsee", "Mexico City":"Mexiko-Stadt", "Sea of Japan":["Japanische Meer", "Japanischen Meer", "Japanisches Meer"], "Black Sea":["Schwarze Meer", "Schwarzen Meer", "Schwarzes Meer"], "Sea of Azov":["Asowsche Meer", "Asowschen Meer", "Asowsches Meer"], Carpathians:"Karpaten", Danube:"Donau", Dnieper:"Dnjepr", Romania:"Rumänien", Moldova:"Moldau", Belarus:"Belarus", Amazon:"Amazonas", "Sea of Marmara":["Marmarameer", "Marmarameers"], "Adriatic coast":"Adriaküste", Adriatic:"Adria", Brittany:"Bretagne", Normandy:"Normandie", Pyrenees:"Pyrenäen", "Lake Titicaca":["Titicacasee", "Titicacasees"], Brazil:"Brasilien", Colombia:"Kolumbien", Bolivia:"Bolivien", Bosnia:"Bosnien", Valais:"Wallis", Castillas:"Kastilien",
  Urals:"Ural", Volga:"Wolga", Caucasus:"Kaukasus", Arctic:["Arktis", "arktischen"], "Arctic Ocean":["Arktischen Ozean", "Arktischer Ozean"], Mongolia:"Mongolei", Siberia:["Sibirien", "Sibiriens"], "Lake Baikal":["Baikalsee", "Baikalsees"], Izhevsk:"Ischewsk", Yakutia:["Jakutien", "Jakutiens"], Chukotka:"Tschukotka", Kamchatka:"Kamtschatka", Sakhalin:"Sachalin", Khabarovsk:"Chabarowsk", Vladivostok:"Wladiwostok", Kazan:"Kasan", Rostov:"Rostow", Sochi:"Sotschi", Stavropol:"Stawropol", Buryatia:"Burjatien", Tuva:"Tuwa", Nenets:["Nenzen"],
  Scandinavia:"Skandinavien", "Northern Ireland":["Nordirland", "Nordirlands"], Scotland:["Schottland", "Schottlands"], England:"England", Wales:"Wales", "United Kingdom":["Vereinigtes Königreich", "Vereinigte Königreich", "Vereinigten Königreich"], Finland:["Finnland", "Finnlands"], Sweden:["Schweden", "Schwedens"], Russia:["Russland", "Russlands"], "Russian border":"russischen Grenze", "North Cape":["Nordkap", "Nordkaps"], "Atlantic Road":"Atlantikstraße", Canarias:["Canarias", "Kanaren"], Catalunya:["Catalunya", "Katalonien"], "Great Britain":"Großbritannien", Netherlands:["Niederlande", "Niederlanden"], "Iberian Peninsula":["Iberische Halbinsel", "Iberischen Halbinsel"]
};
const words = `
const _de = (() => {
  const N = ${JSON.stringify(NOUNS)}, i = w => "mfn".indexOf((N[w] || "n")[0]), art = (...f) => w => f[i(w)] + " " + w, big = f => w => { const t = f(w); return t[0].toUpperCase() + t.slice(1); };
  const der = art("der", "die", "das"), den = art("den", "die", "das"), LABEL = /*LABELS*/{}, rest = [];
  const WAS = {}, merge = (to, o) => { for (const k in o) if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) && to[k]) merge(to[k], o[k]); else { if (typeof to[k] === "string") { WAS[o[k]] = to[k]; if (Array.isArray(to) && typeof to[1] === "number") WAS[o[k] + "@" + to[1].toFixed(1)] = to[k]; } to[k] = o[k]; } }; // WAS: what a name was in English, for PlaceNames in towns.js. With its place (x), because two can become the same in German
  return {der, den, hat:n => /^(USA|Niederlande|Philippinen|Malediven|Seychellen|Bahamas|Komoren|Salomonen|Färöer|Nördliche Marianen|Vereinigte Arabische Emirate|Illes Balears|Northwest Territories)|[Ii]nseln$| Islands$|^\\S+- und /.test(n) ? "haben" : "hat" /* names in the plural */, Der:big(der), diesen:art("diesen", "diese", "dieses"), diesem:art("diesem", "dieser", "diesem"), Welcher:art("Welcher", "Welche", "Welches"), Gleich:art("Gleicher", "Gleiche", "Gleiches"), rel:w => ["der", "die", "das"][i(w)], pl:w => N[w]?.slice(2) || w,
    ein:(w, c) => (c === "a" ? ["einen", "eine", "ein"] : ["ein", "eine", "ein"])[i(w)] + " " + w, label:t => LABEL[t] || t, was:WAS,
    names(o = _de.o) { _de.o = o; _de.also = o?.also; Object.assign(LABEL, o?.labels); for (const g in o) if (window[g]) { merge(window[g], o[g]); delete o[g]; } } /* what is not loaded yet comes with the second call */,
    also:null, places(P) { const add = o => { for (const [a, bs] of Object.entries(_de.also || {})) for (const b of [].concat(bs)) if (o[a] && !o[b]) o[b] = o[a]; }; add(P.all); for (const k in P.at) add(P.at[k]); return P; }}; // places are found by their German names too
})();`;

const PLACES = { // towns and regions with a name of their own in German
  italy:{"Genoa":"Genua", "Milan":"Mailand", "Venice":"Venedig", "Florence":"Florenz", "Rome":"Rom", "Naples":"Neapel", "Trieste":"Triest", "Trento":"Trient", "Bolzano":"Bozen", "Merano":"Meran", "Bressanone":"Brixen", "Mantua":"Mantua", "Padua":"Padua", "Siracusa":"Syrakus", "Taranto":"Tarent", "Sicily":"Sizilien", "Calabria":"Kalabrien", "Sardinia":"Sardinien", "Lombardy":"Lombardei", "Lazio":"Latium", "Liguria":"Ligurien", "Piedmont":"Piemont", "Aosta Valley":"Aostatal", "Tuscany":"Toskana", "Friuli Venezia Giulia":"Friaul-Julisch Venetien", "Veneto":"Venetien", "Trentino-South Tyrol":"Trentino-Südtirol", "Marche":"Marken", "Umbria":"Umbrien", "Apulia":"Apulien", "Campania":"Kampanien", "Abruzzo":"Abruzzen"},
  france:{"Strasbourg":"Straßburg", "Nice":"Nizza", "Mulhouse":"Mülhausen", "Corsica":"Korsika"},
  "departments-france":{"Strasbourg":"Straßburg", "Nice":"Nizza", "Mulhouse":"Mülhausen", "Corsica":"Korsika", "Channel":"Ärmelkanal", "Rhône":"Rhone", "Alsace":"Elsass", "High Alps":"Hochalpen", "Geneva":"Genf", "Lake Geneva":"Genfersee", "Swiss":"Schweizer", "Spain":"Spanien", "Italy":"Italien", "Belgium":"Belgien", "Germany":"Deutschland", "Luxembourg":"Luxemburg", "Belgian":"belgischen", "Loire and Haute-Loire":"Loire und Haute-Loire"},
  botswana:{"Okavango Delta":"Okavangodelta"}, namibia:{"Botswana":"Botsuana"}, "road-numbers-botswana":{"South Africa":"Südafrika"}, "road-numbers-namibia":{"Orange River":"Oranje"},
  ghana:{"Lake Volta":"Voltasee", "Ivory Coast":"Elfenbeinküste"},
  "postal-codes-kenya":{"Lake Victoria":"Victoriasee", "Lake Turkana":"Turkanasee", "Ethiopia":"Äthiopien", "Tanzania":"Tansania", "South Sudan":"Südsudan"},
  "states-nigeria":{"Lake Chad":"Tschadsee", "Niger Delta":"Nigerdelta", "Cameroon":"Kamerun", "Chad":"Tschad"},
  greece:{"Athens":"Athen", "Piraeus":"Piräus", "Corfu":"Korfu", "Crete":"Kreta", "Rhodes":"Rhodos", "Corinth":"Korinth", "Peloponnese":"Peloponnes", "Thessaly":"Thessalien", "Aegean Sea":"Ägäis", "Santorini":"Santorin", "Albania":"Albanien", "North Macedonia":"Nordmazedonien", "Bulgaria":"Bulgarien", "Turkey":"Türkei", "Italy":"Italien"},
  croatia:{"Dalmatia":"Dalmatien", "Slavonia":"Slawonien", "Istria":"Istrien", "Split-Dalmatia":"Split-Dalmatien", "Požega-Slavonia":"Požega-Slawonien", "Vukovar-Srijem":"Vukovar-Syrmien", "Hungary":"Ungarn", "Slovenia":"Slowenien", "Serbia":"Serbien", "Italy":"Italien", "Bosnia and Herzegovina":"Bosnien und Herzegowina", "Bosnia":"Bosnien"},
  slovakia:{"Danube":"Donau", "High Tatras":"Hohe Tatra", "Tatras":"Tatra"},
  kazakhstan:{"Shymkent":"Schymkent", "Pavlodar":"Pawlodar", "Petropavl":"Petropawl", "Kokshetau":"Kokschetau", "Kostanay":"Kostanai", "Semey":"Semei", "Oskemen":"Öskemen", "Taraz":"Taras", "Kyzylorda":"Kysylorda", "Zhezkazgan":"Scheskasgan", "Balkhash":"Balchasch", "Syr Darya":"Syrdarja", "Uzbekistan":"Usbekistan", "Russia":"Russland"},
  kyrgyzstan:{"Bishkek":"Bischkek", "Osh":"Osch", "Chüy":"Tschüi", "Jalal-Abad":"Dschalal-Abad", "Cholpon-Ata":"Tscholponata", "Kazakhstan":"Kasachstan", "Uzbekistan":"Usbekistan", "Tajikistan":"Tadschikistan"},
  georgia:{"Tbilisi":"Tiflis", "Kutaisi":"Kutaissi", "Rustavi":"Rustawi", "Zugdidi":"Sugdidi", "Telavi":"Telawi", "Akhaltsikhe":"Achalziche", "Chiatura":"Tschiatura", "Ozurgeti":"Osurgeti", "Zestaponi":"Sestaponi", "Borjomi":"Bordschomi", "Mtskheta":"Mzcheta", "Tsageri":"Zageri", "Abkhazia":"Abchasien", "Azerbaijan":"Aserbaidschan", "Armenia":"Armenien", "Russia":"Russland", "Turkey":"Türkei"},
  jordan:{"Aqaba":"Akaba", "Salt":"Salt", "Jerash":"Dscharasch", "Ajloun":"Adschlun", "Saudi Arabia":"Saudi-Arabien", "Syria":"Syrien", "Iraq":"Irak", "Egypt":"Ägypten"},
  lebanon:{"Tyre":"Tyros", "Zahle":"Zahlé", "Jounieh":"Dschunija", "Nabatieh":"Nabatija", "Syria":"Syrien"},
  oman:{"Muscat":"Maskat", "Salalah":"Salala", "Sohar":"Suhar", "Khasab":"Chasab", "Al Buraimi":"Al-Buraimi", "Saudi Arabia":"Saudi-Arabien", "UAE":"Emirate", "Iran":"Iran", "Yemen":"Jemen"},
  "united-arab-emirates":{"Sharjah":"Schardscha", "Ajman":"Adschman", "Umm Al Quwain":"Umm al-Qaiwain", "Ras Al Khaimah":"Ras al-Chaima", "Fujairah":"Fudschaira", "Khor Fakkan":"Chor Fakkan", "Saudi Arabia":"Saudi-Arabien", "Oman":"Oman", "Qatar":"Katar", "Iran":"Iran"},
  cyprus:{"Nicosia":"Nikosia", "Larnaca":"Larnaka", "Ayia Napa":"Agia Napa"},
  portugal:{"Lisbon":"Lissabon", "Azores":"Azoren", "Spain":"Spanien", "Tagus":"Tejo"},
  germany:{"Saxony":"Sachsen", "Saxony-Anhalt":"Sachsen-Anhalt", "Thuringia":"Thüringen", "Hesse":"Hessen", "North Rhine-Westphalia":"Nordrhein-Westfalen", "Rhineland-Palatinate":"Rheinland-Pfalz", "Mecklenburg-Western Pomerania":"Mecklenburg-Vorpommern", "Lower Saxony":"Niedersachsen", "Bavaria":"Bayern"}
};
module.exports = { NOUNS, NAMES, PLACES, words,
  scripts:{
    journey:[[`: "earlier"`, `: "früher"`], [`[t.stars, "stars"]`, `[t.stars, "Sterne"]`], [`[t.points, "points"]`, `[t.points, "Punkte"]`]],
    catalog:[[/topic:"Bundesstaaten"(?=, country:"(?:Deutschland|Österreich)")/g, `topic:"Bundesländer"`], ["2-digit", "2-stellig"], ["3-digit", "3-stellig"]],
    profile:[[`toLocaleDateString("en"`, `toLocaleDateString("de"`]],
    overview:[[`[HIST.num(score().total), "points"]`, `[HIST.num(score().total), "Punkte"]`], [`[learned, "learned", `, `[learned, "gelernt", `], 
      [`"written"`, `"geschrieben"`], [`HIST.plural(keep, "day")`, `HIST.plural(keep, "Tag")`]
    ],
    history:[
      [`"today"`, `"heute"`], [`"yesterday"`, `"gestern"`], [`"tomorrow"`, `"morgen"`], [`time(o.ms), "time"`, `time(o.ms), "Zeit"`], [`plural(w.left, "day")`, `plural(w.left, "Tag")`], [`plural(o.kept, "day"), "remembered"`, `plural(o.kept, "Tag"), "gemerkt"`],
      [/plural = \(n, w\) => [^,;]+/, "plural = (n, w) => `${n} ${w}${n === 1 ? \"\" : \"e\"}`"],
      ["`${m.country} ${/^[A-Z][a-z]/.test(m.topic) ? m.topic[0].toLowerCase() + m.topic.slice(1) : m.topic}`", "`${m.country}: ${m.topic}`"]
    ],
    round:[["</b>time</div>", "</b>Zeit</div>"]],
    towns:[[`Cape Town`, `Kapstadt`]],
    related:[["m.topic.toLowerCase()", "m.topic"], [`n + " learned "`, `n + " gelernt "`], [`cat.title + " elsewhere"`, `cat.title + " anderswo"`]],
    teach:[[`now.s.split ? "region" : "group"`, `now.s.split ? "Region" : "Teil"`], [`" , wo es das gibt"`, `", wo es das gibt"`]],
    quiz:[[`" , wo es das gibt"`, `", wo es das gibt"`], [`["northwest", "north", "northeast", "west", "center", "east", "southwest", "south", "southeast"]`, `["Nordwesten", "Norden", "Nordosten", "Westen", "Mitte", "Osten", "Südwesten", "Süden", "Südosten"]`],
      [`", ") + " and " + a.at(-1)`, `", ") + " und " + a.at(-1)`], [`L.thing || "sign"`, `L.thing || "Schild"`], [`C.stateWord || "state"`, `C.stateWord || (/germany|austria/.test(C.key) ? "Bundesland" : "Bundesstaat")`], [`Cap(C.layers[0].unit[0]) + " map"`, `Cap(C.layers[0].unit[0]).replace("Bundesstaat", "Staaten") + "karte"`], [`Cap(C.layers[0].clues[0]) + " map"`, `Cap(C.layers[0].clues[0]) + "karte"`],
      ['["Von", v.from]', '["From", v.from]'], ['["Über", ', '["Via", '], ['["Nach", v.to]', '["To", v.to]'], // the names of the rows are ids, see mentions.js
      ["<td>${esc(a)}</td><td>${b.h ?", "<td>${esc(_de.label(a))}</td><td>${b.h ?"], ["`${name}: ${part}`", "`${_de.label(name)}: ${part}`"]
    ],
    mentions:[
      ["const P = window.LEARN_PLACES || {all:{}, at:{}}", "const P = _de.places(window.LEARN_PLACES || {all:{}, at:{}})"], ["(?: to ", "(?: bis "],
      ["(?:digits?|at a time|states|together|parts|more|minutes)", "(?:Ziffern?|auf einmal|Bundesstaaten|Bundesländer|Provinzen|Vorwahlen|Länder|Gebiete|zusammen|Teile|weitere|Minuten)"]
    ],
    refs:[["window.LEARN_PLACES?.all", "(window.LEARN_PLACES && _de.places(LEARN_PLACES).all)"], ["(?: to ", "(?: bis "]],
    "map-quiz":[
      [`wayName(w, " to ")`, `wayName(w, " bis ")`],
      [`", ") + " and " + a.at(-1)`, `", ") + " und " + a.at(-1)`], [">2-digit<", ">2-stellig<"], [">3-digit<", ">3-stellig<"], ["${mode}-digit", "${mode}-stellig"], [`["r", "river"]`, `["r", "Fluss"]`], [`"code" : "codes"`, `"Vorwahl" : "Vorwahlen"`],
      // the borders of the data are named "A and B"
      ['.join(" and ")', '.join(" und ")'], ['by = " and "', 'by = " und "'], ["`Meist zwischen ${b.p[0][0]}`", '`Meist zwischen ${b.p[0][0].replace(" and ", " und ")}`']
    ],
    picker:[[`{ok:"done"`, `{ok:"geschafft"`], [`", ") + " and " + a.at(-1)`, `", ") + " und " + a.at(-1)`]]
  },
  labels:{From:"Von", Via:"Über", To:"Nach"},
  pages:{
    "phone-codes-argentina":[['"Patagonia":[', '"Patagonien":[']],
    "phone-codes-vietnam":[["alias:{", 'alias:{"Hạ-Long-Bucht":"Hạ Long", "Roten Flusses":"Red River", "Roten Fluss":"Red River", ']],
    "world":[['thing:"flag"', 'thing:"Flagge"']], // by:"flag" of a slide is a key
    "provinces-vietnam":[[/m\[0\] === "[^"]*"/, 'm[0] === "Now in"'], ['.join(" and ")', '.join(" und ")']] // the names of the rows are ids
  },
  value(v, k, page) {
    const names = PLACES[/^phone-codes-(\w+)$/.exec(page)?.[1]]; if (names && !/\d/.test(v)) { const l = v.split(", "); if (l.some(n => names[n]) && l.every(n => names[n] || !/ (and|with|up) |^(and|with|up) /.test(n))) return l.map(n => names[n] || n).join(", "); } // lists of towns and regions
    const more = k.startsWith("more:"); if (!more && !/^(from|to|via)$/.test(k)) return;
    let m; if (m = /^(.*) at the start$/.exec(v)) return "beginnt mit " + m[1].replace(/ to /g, " bis ");
    if (more && (/^\d+ to \d+$/.test(v) || k === "more:Also" && / to /.test(v) && !/,.*(road|code)/.test(v) && /^highways/.test(page))) return v.replace(/ to /g, " bis ").replace(/Cape Town/g, "Kapstadt");
    if (/^[NR]\d+ (north|south|east|west) of |^[NR]\d+ near /.test(v)) return v.replace(/(north|south|east|west) of/, (m, a) => ({ north:"nördlich", south:"südlich", east:"östlich", west:"westlich" })[a] + " von").replace(" near ", " bei ");
  },
  said:(v, k, page) => k === "p" && /^phone-codes-(argentina|vietnam)$/.test(page) && /^\S.* and \S[^.]*$/.test(v), // a border, "A and B": map-quiz.js writes "und", see above
  keep:(t, f) => f === "mentions" && t.key === "Official capital"
};
