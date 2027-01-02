# The simplest clue for each country

Research for one quiz about all 119 countries with official Street View. All clues with sources are in `clues.json`, this file is written by `node tools/plan/clues_check.js --write`.

119 of 119 countries: 117 sure, 2 not sure, 56 combinations of two or three signs. The check counts for each clue which other countries have all its signs. Lists marked data come from our own data. The others were written by hand for this and hold the countries that matter for the clue, so they can lack a country elsewhere.

## Open: not sure

| Country | Clue | Why |
|---|---|---|
| Northern Mariana Islands | Blue street name signs + wooden poles, signs as in the USA | Both signs come from one guide. Many wooden poles were replaced by concrete after the storms of 2015 and 2018. No free photo of a street name sign was found to check the color. Ask it together with Guam. |
| Bosnia and Herzegovina | Latin and Cyrillic on the same road sign + red arrows in curves | Its own signs were only found on Wikipedia. That Serbia has black arrows comes from Plonk It, which has no page for Bosnia. Places with Cyrillic on the signs are only a part of the country. Ask it together with Serbia, Montenegro and Croatia. |

## Two sources, but the sign that decides was read on one site only

The other source is for the rest of the clue. Nothing speaks against these, but look at some places in the game before the quiz is built. What was only seen in search results is not counted anywhere.

| Country | Clue | Sign |
|---|---|---|
| Ecuador | PARE + round white posts with two red rings | Round, two red rings |
| Peru | PARE + sign posts striped black and white | Sign posts striped black and white |
| Chile | PARE + flat concrete poles with one or two long steps | One or two long steps |
| Uruguay | PARE + three lines in the middle: yellow, white dashes, yellow | White dashes between two yellow lines |
| Mexico | ALTO on the stop sign + concrete poles with eight sides | Concrete with eight sides |
| U.S. Virgin Islands | Signs as in the USA + driving on the left | Road signs as in the USA |
| Australia | White posts: red in front, gray at the back + driving on the left | White, red in front, gray at the back |
| New Zealand | White posts with a red band around them + driving on the left | Red strip around the post |
| Nigeria | English signs + police car behind the Google car | Police car behind the Google car |
| Réunion | French signs on a steep green island | Steep green tropical island |
| Palestine | Arabic + white plates with green characters | Green characters on a white plate |
| United Arab Emirates | Arabic + white plates + sign posts striped black and white | Sign posts striped black and white |
| Sweden | Streets with -gatan and -vägen + yellow arrows on blue in curves | Yellow arrow on blue |
| Denmark | Streets with -vej and -gade + yellow plates only on vans | Yellow only on vans |
| Monaco | French + small plates with blue writing | Small plates, blue on white |
| Germany | Streets with ß (-straße) + yellow town signs | Yellow town signs with black writing |
| San Marino | Italian + plates with blue writing and no strips | White plates with blue characters and no blue strip |
| Bulgaria | Cyrillic with many ъ + blue EU strip on the plate | Blue EU strip on the plate |
| Jersey | Driving on the left + French road names | French road names: La Rue, La Route |

## Another country fits, too

The quiz should accept or never offer these side by side without the second sign.

| Country | Clue | Also fits |
|---|---|---|
| Colombia | PARE on the stop sign + yellow plates on nearly all cars | Peru: Some cars there, mostly taxis and old plates of 1995 to 2009, most are white |
| United States | SPEED LIMIT + two yellow lines in the middle | Guam: Small tropical island, GUAM on the road shield<br>Northern Mariana Islands: Small tropical island<br>American Samoa: Small tropical island, one main road<br>U.S. Virgin Islands: Driving on the left |
| Australia | White posts: red in front, gray at the back + driving on the left | Christmas Island: Belongs to Australia and has the same signs, look for crabs |
| São Tomé and Príncipe | Portuguese + black plates | Macau: A city with Chinese on all signs, driving on the left |
| Rwanda | Yellow rear plates + driving on the right | Gibraltar: A small town below a huge rock, signs as in Britain<br>France: Only cars from before 2009, signs in French |
| Botswana | Yellow rear plates + yellow lines at the edges | Sri Lanka: Round Sinhala letters on the signs<br>Singapore: A city with tall blocks |
| Namibia | Yellow plates at both ends + driving on the left | Australia: Only in New South Wales, no yellow lines at the edge<br>Christmas Island: Signs with crabs<br>Japan: Only small cars, Japanese signs |
| Turkey | The letters ı, ğ and ş | Cyprus: Only beside Greek, and on few signs |
| Israel | Hebrew | Palestine: Only on Israeli road signs, the shops are in Arabic |
| United Arab Emirates | Arabic + white plates + sign posts striped black and white | Jordan: Rare there, and taxis have a green strip on the plate |
| India | Devanagari + white plates | Nepal: Most plates are red, only new ones are white |
| Bhutan | Dzongkha script + red plates | Nepal: Nepal writes Devanagari, Tibetan only at temples |
| Singapore | Rows of tall blocks with big numbers + black plates | Macau: Chinese and Portuguese on all signs |
| United Kingdom | Driving on the left + yellow rear plates + speed in miles | Isle of Man: Small red strip on the plate<br>Jersey: French road names |
| Belgium | Plates with red characters | Paraguay: Only looks pink, the country is Spanish |
| Portugal | Portuguese (rua) + STOP on the stop sign | São Tomé and Príncipe: Tropical island with black plates, its stop sign was not checked<br>Macau: Chinese on all signs, its stop sign was not checked |
| Gibraltar | Yellow rear plates + English signs + driving on the right | Rwanda: Green hills in Africa |

