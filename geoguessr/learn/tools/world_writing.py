"""Writing on signs, for the whole world: data, index and drawings of learnable-writing-world.html
  FONTS=<folder with the Noto fonts> python world_writing.py <learn dir>          after world.py

The pictures are text as paths (glyphs.py), so every device shows the same. They say "School Street" or "school" where that is possible.
The table: see world_clues.py. Picture = the text on the sign, "font:" in front of it if the script needs another font than glyphs.py takes."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glyphs, world_clues as wc
LEARN = sys.argv[1]; sys.stdout.reconfigure(encoding="utf-8")
SRC = {
    "academy": ("AcademyGeo: alphabets", "https://academygeo.com/en/guides/script-and-language/alphabets-and-accents"),
    "letters": ("GeoGuess: Latin letters", "https://geoguess.com/guides/latin-alphabet-letters-by-language"),
    "streets": ("Geomastr: street names", "https://geomastr.com/street-names"),
    "note": ("GeoGuessr Note: language", "https://dingyiyi0226.github.io/geoguessr-note/docs/language"),
    "kosovo": ("Geopinning: Kosovo", "https://geopinning.space/en/rule/europe/kosovo"),
}
AR = "EG MA DZ LY SD MR SA KW BH YE IQ SY"  # Arabic without Street View

SCRIPT = f"""
thai | sea | Thai | TH | | Tiny circles in most letters. | plonkit/thailand | | โรงเรียน
khmer | sea | Khmer | KH | | Small hooks on top, and more signs below the letters. | plonkit/thailand | | សាលារៀន
lao | sea | Lao | LA | | Like Thai, but rounder, with more curves. | academy | | ໂຮງຮຽນ
korean | east | Korean | KR | | Circles and straight strokes, put together in blocks. | academy | | 초등학교
japanese | east | Japanese | JP | | Simple, curved letters between the dense Chinese ones. | academy | | NotoSansJP:小学校 とまれ
chinese | east | Chinese, traditional | TW | HK MO | Only dense characters. In Hong Kong with English, in Macau with Portuguese. | academy | | NotoSansTC:國民小學
devanagari | south | Devanagari | IN NP | | Hangs from a line on top, with many vertical strokes. Numbers like १२३ point to Nepal. | plonkit/nepal | | विद्यालय
bengali | south | Bengali | BD IN | | Hangs from a line on top, with many triangles. | plonkit/bangladesh | | বিদ্যালয়
sinhala | south | Sinhala | LK | | Very round, like bubbles. Often together with Tamil and English. | plonkit/sri-lanka | | පාසල
tamil | south | Tamil | IN LK | SG MY | Curves, straight lines and right angles. | plonkit/india | | பள்ளி
tibetan | south | Dzongkha | BT | IN NP CN | Wedges with long tails below. | plonkit/bhutan | | སློབ་གྲྭ
greek | west | Greek | GR CY | | Look for Δ, Λ, Σ and Ω. If they drive on the left, it is Cyprus. | academy | | ΣΧΟΛΕΙΟ Δ Λ
cyrillic | west | Cyrillic | RU UA KZ KG MN BG RS MK | BA ME BY EE LV | Some letters look like ours, others are mirrored. A few special letters tell the country. | academy | | ШКОЛА Я И
georgian | west | Georgian | GE | | Round and curly, without capital letters. | academy | | სკოლა
hebrew | west | Hebrew | IL | PS | Square letters, written from right to left. | academy | | בית ספר
arabic | west | Arabic | AE OM QA JO LB PS TN | IL {AR} | Joined letters, from right to left. In Tunisia and Lebanon often with French. | academy | | NotoSansArabic:مدرسة
simplified* | east | Chinese, simplified | CN | SG MY | Fewer strokes than the characters in Taiwan. | academy | | NotoSansSC:学校 马路
burmese* | sea | Burmese | MM | | Nearly every letter is a circle or a part of one. | academy | | ကျောင်း
armenian* | west | Armenian | AM | | Many letters look like a u, an n or an h with small hooks. | academy | | դպրոց
ethiopic* | west | Ethiopic | ET ER | | Every letter stands alone, on thin legs. | academy | | ትምህርት ቤት
urdu* | south | Urdu | PK | IN | Like Arabic, but every word runs down from right to left. | academy | | NotoNastaliqUrdu:اسکول
"""
SPANISH = "ES MX GT CR PA DO CO EC PE BO CL AR UY PY"; SPANISH2 = "SV HN NI CU VE GQ"
LETTER = f"""
lt | north | ė ą ę į ų | LT | PL | A dot on the ė and small hooks below. Many place names end in -ai. | plonkit/lithuania | Poland has ą and ę, but none of the others. | ė į ų ą ę
lv | north | ā ē ī ģ ķ ļ ņ | LV | | Lines on top, commas below. | letters | | ā ē ķ ļ ņ
ee | north | õ ä ö ü | EE | | õ together with ä, ö and ü. Many double letters. | letters | | õ ä ö ü
fi | north | ä ö and double letters | FI | EE | No õ and no ü. Many double letters, å only in Swedish names. | letters | | ää kk ö yy
se | north | å ä ö | SE | FI | å together with ä and ö. | letters | | å ä ö
dkno | north | æ ø å | DK NO | FO GL SJ | Same letters in both. Denmark writes vej and gade, Norway vei and gate. | letters | | æ ø å
is | north | þ ð æ ö | IS | FO | Only Iceland has the þ. The Faroe Islands have the ð, but no þ. | letters | | þ ð æ ö
cy | north | ŵ ŷ ll dd | GB | | Welsh. Only in Wales, always with English. | letters | | ŵ ŷ ll dd
pl | middle | ł ż ź ą ę | PL | | The line through the ł is enough. | letters | | ł ż ź ą ę
cz | middle | ř ě ů | CZ | | Slovakia has none of these three. | letters | | ř ě ů
sk | middle | ľ ĺ ŕ ô ä | SK | | Czechia has none of these five. | letters | | ľ ĺ ŕ ô ä
hu | middle | ő ű | HU | | Two long strokes on top. | letters | | ő ű
de | middle | ß | DE AT | | Switzerland and Liechtenstein write ss instead. | letters | | ß
nl | middle | ij aa ee oo | NL BE | | Dutch has no special letter, but the ij and many double vowels. | letters | | ij aa ee oo
fr | middle | œ è ê ç | FR BE CH LU MC | CA SN TN AD LB | French. Not only in France. | letters | | œ è ê ç
si | balkan | č š ž, no ć and no đ | SI | HR BA ME RS CZ SK LT LV EE | Only these three. With ć or đ it is one of the countries to the south. | letters | | č š ž
hr | balkan | đ ć č š ž | HR BA ME RS | XK | If there is Cyrillic as well, think of Serbia first. | letters | | đ ć č š ž
al | balkan | ë ç | AL XK | MK ME | ë on nearly every sign, often at the end of a word. | letters | | ë ç
ro | balkan | ș ț ă â î | RO | MD | Commas below the ș and the ț. | letters | | ș ț ă â î
tr | balkan | ı ğ ş İ | TR | AZ CY | An i without a dot, and a capital İ with one. | letters | | ı ğ ş İ
mt | balkan | ħ ġ ċ ż | MT | | Only Malta has the ħ. | letters | | ħ ġ ċ ż
es | latin | ñ ¿ ¡ | {SPANISH} | PH {SPANISH2} | Spanish. The ñ alone is found in the Philippines, too. | letters | | ñ ¿ ¡
pt | latin | ã õ ç | PT BR ST | AO MZ CV GW TL MO | Portuguese. Many words end in -ção. | letters | | ã õ ç
cat | latin | l·l | AD ES | | Catalan, in Andorra and in northeastern Spain. | letters | | l·l
vn | latin | ơ ư đ ế ộ | VN | | Up to two marks on one letter. | letters | | ơ ư đ ế ộ
ua | cyr | ї є ґ | UA | | Only Ukraine has the ї. | academy | | ї є ґ
ru | cyr | ы э ё | RU KZ KG | BY MN | Russian. Ukraine, Bulgaria and Serbia have none of these. | academy | | ы э ё
kz | cyr | ә ғ қ ң ұ | KZ | | Many extra letters at once. Kyrgyzstan and Mongolia have far fewer. | academy | | ә ғ қ ң ұ
mn | cyr | ө ү | MN KG | KZ RU | Mongolia writes double vowels like аа and уу. Kyrgyzstan often has Russian next to it. | academy | | ө ү
bg | cyr | ъ щ, no ы and no э | BG | RU | The ъ stands in the middle of words. | academy | | ъ щ
rs | cyr | ђ ћ | RS | BA ME | North Macedonia writes ѓ and ќ instead. | academy | | ђ ћ
mk | cyr | ѓ ќ ѕ | MK | | Serbia writes ђ and ћ instead. | academy | | ѓ ќ ѕ
by* | cyr | ў | BY | UZ | Only Belarusian has it, and Uzbek in Cyrillic letters. | academy | | ў і
az* | balkan | ə | AZ | | Otherwise like Turkish. | letters | | ə ğ ş ı
uz* | latin | oʻ gʻ | UZ | | No other marks. | letters | | oʻ gʻ
tm* | latin | ä ň ý ž | TM | | All four together. | letters | | ä ň ý ž
"""
STREET = f"""
gatve | north | g. (gatvė) | LT | | A small g. behind the name is enough. Latvia writes iela, Estonia tänav or tee. | plonkit/lithuania | Very rarely gatve is found in Riga, short gat. | Mokyklos g.
iela | north | iela | LV | | Lithuania writes gatvė or g., Estonia tänav or tee. | letters | | Skolas iela
tee | north | tänav, tn, tee | EE | | tänav is a street, tee a road. Finland writes tie. | note | | Kooli tänav
tie | north | katu, tie | FI | | katu is a street, tie a road. At the end of the name, in one word. | letters | | Koulukatu
vagen | north | -gatan, -vägen | SE | FI | At the end of the name, in one word. | note | | Skolgatan
vei | north | gate, vei, veg | NO | | Denmark writes gade and vej. | letters | | Skoleveien
vej | north | gade, vej | DK | FO GL | Norway writes gate and vei. | letters | | Skolevej
braut | north | gata, braut, vegur | IS | | At the end of the name, in one word. | streets | | Skólabraut
stryd | north | stryd, ffordd, heol | GB | | Welsh. Only in Wales, usually with English. | letters | | Stryd yr Ysgol
sraid | north | sráid, bóthar | IE | GB | Irish, on nearly every sign above the English name. | letters | | Sráid na Scoile
strasse | west | -straße | DE AT | | Switzerland and Liechtenstein write strasse. | letters | | Schulstraße
schweiz | west | -strasse with ss | CH LI | NA | Germany and Austria write straße with ß. | letters | | Schulstrasse
gasse | west | -gasse | AT | DE CH LI | Small streets in towns. Nowhere as common as in Austria. | streets | | Schulgasse
straat | west | -straat, -laan | NL BE | ZA NA SR CW AW | Belgium has French names, too. | streets | | Schoolstraat
rue | west | rue | FR BE CH LU MC SN | CA TN LB AD RE GP MQ MG CI | French. In Belgium often together with Dutch. | streets | | Rue de l'École
carrer | west | carrer | AD ES | FR | Catalan, in Andorra and in northeastern Spain. | streets | | Carrer de l'Escola
kalea | west | kalea | ES | FR | Basque, in the north of Spain. | note | | Eskola kalea
via | west | via | IT SM | CH VA | Italian. In Switzerland only in the south. | streets | | Via della Scuola
triq | west | triq | MT | | No other country has this word. | streets | | Triq l-Iskola
ul | east | ul. (ulica) | PL SK HR SI BA ME RS | XK | Many countries. The letters around it tell which one. | streets | | ulica
ulice | east | ulice | CZ | | Slovakia and Poland write ulica. | letters | | ulice
utca | east | utca, út | HU | | utca is a street, út a road. | note | | Iskola utca
strada | east | strada, șoseaua | RO | IT MD | In front of the name, short Str. | streets | | Strada Școlii
rruga | east | rruga, Rr. | AL XK | | In Kosovo often together with ul. | kosovo | | Rruga e Shkollës
sokak | east | sokak, cadde | TR | BA ME CY | sokak is a small street, cadde a large one. Short Sk. and Cd. | streets | | Okul Sokak
odos | east | οδός | GR CY | | Often in Latin letters below: Odos. | streets | | Οδός Σχολείου
ulcyr | east | ул. (улица) | RU BG RS MK | KZ KG BA ME BY MN | Ukraine writes вулиця. | note | | улица
vul | east | вул. (вулиця) | UA | | Starts with a в. Russia and Bulgaria write улица. | note | | вул. Шкільна
koshesi | east | көшесі | KZ | | Behind the name. Kyrgyzstan writes көчөсү. | streets | | Мектеп көшесі
kochosu | east | көчөсү | KG | | Behind the name. Kazakhstan writes көшесі. | streets | | Мектеп көчөсү
gudamj | far | гудамж | MN | | Behind the name. | streets | | гудамж
calle | far | calle | {SPANISH} | US {SPANISH2} | Spanish. Spain or Latin America. | streets | | Calle de la Escuela
carrera | far | carrera, Cra. | CO | | Streets have numbers: calle and carrera cross each other. | streets | | Carrera 15
rua | far | rua | PT BR ST | AO MZ CV GW MO | Portuguese. Portugal, Brazil or São Tomé. | streets | | Rua da Escola
jalan | far | jalan, Jl. | ID MY | SG BN | Jl. is Indonesia, Jln Malaysia. | streets | | Jalan Sekolah
duong | far | đường, phố | VN | | đường often is just Đ. | letters | | Đường Trường Học
soi | far | thanon, soi | TH | LA | soi is a side street and often has a number. | streets | | Soi 12
mawatha | far | mawatha | LK | | Behind the name, short Mw. | streets | | Vidyala Mawatha
lam | far | lam | BT | | Behind the name. | streets | | Norzin Lam
kn | far | KN, KG or KK with a number | RW | | The start tells the part of Kigali. | streets | | KN 5 Rd
"""
W, H = 240, 110
for a, b, n in [(0xE00, 0xE7F, "NotoSansThaiLooped"), (0x1780, 0x17FF, "NotoSansKhmer"), (0xE80, 0xEFF, "NotoSansLaoLooped"), (0xAC00, 0xD7A3, "NotoSansKR"), (0x10A0, 0x10FF, "NotoSansGeorgian"), (0x590, 0x5FF, "NotoSansHebrew"),
                (0xD80, 0xDFF, "NotoSansSinhala"), (0x530, 0x58F, "NotoSansArmenian"), (0x1000, 0x109F, "NotoSansMyanmar"), (0x1200, 0x137F, "NotoSansEthiopic")]: glyphs.RANGES.append((a, b, n))
RANGES = list(glyphs.RANGES)
plate = lambda fill, line: f'<rect x="3" y="3" width="{W - 6}" height="{H - 6}" rx="9" fill="{fill}" stroke="{line}" stroke-width="3"/>'


def draw(lid, r):
    t = r["pic"]; font, _, rest = t.partition(":"); glyphs.RANGES[:] = RANGES
    if rest: t = rest; glyphs.RANGES.insert(0, (0x600 if "Arab" in font or "Nasta" in font else 0x3000, 0x6FF if "Arab" in font or "Nasta" in font else 0x9FFF, font))
    if lid == "street": s = plate("#1f4f9c", "#fff") + glyphs.text(t, W / 2, 68, 40, fill="#fff", width=W - 34)
    elif lid == "letter": s = plate("#fff", "#39424f") + glyphs.text(t.replace(" ", "  "), W / 2, 76, 62, fill="#1b2330", width=W - 34)
    else: s = plate("#fff", "#39424f") + glyphs.text(t, W / 2, 86 if "Nasta" in font else 74, 40 if "Nasta" in font else 52, fill="#1b2330", width=W - 30)
    return glyphs.svg(W, H, s)


def img(lid, r):
    k = f"img/world-writing/{lid}-{r['id'].strip('*')}.svg"; open(f"{LEARN}/{k}", "w", encoding="utf-8", newline="\n").write(draw(lid, r)); return k


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-writing", exist_ok=True)
    wc.build(LEARN, "world-writing", {"script": wc.table(SCRIPT), "letter": wc.table(LETTER), "street": wc.table(STREET)}, SRC, img)
