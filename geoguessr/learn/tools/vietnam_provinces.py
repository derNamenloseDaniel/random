"""Vietnam: the 34 provinces since July 2025 and the 63 before, for learnable-provinces-vietnam.html.
python vietnam_provinces.py <s3.json> <learn dir>
s3.json = the 63 old provinces, written by vietnam_phone.py (source: https://github.com/nguyenduy1133/Free-GIS-Data). The new ones are the old ones put together,
so the borders match. City = the well-known town of the capital: officially the capitals are wards now."""
import ast, json, re
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
sys.stdout.reconfigure(encoding="utf-8")
SRC, OUT = sys.argv[1:3]
# number: (abbreviation, name, group, town, lat, lon, merged from)
P = {
 "14": ("LCH", "Lai Châu", "m", "Lai Châu", 22.396, 103.458, ""), "13": ("ĐB", "Điện Biên", "m", "Điện Biên Phủ", 21.386, 103.023, ""),
 "15": ("SL", "Sơn La", "m", "Sơn La", 21.327, 103.914, ""), "09": ("LC", "Lào Cai", "m", "Yên Bái", 21.722, 104.911, "Lào Cai, Yên Bái"),
 "08": ("TQ", "Tuyên Quang", "m", "Tuyên Quang", 21.823, 105.214, "Tuyên Quang, Hà Giang"), "07": ("CB", "Cao Bằng", "m", "Cao Bằng", 22.666, 106.258, ""),
 "11": ("LS", "Lạng Sơn", "m", "Lạng Sơn", 21.853, 106.761, ""), "10": ("TNG", "Thái Nguyên", "m", "Thái Nguyên", 21.594, 105.848, "Thái Nguyên, Bắc Kạn"),
 "12": ("PT", "Phú Thọ", "m", "Việt Trì", 21.322, 105.402, "Phú Thọ, Vĩnh Phúc, Hòa Bình"),
 "01": ("HN", "Hà Nội", "d", "Hà Nội", 21.028, 105.852, ""), "02": ("BN", "Bắc Ninh", "d", "Bắc Giang", 21.273, 106.194, "Bắc Ninh, Bắc Giang"),
 "03": ("QN", "Quảng Ninh", "d", "Hạ Long", 20.955, 107.085, ""), "04": ("HP", "Hải Phòng", "d", "Hải Phòng", 20.857, 106.683, "Hải Phòng, Hải Dương"),
 "05": ("HY", "Hưng Yên", "d", "Hưng Yên", 20.656, 106.051, "Hưng Yên, Thái Bình"), "06": ("NB", "Ninh Bình", "d", "Ninh Bình", 20.253, 105.975, "Ninh Bình, Nam Định, Hà Nam"),
 "16": ("TH", "Thanh Hóa", "n", "Thanh Hóa", 19.807, 105.776, ""), "17": ("NA", "Nghệ An", "n", "Vinh", 18.673, 105.692, ""), "18": ("HT", "Hà Tĩnh", "n", "Hà Tĩnh", 18.343, 105.905, ""),
 "19": ("QT", "Quảng Trị", "n", "Đồng Hới", 17.468, 106.622, "Quảng Trị, Quảng Bình"), "20": ("HU", "Huế", "n", "Huế", 16.463, 107.585, ""),
 "21": ("ĐN", "Đà Nẵng", "c", "Đà Nẵng", 16.060, 108.215, "Đà Nẵng, Quảng Nam"), "22": ("QNG", "Quảng Ngãi", "c", "Quảng Ngãi", 15.120, 108.795, "Quảng Ngãi, Kon Tum"),
 "24": ("GL", "Gia Lai", "c", "Quy Nhơn", 13.776, 109.215, "Gia Lai, Bình Định"), "25": ("ĐL", "Đắk Lắk", "c", "Buôn Ma Thuột", 12.667, 108.038, "Đắk Lắk, Phú Yên"),
 "23": ("KH", "Khánh Hòa", "c", "Nha Trang", 12.238, 109.185, "Khánh Hòa, Ninh Thuận"), "26": ("LĐ", "Lâm Đồng", "c", "Đà Lạt", 11.940, 108.458, "Lâm Đồng, Đắk Nông, Bình Thuận"),
 "28": ("ĐNA", "Đồng Nai", "s", "Biên Hòa", 10.947, 106.824, "Đồng Nai, Bình Phước"), "79": ("HCM", "Hồ Chí Minh City", "s", "Sài Gòn", 10.776, 106.701, "Hồ Chí Minh City, Bình Dương, Bà Rịa – Vũng Tàu"),
 "27": ("TN", "Tây Ninh", "s", "Tân An", 10.535, 106.413, "Tây Ninh, Long An"), "31": ("ĐT", "Đồng Tháp", "s", "Mỹ Tho", 10.360, 106.360, "Đồng Tháp, Tiền Giang"),
 "30": ("VL", "Vĩnh Long", "s", "Vĩnh Long", 10.253, 105.972, "Vĩnh Long, Bến Tre, Trà Vinh"), "33": ("CT", "Cần Thơ", "s", "Cần Thơ", 10.034, 105.784, "Cần Thơ, Sóc Trăng, Hậu Giang"),
 "32": ("AG", "An Giang", "s", "Rạch Giá", 10.012, 105.080, "An Giang, Kiên Giang"), "34": ("CM", "Cà Mau", "s", "Cà Mau", 9.177, 105.150, "Cà Mau, Bạc Liêu"),
}
# the 63 old ones in the eight regions they were grouped in
OLD = {"w": "Lào Cai, Yên Bái, Lai Châu, Điện Biên, Sơn La, Hòa Bình", "e": "Hà Giang, Cao Bằng, Bắc Kạn, Lạng Sơn, Tuyên Quang, Thái Nguyên, Phú Thọ, Bắc Giang, Quảng Ninh",
       "d": "Hà Nội, Vĩnh Phúc, Bắc Ninh, Hải Dương, Hải Phòng, Hưng Yên, Hà Nam, Thái Bình, Nam Định, Ninh Bình", "n": "Thanh Hóa, Nghệ An, Hà Tĩnh, Quảng Bình, Quảng Trị, Thừa Thiên Huế",
       "c": "Đà Nẵng, Quảng Nam, Quảng Ngãi, Bình Định, Phú Yên, Khánh Hòa, Ninh Thuận, Bình Thuận", "h": "Kon Tum, Gia Lai, Đắk Lắk, Đắk Nông, Lâm Đồng",
       "o": "Bình Phước, Tây Ninh, Bình Dương, Đồng Nai, Hồ Chí Minh City, Bà Rịa – Vũng Tàu", "s": "Long An, Tiền Giang, Bến Tre, Trà Vinh, Vĩnh Long, Đồng Tháp, An Giang, Kiên Giang, Cần Thơ, Hậu Giang, Sóc Trăng, Bạc Liêu, Cà Mau"}