## More signs that help, not needed for the clue

What one sees of Google's own cars, and other things. All are drawn.

| Country | Sign | Source |
|---|---|---|
| Guatemala | Bars of a roof rack in the picture, below you | https://www.plonkit.net/guatemala |
| Guam | Green street name signs and thick concrete poles | https://www.plonkit.net/guam |
| Ghana | Black tape on the right end of a bar of the roof rack | https://www.plonkit.net/ghana https://en.wikipedia.org/wiki/GeoGuessr |
| Kenya | Black snorkel at the front of the Google car | https://www.plonkit.net/kenya |
| Jordan | Black Google car below you | https://www.plonkit.net/jordan |
| Mongolia | ЗОГС on the stop sign | https://www.plonkit.net/mongolia https://en.wikipedia.org/wiki/Stop_sign |
| Mongolia | Tent and spare wheel on the Google pickup | https://www.plonkit.net/mongolia |

## Signs without a picture of ours

The others are drawn in `geoguessr/learn/img/world-clues` by `learn/tools/clue_signs.py`. For six there is a real photo, too, with its author in `data/world-clues-photos.js`. These stay text, because the picture would be a brand or nothing free was found:

| Sign | For |
|---|---|
| The name Safaricom on shops and walls | Kenya |

## All clues

| Country | Clue | German | |
|---|---|---|---|
| Colombia | PARE on the stop sign + yellow plates on nearly all cars | PARE auf dem Stoppschild + gelbe Kennzeichen an fast allen Autos |  |
| Ecuador | PARE + round white posts with two red rings | PARE + runde weiße Pfosten mit zwei roten Ringen |  |
| Peru | PARE + sign posts striped black and white | PARE + schwarz-weiß gestreifte Schilderpfosten |  |
| Bolivia | PARE + white plates with blue writing | PARE + weiße Kennzeichen mit blauer Schrift |  |
| Chile | PARE + flat concrete poles with one or two long steps | PARE + flache Betonmasten mit ein oder zwei langen Stufen |  |
| Brazil | PARE + Portuguese street names with rua | PARE + portugiesische Straßennamen mit rua |  |
| Paraguay | PARE + road shields with PY, the flag and two digits | PARE + Straßenschilder mit PY, der Flagge und zwei Ziffern |  |
| Uruguay | PARE + three lines in the middle: yellow, white dashes, yellow | PARE + drei Linien in der Mitte: gelb, weiß gestrichelt, gelb |  |
| Argentina | PARE + black dot in the middle of the blurred plate | PARE + schwarzer Punkt in der Mitte des verwischten Kennzeichens |  |
| United States | SPEED LIMIT + two yellow lines in the middle | SPEED LIMIT + zwei gelbe Linien in der Mitte |  |
| Canada | MAXIMUM on the speed sign | MAXIMUM auf dem Tempo-Schild |  |
| Mexico | ALTO on the stop sign + concrete poles with eight sides | ALTO auf dem Stoppschild + achteckige Betonmasten |  |
| Guatemala | ALTO on the stop sign + poles painted pink or green | ALTO auf dem Stoppschild + Masten in Rosa oder Grün |  |
| Costa Rica | ALTO on the stop sign + red taxis | ALTO auf dem Stoppschild + rote Taxis |  |
| Panama | ALTO + no plate at the front of the cars | ALTO + vorn kein Kennzeichen am Auto |  |
| Dominican Republic | PARE + square concrete poles with a top like an L upside down | PARE + eckige Betonmasten, oben wie ein umgedrehtes L |  |
| Greenland | Very long words with q + colorful wooden houses on bare rock | Sehr lange Wörter mit q + bunte Holzhäuser auf kahlem Fels |  |
| Bermuda | White roofs like steps | Weiße Dächer wie Treppen |  |
| Curaçao | Kaya in the street names, with Dutch beside it | Kaya in den Straßennamen, daneben Niederländisch |  |
| Puerto Rico | PARE on the stop sign + signs as in the USA | PARE auf dem Stoppschild + Schilder wie in den USA |  |
| U.S. Virgin Islands | Signs as in the USA + driving on the left | Schilder wie in den USA + Linksverkehr |  |
| Australia | White posts: red in front, gray at the back + driving on the left | Weiße Pfosten: vorn rot, hinten grau + Linksverkehr |  |
| New Zealand | White posts with a red band around them + driving on the left | Weiße Pfosten mit rotem Band rundherum + Linksverkehr |  |
| Guam | Road shield with the word GUAM | Straßenschild mit dem Wort GUAM |  |
| Northern Mariana Islands | Blue street name signs + wooden poles, signs as in the USA | Blaue Straßennamen-Schilder + Holzmasten, Schilder wie in den USA | not sure |
| American Samoa | Signs as in the USA + Samoan words | Schilder wie in den USA + samoanische Wörter |  |
| Christmas Island | Red crabs on the signs | Rote Krabben auf den Schildern |  |
| Tunisia | Black plates + Arabic | Schwarze Kennzeichen + Arabisch |  |
| Senegal | French signs + blue plates | Französische Schilder + blaue Kennzeichen |  |
| Ghana | English signs + taxis with orange fenders | Englische Schilder + Taxis mit orangen Kotflügeln |  |
| Nigeria | English signs + police car behind the Google car | Englische Schilder + Polizeiauto hinter dem Google-Auto |  |
| São Tomé and Príncipe | Portuguese + black plates | Portugiesisch + schwarze Kennzeichen |  |
| Kenya | Nearly square yellow rear plates + the name Safaricom on shops | Hinten fast quadratische gelbe Kennzeichen + der Name Safaricom an Läden |  |
| Uganda | Driving on the left + white minibuses with a blue checkered band | Linksverkehr + weiße Kleinbusse mit blau kariertem Band |  |
| Rwanda | Yellow rear plates + driving on the right | Hinten gelbe Kennzeichen + Rechtsverkehr |  |
| Botswana | Yellow rear plates + yellow lines at the edges | Hinten gelbe Kennzeichen + gelbe Linien am Rand |  |
| Namibia | Yellow plates at both ends + driving on the left | Vorn und hinten gelbe Kennzeichen + Linksverkehr |  |
| South Africa | Yellow lines at the edges + road numbers with N or R | Gelbe Linien am Rand + Straßennummern mit N oder R |  |
| Lesotho | Bare mountains with round huts + road numbers with A | Kahle Berge mit runden Hütten + Straßennummern mit A |  |
| Eswatini | Road numbers with MR | Straßennummern mit MR |  |
| Réunion | French signs on a steep green island | Französische Schilder auf einer steilen grünen Insel |  |
| Turkey | The letters ı, ğ and ş | Die Buchstaben ı, ğ und ş |  |
| Lebanon | Arabic and French + white plates with a blue strip | Arabisch und Französisch + weiße Kennzeichen mit blauem Streifen |  |
| Israel | Hebrew | Hebräisch |  |
| Palestine | Arabic + white plates with green characters | Arabisch + weiße Kennzeichen mit grüner Schrift |  |
| Jordan | Arabic + green strip on the plates of taxis and trucks | Arabisch + grüner Streifen auf den Kennzeichen von Taxis und Lastwagen |  |
| Oman | Arabic + yellow plates | Arabisch + gelbe Kennzeichen |  |
| United Arab Emirates | Arabic + white plates + sign posts striped black and white | Arabisch + weiße Kennzeichen + schwarz-weiß gestreifte Schilderpfosten |  |
| Qatar | Dark red strip with teeth on the plate | Dunkelroter Streifen mit Zacken auf dem Kennzeichen |  |
| Georgia | Georgian script: round letters with loops | Georgische Schrift: runde Buchstaben mit Schlaufen |  |
| Kazakhstan | Cyrillic with ә, ғ, қ and ұ | Kyrillisch mit ә, ғ, қ und ұ |  |
| Kyrgyzstan | Cyrillic + red strip on the plate | Kyrillisch + roter Streifen auf dem Kennzeichen |  |
| India | Devanagari + white plates | Devanagari + weiße Kennzeichen |  |
| Nepal | Devanagari + red plates | Devanagari + rote Kennzeichen |  |
| Bhutan | Dzongkha script + red plates | Dzongkha-Schrift + rote Kennzeichen |  |
| Bangladesh | Bengali letters, even on the plates | Bengalische Buchstaben, auch auf den Kennzeichen |  |
| Sri Lanka | Sinhala: very round letters | Singhalesisch: sehr runde Buchstaben |  |
| Mongolia | White posts like a bowling pin with two red bands | Weiße Pfosten wie ein Kegel mit zwei roten Ringen |  |
| South Korea | Korean: circles and straight lines in square blocks | Koreanisch: Kreise und gerade Striche in eckigen Blöcken |  |
| Japan | Japanese: simple curved letters between Chinese ones | Japanisch: einfache runde Zeichen zwischen chinesischen |  |
| Taiwan | Chinese + driving on the right | Chinesisch + Rechtsverkehr |  |
| Thailand | Thai: letters with small circles | Thailändisch: Buchstaben mit kleinen Kreisen |  |
| Laos | Lao: round letters + driving on the right | Laotisch: runde Buchstaben + Rechtsverkehr |  |
| Cambodia | Khmer: letters with little hooks on top | Khmer: Buchstaben mit kleinen Haken oben |  |
| Vietnam | Latin letters with two accents: ế, ộ, ư, ơ | Lateinische Buchstaben mit zwei Akzenten: ế, ộ, ư, ơ |  |
| Malaysia | BERHENTI on the stop sign + Jalan or Jln in the street names | BERHENTI auf dem Stoppschild + Jalan oder Jln in den Straßennamen |  |
| Singapore | Rows of tall blocks with big numbers + black plates | Reihen hoher Wohnblocks mit großen Nummern + schwarze Kennzeichen |  |
| Indonesia | Jl. in the street names + red and white bands on the poles | Jl. in den Straßennamen + rot-weiße Bänder an den Masten |  |
| Philippines | Jeepneys: long colorful buses, open at the back | Jeepneys: lange bunte Busse, hinten offen |  |
| Hong Kong | Chinese + yellow rear plates | Chinesisch + hinten gelbe Kennzeichen |  |
| Macau | Chinese and Portuguese on all street signs | Chinesisch und Portugiesisch auf allen Straßenschildern |  |
| Iceland | The letter þ | Der Buchstabe þ |  |
| Norway | Yellow line in the middle + the letters ø and å | Gelbe Linie in der Mitte + die Buchstaben ø und å |  |
| Sweden | Streets with -gatan and -vägen + yellow arrows on blue in curves | Straßen mit -gatan und -vägen + gelbe Pfeile auf Blau in Kurven |  |
| Finland | Streets with -katu and -tie, many double letters | Straßen mit -katu und -tie, viele doppelte Buchstaben |  |
| Denmark | Streets with -vej and -gade + yellow plates only on vans | Straßen mit -vej und -gade + gelbe Kennzeichen nur an Lieferwagen |  |
| Estonia | The letter õ + tänav (tn) for street | Der Buchstabe õ + tänav (tn) für Straße |  |
| Latvia | Lines above the vowels (ā, ē, ī) + iela for street | Striche über den Vokalen (ā, ē, ī) + iela für Straße |  |
| Lithuania | The letters ė and ų + g. after the street name | Die Buchstaben ė und ų + g. hinter dem Straßennamen |  |
| United Kingdom | Driving on the left + yellow rear plates + speed in miles | Linksverkehr + hinten gelbe Kennzeichen + Tempo in Meilen |  |
| Ireland | Irish above English on the signs + driving on the left | Irisch über Englisch auf den Schildern + Linksverkehr |  |
| France | French + small blue plate on the poles | Französisch + kleines blaues Schild an den Masten |  |
| Belgium | Plates with red characters | Kennzeichen mit roter Schrift |  |
| Netherlands | Yellow plates + streets with -straat and -weg | Gelbe Kennzeichen + Straßen mit -straat und -weg |  |
| Luxembourg | Yellow plates + French street names with rue | Gelbe Kennzeichen + französische Straßennamen mit rue |  |
| Monaco | French + small plates with blue writing | Französisch + kleine Kennzeichen mit blauer Schrift |  |
| Germany | Streets with ß (-straße) + yellow town signs | Straßen mit ß (-straße) + gelbe Ortsschilder |  |
| Switzerland | Streets with ss (-strasse) + plates without a blue strip | Straßen mit ss (-strasse) + Kennzeichen ohne blauen Streifen |  |
| Austria | German + thin red lines above and below on the plate | Deutsch + dünne rote Linien oben und unten am Kennzeichen |  |
| Liechtenstein | German + black plates | Deutsch + schwarze Kennzeichen |  |
| Poland | The letters ł and ż | Die Buchstaben ł und ż |  |
| Czechia | The letters ř, ě and ů | Die Buchstaben ř, ě und ů |  |
| Slovakia | The letters ľ, ĺ and ŕ | Die Buchstaben ľ, ĺ und ŕ |  |
| Hungary | The letters ő and ű | Die Buchstaben ő und ű |  |
| Slovenia | Green frame around the plate | Grüner Rahmen um das Kennzeichen |  |
| Spain | Spanish (calle) + STOP on the stop sign | Spanisch (calle) + STOP auf dem Stoppschild |  |
| Portugal | Portuguese (rua) + STOP on the stop sign | Portugiesisch (rua) + STOP auf dem Stoppschild |  |
| Andorra | Catalan + plates with arms instead of a blue strip | Katalanisch + Kennzeichen mit Wappen statt blauem Streifen |  |
| Italy | Streets with via + short front plate with two blue strips | Straßen mit via + kurzes Kennzeichen vorn mit zwei blauen Streifen |  |
| San Marino | Italian + plates with blue writing and no strips | Italienisch + Kennzeichen mit blauer Schrift ohne Streifen |  |
| Malta | Streets with triq, the letter ħ | Straßen mit triq, der Buchstabe ħ |  |
| Croatia | The letters ć and đ + posts with a sharp top, black band high up | Die Buchstaben ć und đ + Pfosten mit spitzem Ende, schwarzes Band weit oben |  |
| Bosnia and Herzegovina | Latin and Cyrillic on the same road sign + red arrows in curves | Lateinisch und Kyrillisch auf demselben Schild + rote Pfeile in Kurven | not sure |
| Serbia | Cyrillic with ђ and ћ + posts with the reflector off the middle | Kyrillisch mit ђ und ћ + Pfosten mit dem Reflektor neben der Mitte |  |
| Montenegro | The letters ć and đ + red dot in the middle of the plate | Die Buchstaben ć und đ + roter Punkt in der Mitte des Kennzeichens |  |
| Kosovo | Albanian and Serbian on the same sign | Albanisch und Serbisch auf demselben Schild |  |
| Albania | Albanian (rruga) + two blue strips on the plate | Albanisch (rruga) + zwei blaue Streifen auf dem Kennzeichen |  |
| North Macedonia | Cyrillic with ѓ, ќ and ѕ | Kyrillisch mit ѓ, ќ und ѕ |  |
| Greece | Greek + driving on the right | Griechisch + Rechtsverkehr |  |
| Cyprus | Greek + driving on the left | Griechisch + Linksverkehr |  |
| Bulgaria | Cyrillic with many ъ + blue EU strip on the plate | Kyrillisch mit vielen ъ + blauer EU-Streifen auf dem Kennzeichen |  |
| Romania | The letters ș, ț and ă | Die Buchstaben ș, ț und ă |  |
| Russia | Cyrillic with ы and э + plates without a strip on the left | Kyrillisch mit ы und э + Kennzeichen ohne Streifen links |  |
| Ukraine | The letters ї and є | Die Buchstaben ї und є |  |
| Faroe Islands | The letters ð and ø together | Die Buchstaben ð und ø zusammen |  |
| Åland | Swedish signs + plates with blue writing | Schwedische Schilder + Kennzeichen mit blauer Schrift |  |
| Isle of Man | Driving on the left + yellow rear plates + small red strip on the plate | Linksverkehr + hinten gelbe Kennzeichen + kleiner roter Streifen auf dem Kennzeichen |  |
| Jersey | Driving on the left + French road names | Linksverkehr + französische Straßennamen |  |
| Gibraltar | Yellow rear plates + English signs + driving on the right | Hinten gelbe Kennzeichen + englische Schilder + Rechtsverkehr |  |
