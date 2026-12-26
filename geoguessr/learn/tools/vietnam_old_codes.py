"""Vietnam: the area codes until 2017, for learnable-phone-codes-vietnam-old.html: python vietnam_old_codes.py <s3.json> <learn dir>
s3.json = the 63 old provinces, written by vietnam_phone.py. Every province had one code, before and after.
Codes: Ministry of Information and Communications, https://english.mic.gov.vn/schedule-for-changing-to-new-area-codes-of-fixed-phones-in-viet-nam-197133821.htm
The page uses the road map geo/vietnam-provinces.js (vietnam_roads.py), so the projection is the one of vietnam_provinces.py."""
import ast, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
sys.stdout.reconfigure(encoding="utf-8")
SRC, OUT = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__))
# old code: (code since 2017, province). Phu Tho, Vinh Phuc, Hoa Binh and Ha Giang kept theirs
C = """20 214 Lào Cai|22 212 Sơn La|25 205 Lạng Sơn|26 206 Cao Bằng|27 207 Tuyên Quang|29 216 Yên Bái|210 210 Phú Thọ|211 211 Vĩnh Phúc|218 218 Hòa Bình|219 219 Hà Giang|230 215 Điện Biên|231 213 Lai Châu
240 204 Bắc Giang|241 222 Bắc Ninh|280 208 Thái Nguyên|281 209 Bắc Kạn|30 229 Ninh Bình|31 225 Hải Phòng|33 203 Quảng Ninh|36 227 Thái Bình|37 237 Thanh Hóa|38 238 Nghệ An|39 239 Hà Tĩnh|320 220 Hải Dương|321 221 Hưng Yên
350 228 Nam Định|351 226 Hà Nam|4 24 Hà Nội|8 28 Hồ Chí Minh City|52 232 Quảng Bình|53 233 Quảng Trị|54 234 Thừa Thiên Huế|55 255 Quảng Ngãi|56 256 Bình Định|57 257 Phú Yên|58 258 Khánh Hòa|59 269 Gia Lai
500 262 Đắk Lắk|501 261 Đắk Nông|510 235 Quảng Nam|511 236 Đà Nẵng|60 260 Kon Tum|61 251 Đồng Nai|62 252 Bình Thuận|63 263 Lâm Đồng|64 254 Bà Rịa – Vũng Tàu|66 276 Tây Ninh|67 277 Đồng Tháp|68 259 Ninh Thuận
650 274 Bình Dương|651 271 Bình Phước|70 270 Vĩnh Long|72 272 Long An|73 273 Tiền Giang|74 294 Trà Vinh|75 275 Bến Tre|76 296 An Giang|77 297 Kiên Giang|79 299 Sóc Trăng|710 292 Cần Thơ|711 293 Hậu Giang|780 290 Cà Mau|781 291 Bạc Liêu"""
C = {o: (n, p) for o, n, p in (r.split(" ", 2) for r in re.split(r"[|\n]", C))}
tree = ast.parse(open(os.path.join(HERE, "vietnam_phone.py"), encoding="utf-8").read())
V = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "V")  # code: (.., name, city, lat, lon, province since 2025, ..)
assert len(C) == 63 and {n for n, _ in C.values()} == set(V) and all(V[n][1] == p for n, p in C.values()), [(o, n, p, V.get(n, "??")[1]) for o, (n, p) in C.items() if n not in V or V[n][1] != p]
assert not [(a, b) for a in C for b in C if a != b and b.startswith(a)]  # no code is the beginning of another one
def near(g):  # as in vietnam_provinces.py: without far islands and specks
    ps = [p for p in q._polys(g.buffer(0)) if p.bounds[0] < 109.4]; big = max(ps, key=lambda p: p.area); return q.MultiPolygon([p for p in ps if p is big or p.area > .0025])
G = {f["properties"]["p"]: near(q.shape(f["geometry"])) for f in q.rd(SRC)["features"]}
group = lambda o: "c" if o in "48" else ("w" if o[1] in "01239" else "e") if o[0] == "2" else o[0]  # 2x is large: 20 to 23 and 29 in the west, 24 to 28 in the east
ORDER = "we3c567"; full = [dict(key=o, n=V[n][2], g=group(o), geom=G[n], city=(V[n][2], V[n][4], V[n][3]), more=[["Province", p], ["Since 2017", "0" + n if n != o else "the same"]]) for o, (n, p) in C.items()]
full.sort(key=lambda i: (ORDER.index(i["g"]), list(C).index(i["key"])))
NAMES = {"2": "Lào Cai, Lạng Sơn, Thái Nguyên", "3": "Hải Phòng, Vinh", "4": "Hà Nội", "5": "Huế, Đà Nẵng, Nha Trang", "6": "Vũng Tàu, Đà Lạt, Biên Hòa", "7": "Mỹ Tho, Cần Thơ, Cà Mau", "8": "Sài Gòn"}
first = [dict(key=d, n=t, g=d, geom=q.unary_union([G[n].buffer(.004) for o, (n, _) in C.items() if o[0] == d]).buffer(-.004)) for d, t in NAMES.items()]

t = open(os.path.join(OUT, "data", "vietnam-provinces.js"), encoding="utf-8").read()
B = json.JSONDecoder().raw_decode(t, t.index("{"))[0]["base"]
D = q.write("vietnam-phone-old", OUT, q.Proj(102.1, 23.5, 46), {"1": first, "2": full}, base={}); D["base"] = {k: B[k] for k in ("cities", "names")}
q.write_js(os.path.join(OUT, "data", "vietnam-phone-old.js"), "window.LEARN_DATA", D)