OLD = {n: g for g, l in OLD.items() for n in l.split(", ")}
CITIES = [("Hà Nội", 105.852, 21.028, 8054), ("Sài Gòn", 106.701, 10.776, 8993), ("Hải Phòng", 106.683, 20.857, 2029), ("Đà Nẵng", 108.215, 16.060, 1134), ("Cần Thơ", 105.784, 10.034, 1235),
          ("Huế", 107.585, 16.463, 455), ("Vinh", 105.692, 18.673, 340), ("Nha Trang", 109.185, 12.238, 422), ("Buôn Ma Thuột", 108.038, 12.667, 375), ("Đà Lạt", 108.458, 11.940, 227),
          ("Quy Nhơn", 109.215, 13.776, 290), ("Hạ Long", 107.085, 20.955, 300), ("Pleiku", 108.000, 13.983, 254), ("Lào Cai", 103.975, 22.480, 130), ("Điện Biên Phủ", 103.023, 21.386, 80), ("Cà Mau", 105.150, 9.177, 226)]
assert len(P) == 34
tree = ast.parse(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vietnam_phone.py"), encoding="utf-8").read())
V = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "V")  # code: (.., name, city, lat, lon, province since 2025, ..)
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vietnam-provinces.html"), encoding="utf-8").read()
INFO = {p["id"]: p for p in json.loads(re.search(r"const DATA = (\[.*?\]);\n", page, re.S).group(1))}; assert set(INFO) == {v[0] for v in P.values()}  # official capital and phone codes, gathered for the archived page
def near(g):  # without Hoàng Sa, Trường Sa and specks
    ps = [p for p in q._polys(g.buffer(0)) if p.bounds[0] < 109.6]; big = max(ps, key=lambda p: p.area); return q.MultiPolygon([p for p in ps if p is big or p.area > .0025])
old = {f["properties"]["p"]: near(q.shape(f["geometry"])) for f in q.rd(SRC)["features"]}; assert set(old) == set(V)
new, before = [], []
def facts(a, town, cs):
    i = INFO[a]; assert sorted(p["code"] for p in i["phones"]) == sorted("0" + c for c in cs), a
    return [["Merged from", ", ".join(f'{p["area"]} ({p["code"]})' for p in i["phones"])] if len(cs) > 1 else ["Phone code", i["phones"][0]["code"]]] + ([["Official capital", i["capital"]]] if i["capital"] != town else [])
for a, n, g, town, lat, lon, _ in P.values():
    cs = [c for c in V if V[c][5] == n]; assert cs, n
    new.append(dict(key=a.replace("Đ", "D"), n=n, a=a, g=g, geom=q.unary_union([old[c] for c in cs]), city=(town, lon, lat), more=facts(a, town, cs)))
    for c in cs: before.append(dict(key=c, n=V[c][1], g=OLD[V[c][1]], geom=old[c], city=(V[c][2], V[c][4], V[c][3]), more=[["Phone code", "0" + c]] + ([["Now in", n]] if len(cs) > 1 else [])))
assert len(before) == 63 == len(OLD)
new.sort(key=lambda i: "mdncs".index(i["g"])); before.sort(key=lambda i: list(OLD).index(i["n"]))
q.write("vietnam-provinces", OUT, q.Proj(102.1, 23.5, 46), {"province": new, "old": before}, base=dict(cities=CITIES, names=[("China", 105.6, 23.55), ("Laos", 103.6, 19.6), ("Cambodia", 105.2, 12.6)]))
