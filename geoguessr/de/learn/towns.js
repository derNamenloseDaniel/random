/* made by learn/tools/translate.js from learn/towns.js and learn/tools/de/, do not edit */
/* The dot of a city: its size follows the number of people, capitals of states and provinces (and of countries) get a second ring, like on Google Maps.
   Loaded before quiz.js and map-quiz.js. townDot(name, thousands of people, true = a bigger place has the same name) = {r: radius, cap: has the ring, out: radius with the ring}, in pixels. */
{
  const CAPS = { // by the first word(s) of LEARN.key. Vietnam: the 63 provinces from before July 2025, which the area codes follow
    argentina:"Buenos Aires|La Plata|San Fernando del Valle de Catamarca|Resistencia|Rawson|Córdoba|Corrientes|Paraná|Formosa|San Salvador de Jujuy|Santa Rosa|La Rioja|Mendoza|Posadas|Neuquén|Viedma|Salta|San Juan|San Luis|Río Gallegos|Santa Fe|Santiago del Estero|Ushuaia|San Miguel de Tucumán|Montevideo|Asunción|Santiago",
    brazil:"Brasília|São Paulo|Rio de Janeiro|Fortaleza|Salvador|Belo Horizonte|Manaus|Curitiba|Recife|Goiânia|Porto Alegre|Belém|São Luís|Maceió|Campo Grande|Teresina|João Pessoa|Natal|Cuiabá|Aracaju|Florianópolis|Porto Velho|Macapá|Boa Vista|Rio Branco|Vitória|Palmas",
    mexico:"Mexico City|Guadalajara|Monterrey|Puebla|Toluca|Querétaro|San Luis Potosí|Mérida|Mexicali|Aguascalientes|Cuernavaca|Saltillo|Chihuahua|Villahermosa|Tuxtla Gutiérrez|Hermosillo|Culiacán|Morelia|Xalapa|Oaxaca|Durango|Pachuca|Tepic|La Paz|Campeche|Chetumal|Zacatecas|Colima|Ciudad Victoria|Chilpancingo|Tlaxcala|Guanajuato",
    czechia:"Prag|Plzeň|Karlovy Vary|České Budějovice|Ústí nad Labem|Liberec|Hradec Králové|Pardubice|Jihlava|Brno|Olomouc|Zlín|Ostrava", slovakia:"Bratislava|Trnava|Trenčín|Nitra|Žilina|Banská Bystrica|Prešov|Košice",
    "new-zealand":"Wellington", iceland:"Reykjavík",
    "south-africa":"Pretoria|Kapstadt|Bloemfontein|Johannesburg|Pietermaritzburg|Polokwane|Mbombela|Kimberley|Mahikeng|Bhisho",
    vietnam:"Hà Nội|Hồ Chí Minh City|Sài Gòn|Hải Phòng|Cần Thơ|Huế|Đà Nẵng|Biên Hòa|Thanh Hóa|Vinh|Nha Trang|Quy Nhơn|Thái Nguyên|Vũng Tàu|Rạch Giá|Bắc Giang|Nam Định|Buôn Ma Thuột|Việt Trì|Thủ Dầu Một|Cà Mau|Long Xuyên|Phan Thiết|Ninh Bình|Sóc Trăng|Bắc Ninh|Quảng Ngãi|Mỹ Tho|Hạ Long|Hà Tĩnh|Đà Lạt|Hải Dương|Bạc Liêu|Tân An|Cao Lãnh|Thái Bình|Phan Rang|Kon Tum|Lạng Sơn|Đồng Hới|Đồng Xoài|Tam Kỳ|Đông Hà|Trà Vinh|Tuy Hòa|Vĩnh Long|Phủ Lý|Tây Ninh|Lào Cai|Bến Tre|Hưng Yên|Vĩnh Yên|Pleiku|Sơn La|Hòa Bình|Tuyên Quang|Yên Bái|Gia Nghĩa|Điện Biên Phủ|Cao Bằng|Hà Giang|Bắc Kạn|Lai Châu|Vị Thanh|Vientiane|Phnom Penh|Bangkok",
    "usa-highways":"Washington|Boise|Sacramento|Phoenix|Salt Lake City|Denver|Cheyenne|Oklahoma City|Bismarck|Des Moines|Little Rock|Jackson|Nashville|Atlanta|Indianapolis|Columbus|Albany|Richmond|Boston|Providence|Raleigh|Hartford|St. Paul|Harrisburg|Baton Rouge|Columbia, SC|Madison|Lansing|Lincoln|Tallahassee|Montgomery|Springfield, IL|Topeka|Concord|Charleston, WV|Santa Fe|Jefferson City|Pierre|Montpelier, VT",
    usa:"Montgomery|Juneau|Phoenix|Little Rock|Sacramento|Denver|Hartford|Dover|Tallahassee|Atlanta|Honolulu|Boise|Springfield|Indianapolis|Des Moines|Topeka|Frankfort|Baton Rouge|Augusta|Annapolis|Boston|Lansing|St. Paul|Jackson|Jefferson City|Helena|Lincoln|Carson City|Concord|Trenton|Santa Fe|Albany|Raleigh|Bismarck|Columbus|Oklahoma City|Salem|Harrisburg|Providence|Columbia|Pierre|Nashville|Austin|Salt Lake City|Montpelier|Richmond|Olympia|Charleston|Madison|Cheyenne",
    canada:"Edmonton|Victoria|Winnipeg|Fredericton|St. John's|Yellowknife|Halifax|Iqaluit|Toronto|Charlottetown|Quebec|Regina|Whitehorse",
    germany:"Berlin|Hamburg|Bremen|Kiel|Hannover|Schwerin|Düsseldorf|Mainz|Saarbrücken|Wiesbaden|Stuttgart|München|Potsdam|Magdeburg|Dresden|Erfurt",
    austria:"Wien|Bregenz|Innsbruck|Salzburg|Linz|St. Pölten|Eisenstadt|Graz|Klagenfurt",
    switzerland:"Zürich|Bern|Luzern|Altdorf|Schwyz|Sarnen|Stans|Glarus|Zug|Fribourg|Solothurn|Basel|Liestal|Schaffhausen|Herisau|Appenzell|St. Gallen|Chur|Aarau|Frauenfeld|Bellinzona|Lausanne|Sion|Neuchâtel|Genève|Delémont",
    sweden:"Stockholm|Uppsala|Nyköping|Linköping|Jönköping|Växjö|Kalmar|Visby|Karlskrona|Malmö|Halmstad|Göteborg|Karlstad|Örebro|Västerås|Falun|Gävle|Härnösand|Östersund|Umeå|Luleå",
    kenya:"Nairobi|Mombasa|Kisumu|Nakuru|Eldoret|Nyeri|Kakamega|Garissa|Embu",
    botswana:"Gaborone", namibia:"Windhoek", eswatini:"Mbabane",
    ghana:"Accra|Kumasi|Tamale|Takoradi|Cape Coast|Koforidua|Sunyani|Ho|Bolgatanga|Wa",
    nigeria:"Abuja|Ikeja|Abeokuta|Ibadan|Osogbo|Akure|Ado Ekiti|Benin City|Asaba|Yenagoa|Port Harcourt|Uyo|Calabar|Enugu|Awka|Owerri|Umuahia|Abakaliki|Ilorin|Minna|Lokoja|Lafia|Makurdi|Jos|Sokoto|Birnin Kebbi|Gusau|Katsina|Kano|Dutse|Kaduna|Bauchi|Gombe|Damaturu|Maiduguri|Yola|Jalingo",
    greece:"Athens|Thessaloniki|Patras|Larissa|Heraklion|Ioannina|Komotini|Kozani|Lamia|Tripoli|Corfu|Ermoupoli|Mytilene",
    portugal:"Lisbon|Porto|Braga|Coimbra|Leiria|Setúbal|Funchal|Viseu|Aveiro|Faro|Évora|Guarda|Viana do Castelo|Bragança|Beja|Castelo Branco|Santarém|Portalegre|Ponta Delgada|Vila Real",
    croatia:"Zagreb|Split|Rijeka|Osijek|Zadar|Pula|Slavonski Brod|Karlovac|Varaždin|Šibenik|Sisak|Dubrovnik|Bjelovar|Koprivnica|Vukovar|Požega|Čakovec|Virovitica|Gospić|Krapina",
    denmark:"Copenhagen|Aarhus|Odense|Aalborg|Esbjerg|Herning|Kolding|Vejle|Randers|Viborg|Næstved|Roskilde|Rønne|Nakskov|Svendborg|Nykøbing Falster|Skagen",
    netherlands:"Amsterdam|Haarlem|Den Haag|Utrecht|Middelburg|'s-Hertogenbosch|Maastricht|Arnhem|Zwolle|Lelystad|Leeuwarden|Assen|Groningen",
    belgium:"Brüssel|Antwerpen|Brugge|Gent|Mons|Lüttich|Hasselt|Arlon|Namur|Leuven|Wavre",
    romania:"Bucharest|Suceava|Botoșani|Iași|Piatra Neamț|Bacău|Vaslui|Galați|Focșani|Buzău|Brăila|Tulcea|Constanța|Călărași|Slobozia|Ploiești|Târgoviște|Giurgiu|Alexandria|Pitești|Slatina|Râmnicu Vâlcea|Craiova|Drobeta-Turnu Severin|Târgu Jiu|Deva|Reșița|Timișoara|Arad|Alba Iulia|Oradea|Zalău|Satu Mare|Baia Mare|Bistrița|Cluj-Napoca|Târgu Mureș|Miercurea Ciuc|Sfântu Gheorghe|Brașov|Sibiu",
    serbia:"Belgrade|Novi Sad|Niš|Kragujevac|Subotica|Pančevo|Čačak|Novi Pazar|Zrenjanin|Kraljevo|Leskovac|Kruševac|Valjevo|Šabac|Užice|Vranje|Sombor|Zaječar|Pirot|Kikinda|Bor|Požarevac|Smederevo|Sremska Mitrovica|Jagodina|Prokuplje|Prijepolje",
    slovenia:"Ljubljana|Maribor|Celje|Kranj|Koper|Velenje|Novo mesto|Nova Gorica|Kočevje|Murska Sobota|Jesenice|Postojna|Krško|Trbovlje",
    bosnia:"Sarajevo|Banja Luka|Tuzla|Zenica|Mostar|Bihać|Brčko|Bijeljina|Travnik|Orašje|Goražde|Livno|Široki Brijeg|Mrkonjić Grad|Prijedor|Doboj|Šamac|Zvornik|Pale|Foča|Trebinje",
    montenegro:"Podgorica|Nikšić|Cetinje|Bar|Herceg Novi|Kotor|Budva|Bijelo Polje|Berane|Pljevlja",
    macedonia:"Skopje|Kumanovo|Štip|Kočani|Strumica|Gostivar|Tetovo|Kičevo|Ohrid|Veles|Bitola|Prilep",
    lithuania:"Vilnius|Kaunas|Alytus|Marijampolė|Utena|Šiauliai|Mažeikiai|Tauragė|Panevėžys|Klaipėda|Telšiai",
    latvia:"Riga|Valmiera|Cēsis|Alūksne|Rēzekne|Daugavpils|Jēkabpils|Jelgava|Liepāja|Ventspils|Valka|Gulbene|Madona|Bauska|Kuldīga|Talsi|Tukums|Saldus",
    estonia:"Tallinn|Rakvere|Paide|Rapla|Haapsalu|Narva|Jõgeva|Tartu|Viljandi|Pärnu|Põlva|Võru|Valga|Kuressaare|Kärdla",
    hungary:"Budapest",
    bulgaria:"Sofia", ukraine:"Kyjiw", ecuador:"Quito", colombia:"Bogotá", uruguay:"Montevideo", guatemala:"Guatemala-Stadt", panama:"Panama-Stadt", "costa-rica":"San José", "puerto-rico":"San Juan", bolivia:"La Paz", paraguay:"Asunción",
    chile:"Santiago|Arica|Iquique|Antofagasta|Copiapó|La Serena|Valparaíso|Rancagua|Talca|Chillán|Concepción|Temuco|Valdivia|Puerto Montt|Coyhaique|Punta Arenas",
    india:"Kolkata|Agartala|Dispur|Dhaka|Bengaluru|Imphal|Mumbai|Bhopal|Raipur|Chandigarh|Shillong|Itanagar|Aizawl|Panaji|Gandhinagar|Amaravati|Hyderabad|Gangtok|Thiruvananthapuram|Shimla|Dehradun|Chennai|Patna|Port Blair",
    indonesia:"Jakarta|Serang|Bandung|Pekanbaru|Tanjung Pinang|Semarang|Denpasar|Mataram|Kupang|Manado|Palu|Medan|Padang|Pontianak|Pangkal Pinang|Surabaya|Palangka Raya|Banjarmasin|Samarinda|Banda Aceh|Palembang|Bandar Lampung|Bengkulu|Jambi|Makassar|Mamuju|Kendari|Yogyakarta|Banjarbaru|Tanjung Selor|Gorontalo|Ambon|Sofifi|Manokwari|Sorong|Jayapura|Nabire|Wamena|Merauke",
    philippines:"Manila|Alabel|Antipolo|Bacolod|Balanga|Baler|Bangued|Basco|Batangas City|Bayombong|Boac|Bongao|Bontoc|Borongan|Buluan|Cabadbaran|Cabarroguis|Cagayan de Oro|Calapan|Catarman|Catbalogan|Cebu City|Daet|Datu Odin Sinsuat|Digos|Dipolog|Dumaguete|Iba|Ilagan|Iloilo City|Imus|Ipil|Isulan|Jolo|Jordan|Kabugao|Kalibo|Kidapawan|Koronadal|La Trinidad|Lagawe|Lamitan|Laoag|Legazpi|Lingayen|Lucena|Maasin|Malaybalay|Malita|Malolos|Mambajao|Mamburao|Marawi|Masbate City|Mati|Nabunturan|Naval|Oroquieta|Pagadian|Palayan|Pili|Prosperidad|Puerto Princesa|Romblon|Roxas City|San Fernando|San Jose|Santa Cruz|Siquijor|Sorsogon City|Surigao City|Tabuk|Tacloban|Tagbilaran|Tagum|Tandag|Tarlac City|Tubod|Tuguegarao|Vigan|Virac",
    malaysia:"Kuala Lumpur|George Town|Alor Setar|Kangar|Ipoh|Shah Alam|Seremban|Malacca City|Johor Bahru|Kuantan|Kuala Terengganu|Kota Bharu|Kuching|Kota Kinabalu",
    cambodia:"Phnom Penh|Siem Reap|Battambang|Sihanoukville|Kampong Cham|Poipet|Sisophon|Pursat|Kampong Chhnang|Kampong Speu|Koh Kong|Kampot|Takeo|Prey Veng|Svay Rieng|Kampong Thom|Kratié|Stung Treng|Banlung|Sen Monorom|Pailin|Samraong|Kep|Bavet",
    laos:"Vientiane|Vang Vieng|Luang Prabang|Savannakhet|Pakse|Thakhek|Paksan|Phonsavan|Xam Neua|Muang Xay|Sainyabuli|Luang Namtha|Houayxay|Phongsaly|Salavan|Sekong|Attapeu",
    bhutan:"Thimphu|Paro|Punakha|Phuentsholing|Wangdue|Jakar|Trongsa|Trashigang|Mongar|Samdrup Jongkhar|Gelephu|Samtse|Haa|Zhemgang|Sarpang",
    nepal:"Kathmandu|Pokhara|Bharatpur|Biratnagar|Birgunj|Butwal|Dharan|Janakpur|Nepalgunj|Dhangadhi|Hetauda|Lumbini|Patan|Bhaktapur|Ilam|Lahan|Rajbiraj|Surkhet|Tansen|Jomsom|Mahendranagar|Tulsipur|Malangawa",
    bangladesh:"Dhaka|Chattogram|Khulna|Rajshahi|Sylhet|Cumilla|Rangpur|Mymensingh|Barishal|Jashore|Bogura|Cox's Bazar|Faridpur|Dinajpur|Kushtia|Tangail|Noakhali|Feni|Pabna|Jamalpur|Chandpur|Brahmanbaria|Narayanganj|Tongi|Sirajganj|Satkhira|Patuakhali|Gopalganj|Magura",
    srilanka:"Colombo|Kandy|Galle|Jaffna|Negombo|Trincomalee|Anuradhapura|Batticaloa|Nuwara Eliya|Matara|Ratnapura|Badulla|Kurunegala|Polonnaruwa|Hambantota|Dambulla|Sigiriya|Ella|Hikkaduwa|Mirissa|Tangalle|Bentota|Kalutara|Puttalam|Mannar|Vavuniya|Ampara|Kalmunai|Matale|Chilaw",
    taiwan:"Taipei|Keelung|Taoyuan|Hsinchu|Miaoli|Yilan|Taichung|Changhua|Nantou|Douliu|Chiayi|Tainan|Kaohsiung|Pingtung|Hengchun|Taitung|Hualien|Magong",
    kazakhstan:"Astana|Almaty|Shymkent|Aktobe|Karaganda|Taraz|Kyzylorda|Oral|Pavlodar|Oskemen|Semey|Atyrau|Kostanay|Petropavl|Kokshetau|Aktau|Taldykorgan|Zhezkazgan|Balkhash|Turkistan",
    kyrgyzstan:"Bishkek|Osh|Karakol|Naryn|Talas|Batken|Tokmok|Kara-Balta|Balykchy|Cholpon-Ata|Uzgen|Toktogul|Kyzyl-Kiya|Tash-Kumyr|Kara-Kul|At-Bashy",
    georgia:"Tbilisi|Batumi|Kutaisi|Rustavi|Gori|Poti|Zugdidi|Telavi|Akhaltsikhe|Chiatura|Ozurgeti|Zestaponi|Mestia|Borjomi|Marneuli|Mtskheta|Kobuleti|Gardabani|Oni|Tsageri",
    israel:"Jerusalem|Tel Aviv|Haifa|Beersheba|Ashdod|Netanya|Eilat|Nazareth|Tiberias|Akko|Hadera|Afula|Dimona|Ashkelon|Nablus|Hebron|Kiryat Shmona|Safed|Holon",
    jordan:"Amman|Irbid|Zarqa|Aqaba|Petra|Salt|Madaba|Mafraq|Ma'an|Karak|Jerash|Ajloun|Tafilah|Azraq|Wadi Musa",
    lebanon:"Beirut|Tripoli|Sidon|Tyre|Aley|Nabatieh|Jounieh|Zahle|Arsal|Baalbek|Naqoura|Hermel|Byblos|Bsharri|Batroun|Halba|Anjar|Jezzine|Bint Jbeil|Rashaya|Hasbaya",
    oman:"Muscat|Salalah|Ibri|Rustaq|Sohar|Al Suwaiq|Barka|Al Buraimi|Nizwa|Sur|Bahla|Shinas|Ibra|Khasab|Adam|Thumrait|Haima|Duqm",
    "united-arab-emirates":"Dubai|Abu Dhabi|Sharjah|Al Ain|Ajman|Ras Al Khaimah|Fujairah|Madinat Zayed|Umm Al Quwain|Khor Fakkan|Kalba|Dibba|Ruwais|Al Dhaid|Liwa|Hatta|Ghayathi|Sila|Sweihan",
    cyprus:"Nicosia|Limassol|Larnaca|Paphos|Paralimni|Ayia Napa|Polis|Dali|Troodos|Peristerona|Athienou|Lefkara|Pissouri",
    "south-korea":"Seoul|Suwon|Chuncheon|Hongseong|Cheongju|Jeonju|Andong|Changwon|Jeju City|Incheon|Daejeon|Sejong|Daegu|Ulsan|Busan|Gwangju",
    japan:"Sapporo|Sendai|Tokyo|Nagoya|Toyama|Osaka|Hiroshima|Takamatsu|Fukuoka|Naha"
  };
  // the bigger ones on maps whose data has no numbers, only as exact as the dot needs: over 1.5 million, over 600,000, over 200,000
  const BIG = ["Tokyo|Osaka|Nagoya|Sapporo|Fukuoka|Toronto|Bengaluru|Mumbai|Bhopal|Kolkata|Hyderabad|Chennai|Patna|Dhaka|Bandung|Semarang|Surabaya|Medan|Palembang|Phoenix",
    "Sendai|Hiroshima|Edmonton|Winnipeg|Chandigarh|Raipur|Dehradun|Thiruvananthapuram|Guwahati|Dispur|Pekanbaru|Denpasar|Padang|Pontianak|Samarinda|Banjarmasin|Serang|Bandar Lampung|Jambi|Makassar|Stuttgart|Düsseldorf|München|Denver|Boston|Austin|Columbus|Indianapolis|Oklahoma City|Nashville",
    "Hannover|Dresden|Magdeburg|Erfurt|Kiel|Wiesbaden|Mainz|Aachen|Freiburg im Breisgau|Graz|Linz|Zürich|Genève|Toyama|Takamatsu|Naha|Halifax|Quebec|Regina|Agartala|Gandhinagar|Shimla|Imphal|Aizawl|Tanjung Pinang|Mataram|Kupang|Manado|Palu|Pangkal Pinang|Palangka Raya|Banda Aceh|Bengkulu|Kendari|Atlanta|Sacramento|Honolulu|Boise|Des Moines|Baton Rouge|St. Paul|Lincoln|Raleigh|Richmond|Madison|Little Rock|Salt Lake City"].map(t => new Set(t.split("|")));
  const key = window.LEARN?.key || "", of = Object.keys(CAPS).filter(k => key.startsWith(k)).sort((a, b) => b.length - a.length)[0], caps = new Set((CAPS[of] || "").split("|"));
  window.townDot = (name, n, twin) => {
    if (!n) n = [1500, 600, 200, 60][BIG.findIndex(s => s.has(name))] || 60; const r = n >= 1500 ? 5.2 : n >= 600 ? 4.4 : n >= 200 ? 3.6 : n >= 60 ? 2.9 : 2.2, cap = !twin && (caps.has(name) || typeof _de !== "undefined" && caps.has(_de.was[name])); // Athen is Athens
    return {r, cap, out:r + (cap ? 2.6 : 0)};
  };
}

