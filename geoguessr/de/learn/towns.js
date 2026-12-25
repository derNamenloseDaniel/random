/* made by learn/tools/translate.js from learn/towns.js and learn/tools/de/, do not edit */
/* The dot of a city: its size follows the number of people, capitals of states and provinces (and of countries) get a second ring, like on Google Maps.
   Loaded before quiz.js and map-quiz.js. townDot(name, thousands of people) = {r: radius, cap: has the ring, out: radius with the ring}, in pixels. */
{
  const CAPS = { // by the first word(s) of LEARN.key. Vietnam: the 63 provinces from before July 2025, which the area codes follow
    argentina:"Buenos Aires|La Plata|San Fernando del Valle de Catamarca|Resistencia|Rawson|Córdoba|Corrientes|Paraná|Formosa|San Salvador de Jujuy|Santa Rosa|La Rioja|Mendoza|Posadas|Neuquén|Viedma|Salta|San Juan|San Luis|Río Gallegos|Santa Fe|Santiago del Estero|Ushuaia|San Miguel de Tucumán|Montevideo|Asunción|Santiago",
    brazil:"Brasília|São Paulo|Rio de Janeiro|Fortaleza|Salvador|Belo Horizonte|Manaus|Curitiba|Recife|Goiânia|Porto Alegre|Belém|São Luís|Maceió|Campo Grande|Teresina|João Pessoa|Natal|Cuiabá|Aracaju|Florianópolis|Porto Velho|Macapá|Boa Vista|Rio Branco|Vitória|Palmas",
    mexico:"Mexico City|Guadalajara|Monterrey|Puebla|Toluca|Querétaro|San Luis Potosí|Mérida|Mexicali|Aguascalientes|Cuernavaca|Saltillo|Chihuahua|Villahermosa|Tuxtla Gutiérrez|Hermosillo|Culiacán|Morelia|Xalapa|Oaxaca|Durango|Pachuca|Tepic|La Paz|Campeche|Chetumal|Zacatecas|Colima|Ciudad Victoria|Chilpancingo|Tlaxcala|Guanajuato",
    "south-africa":"Pretoria|Kapstadt|Bloemfontein|Johannesburg|Pietermaritzburg|Polokwane|Mbombela|Kimberley|Mahikeng|Bhisho",
    vietnam:"Hà Nội|Hồ Chí Minh City|Sài Gòn|Hải Phòng|Cần Thơ|Huế|Đà Nẵng|Biên Hòa|Thanh Hóa|Vinh|Nha Trang|Quy Nhơn|Thái Nguyên|Vũng Tàu|Rạch Giá|Bắc Giang|Nam Định|Buôn Ma Thuột|Việt Trì|Thủ Dầu Một|Cà Mau|Long Xuyên|Phan Thiết|Ninh Bình|Sóc Trăng|Bắc Ninh|Quảng Ngãi|Mỹ Tho|Hạ Long|Hà Tĩnh|Đà Lạt|Hải Dương|Bạc Liêu|Tân An|Cao Lãnh|Thái Bình|Phan Rang|Kon Tum|Lạng Sơn|Đồng Hới|Đồng Xoài|Tam Kỳ|Đông Hà|Trà Vinh|Tuy Hòa|Vĩnh Long|Phủ Lý|Tây Ninh|Lào Cai|Bến Tre|Hưng Yên|Vĩnh Yên|Pleiku|Sơn La|Hòa Bình|Tuyên Quang|Yên Bái|Gia Nghĩa|Điện Biên Phủ|Cao Bằng|Hà Giang|Bắc Kạn|Lai Châu|Vị Thanh|Vientiane|Phnom Penh|Bangkok",
    "usa-highways":"Washington|Boise|Sacramento|Phoenix|Salt Lake City|Denver|Cheyenne|Oklahoma City|Bismarck|Des Moines|Little Rock|Jackson|Nashville|Atlanta|Indianapolis|Columbus|Albany|Richmond|Boston|Providence|Raleigh|Hartford|St. Paul|Harrisburg|Baton Rouge|Columbia, SC|Madison|Lansing|Lincoln|Tallahassee|Montgomery|Springfield, IL|Topeka|Concord|Charleston, WV|Santa Fe|Jefferson City|Pierre|Montpelier, VT",
    usa:"Montgomery|Juneau|Phoenix|Little Rock|Sacramento|Denver|Hartford|Dover|Tallahassee|Atlanta|Honolulu|Boise|Springfield|Indianapolis|Des Moines|Topeka|Frankfort|Baton Rouge|Augusta|Annapolis|Boston|Lansing|St. Paul|Jackson|Jefferson City|Helena|Lincoln|Carson City|Concord|Trenton|Santa Fe|Albany|Raleigh|Bismarck|Columbus|Oklahoma City|Salem|Harrisburg|Providence|Columbia|Pierre|Nashville|Austin|Salt Lake City|Montpelier|Richmond|Olympia|Charleston|Madison|Cheyenne",
    canada:"Edmonton|Victoria|Winnipeg|Fredericton|St. John's|Yellowknife|Halifax|Iqaluit|Toronto|Charlottetown|Quebec|Regina|Whitehorse",
    germany:"Berlin|Hamburg|Bremen|Kiel|Hannover|Schwerin|Düsseldorf|Mainz|Saarbrücken|Wiesbaden|Stuttgart|München|Potsdam|Magdeburg|Dresden|Erfurt",
    austria:"Wien|Bregenz|Innsbruck|Salzburg|Linz|St. Pölten|Eisenstadt|Graz|Klagenfurt",
    switzerland:"Zürich|Bern|Luzern|Altdorf|Schwyz|Sarnen|Stans|Glarus|Zug|Fribourg|Solothurn|Basel|Liestal|Schaffhausen|Herisau|Appenzell|St. Gallen|Chur|Aarau|Frauenfeld|Bellinzona|Lausanne|Sion|Neuchâtel|Genève|Delémont",
    india:"Kolkata|Agartala|Dispur|Dhaka|Bengaluru|Imphal|Mumbai|Bhopal|Raipur|Chandigarh|Shillong|Itanagar|Aizawl|Panaji|Gandhinagar|Amaravati|Hyderabad|Gangtok|Thiruvananthapuram|Shimla|Dehradun|Chennai|Patna|Port Blair",
    indonesia:"Jakarta|Serang|Bandung|Pekanbaru|Tanjung Pinang|Semarang|Denpasar|Mataram|Kupang|Manado|Palu|Medan|Padang|Pontianak|Pangkal Pinang|Surabaya|Palangka Raya|Banjarmasin|Samarinda|Banda Aceh|Palembang|Bandar Lampung|Bengkulu|Jambi|Makassar|Mamuju|Kendari|Yogyakarta|Banjarbaru|Tanjung Selor|Gorontalo|Ambon|Sofifi|Manokwari|Sorong|Jayapura|Nabire|Wamena|Merauke",
    japan:"Sapporo|Sendai|Tokyo|Nagoya|Toyama|Osaka|Hiroshima|Takamatsu|Fukuoka|Naha"
  };
  // the bigger ones on maps whose data has no numbers, only as exact as the dot needs: over 1.5 million, over 600,000, over 200,000
  const BIG = ["Tokyo|Osaka|Nagoya|Sapporo|Fukuoka|Toronto|Bengaluru|Mumbai|Bhopal|Kolkata|Hyderabad|Chennai|Patna|Dhaka|Bandung|Semarang|Surabaya|Medan|Palembang|Phoenix",
    "Sendai|Hiroshima|Edmonton|Winnipeg|Chandigarh|Raipur|Dehradun|Thiruvananthapuram|Guwahati|Dispur|Pekanbaru|Denpasar|Padang|Pontianak|Samarinda|Banjarmasin|Serang|Bandar Lampung|Jambi|Makassar|Stuttgart|Düsseldorf|München|Denver|Boston|Austin|Columbus|Indianapolis|Oklahoma City|Nashville",
    "Hannover|Dresden|Magdeburg|Erfurt|Kiel|Wiesbaden|Mainz|Aachen|Freiburg im Breisgau|Graz|Linz|Zürich|Genève|Toyama|Takamatsu|Naha|Halifax|Quebec|Regina|Agartala|Gandhinagar|Shimla|Imphal|Aizawl|Tanjung Pinang|Mataram|Kupang|Manado|Palu|Pangkal Pinang|Palangka Raya|Banda Aceh|Bengkulu|Kendari|Atlanta|Sacramento|Honolulu|Boise|Des Moines|Baton Rouge|St. Paul|Lincoln|Raleigh|Richmond|Madison|Little Rock|Salt Lake City"].map(t => new Set(t.split("|")));
  const key = window.LEARN?.key || "", of = Object.keys(CAPS).filter(k => key.startsWith(k)).sort((a, b) => b.length - a.length)[0], caps = new Set((CAPS[of] || "").split("|"));
  window.townDot = (name, n) => {
    if (!n) n = [1500, 600, 200, 60][BIG.findIndex(s => s.has(name))] || 60; const r = n >= 1500 ? 5.2 : n >= 600 ? 4.4 : n >= 200 ? 3.6 : n >= 60 ? 2.9 : 2.2, cap = caps.has(name);
    return {r, cap, out:r + (cap ? 2.6 : 0)};
  };
}