/* The names of places like on the map of GeoGuessr, which is Google Maps in English: the English name and, where people write with other letters, the local one below it. Names of countries and states: only in English.
   Only what is written on the map in the background. What is asked, learned or was just the answer keeps the name it has in the texts, the local one below it, too.
   On with localStorage "learn.places" = "game" (settings.js), which then sends the event "places". The names are in labels/<file of the map>.js, made by tools/place_names/, and are loaded when they are needed.
   PlaceNames.of(name, x, own) = [first line, second line or nothing], own: the first line stays. PlaceNames.en(name, x) for countries, states and islands, PlaceNames.all(name, x): every way it can be written. x: where it is, two places can have one name. "placenames": draw them again */
{
  const EN = Object.fromEntries("München=Munich|Nürnberg=Nuremberg|Köln=Cologne|Hannover=Hanover|Freiburg=Freiburg im Breisgau|Frankfurt=Frankfurt am Main|Wien=Vienna|Genève=Geneva|Luzern=Lucerne|Sevilla=Seville|Hà Nội=Hanoi|Hải Phòng=Hai Phong|Đà Nẵng=Da Nang|Cần Thơ=Can Tho|Hồ Chí Minh City=Ho Chi Minh City|Sài Gòn=Ho Chi Minh City|Makkah=Mecca|Puebla City=Puebla|León de Los Aldama=León|Medellin=Medellín|Bielsko-Biala=Bielsko-Biała|Fukui-shi=Fukui|Tottori-shi=Tottori|Kashihara-shi=Kashihara|Sandachō=Sanda|Kakogawachō-honmachi=Kakogawa|Chon Buri=Chonburi|Lop Buri=Lopburi|Nikolayevsk-on-Amure=Nikolayevsk-on-Amur".split("|").map(p => p.split("=")));
  const LANDS = Object.fromEntries("Bolivien=Bolivia|Brasilien=Brazil|Kambodscha=Cambodia".split("|").map(p => p.split("="))); // the neighbours that stand in the page itself (C.near in map-quiz.js)
  const FILES = {japan_prefectures:1, russia_phone:1, thailand_phone:1, world:1, india:1}, me = document.currentScript, base = me ? me.src.replace(/\/\w\w\/learn\//, "/learn/").replace(/towns\.js.*/, "labels/") : "";
  const src = [...document.scripts].map(s => /learn\/(?:geo|data)\/([\w-]+)\.js/.exec(s.src)?.[1]).filter(Boolean), file = src.map(k => k.replace(/^india-.*/, "india").replace("thailand-roads", "thailand-phone")).find(k => FILES[k.replace("-", "_")]);
  let on = false, list = null, asked = false; const tell = () => dispatchEvent(new Event("placenames"));
  const was = (t, x) => { const W = typeof _de === "undefined" ? null : _de.was; return !W ? t : W[x === undefined ? t : t + "@" + (x + 1e-6).toFixed(1)] || W[x === undefined ? t : t + "@" + (x - 1e-6).toFixed(1)] || t; };
  const read = () => { try { on = localStorage.getItem("learn.places") === "game"; } catch { on = false; } };
  const load = () => { if (!on || !file || asked) return; asked = true; const s = document.createElement("script"); s.src = base + file + ".js?v=2"; s.onload = () => { list = new Map(window.LEARN_LABELS.split("\n").map(l => { const [k, a, b] = l.split("|"); return [k, [a, b]]; })); tell(); }; s.onerror = () => { asked = false; }; document.head.append(s); };
  const row = (n, x) => list?.get(`${n}@${Math.floor(x + .500001)}`) || list?.get(n);
  window.PlaceNames = {
    know(t, x, n) { if (typeof _de !== "undefined") _de.was[`${t}@${x.toFixed(1)}`] = n; }, /* a name that a page translates itself (daily-page.js) */
    get on() { return on; }, lang: file === "japan-prefectures" ? "ja" : "", en(t, x) { if (!on) return t; const n = was(t, x); return EN[n] || LANDS[n] || n; },
    of(t, x, own) { if (!on) return [t]; const n = was(t, x), e = row(n, x), a = own ? t : e?.[0] || EN[n] || n; return e?.[1] ? [a, e[1]] : [a]; },
    all(t, x) { if (!on) return [t]; const n = was(t, x), e = row(n, x); return [...new Set([t, n, e?.[0], EN[n], e?.[1]])].filter(Boolean); }
  };
  read(); load(); addEventListener("places", () => { read(); load(); tell(); });
}
