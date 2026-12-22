"""Vietnam: 63 area codes, one per pre-2025 province. python vietnam_phone.py <workdir> <learn dir>
workdir needs old.geojson = Free-GIS-Data "Pre-2025/Provinces_included_Paracel_SpratlyIslands_combine.geojson"; MAPSHAPER env = mapshaper binary."""
import sys, os, json, subprocess, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import *
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]
# code: (name in source file, name, main city, lat, lon, province since July 2025, population 2019 in thousands - only used to order practice)
V = {
 "203": ("Quang Ninh", "Quảng Ninh", "Hạ Long", 20.955, 107.085, "Quảng Ninh", 1320), "204": ("Bac Giang", "Bắc Giang", "Bắc Giang", 21.273, 106.194, "Bắc Ninh", 1804),
 "205": ("Lang Son", "Lạng Sơn", "Lạng Sơn", 21.853, 106.761, "Lạng Sơn", 782), "206": ("Cao Bang", "Cao Bằng", "Cao Bằng", 22.666, 106.258, "Cao Bằng", 530),
 "207": ("Tuyen Quang", "Tuyên Quang", "Tuyên Quang", 21.823, 105.214, "Tuyên Quang", 785), "208": ("Thai Nguyen", "Thái Nguyên", "Thái Nguyên", 21.594, 105.848, "Thái Nguyên", 1287),
 "209": ("Bac Kan", "Bắc Kạn", "Bắc Kạn", 22.147, 105.835, "Thái Nguyên", 314), "210": ("Phu Tho", "Phú Thọ", "Việt Trì", 21.322, 105.402, "Phú Thọ", 1464),
 "211": ("Vinh Phuc", "Vĩnh Phúc", "Vĩnh Yên", 21.309, 105.605, "Phú Thọ", 1151), "212": ("Son La", "Sơn La", "Sơn La", 21.327, 103.914, "Sơn La", 1248),
 "213": ("Lai Chau", "Lai Châu", "Lai Châu", 22.396, 103.458, "Lai Châu", 460), "214": ("Lao Cai", "Lào Cai", "Lào Cai", 22.480, 103.975, "Lào Cai", 730),
 "215": ("Dien Bien", "Điện Biên", "Điện Biên Phủ", 21.386, 103.023, "Điện Biên", 599), "216": ("Yen Bai", "Yên Bái", "Yên Bái", 21.722, 104.911, "Lào Cai", 821),
 "218": ("Hoa Binh", "Hòa Bình", "Hòa Bình", 20.817, 105.338, "Phú Thọ", 854), "219": ("Ha Giang", "Hà Giang", "Hà Giang", 22.823, 104.984, "Tuyên Quang", 855),
 "220": ("Hai Duong", "Hải Dương", "Hải Dương", 20.940, 106.333, "Hải Phòng", 1892), "221": ("Hung Yen", "Hưng Yên", "Hưng Yên", 20.656, 106.051, "Hưng Yên", 1253),
 "222": ("Bac Ninh", "Bắc Ninh", "Bắc Ninh", 21.186, 106.076, "Bắc Ninh", 1369), "225": ("Hai Phong city", "Hải Phòng", "Hải Phòng", 20.857, 106.683, "Hải Phòng", 2029),
 "226": ("Ha Nam", "Hà Nam", "Phủ Lý", 20.541, 105.914, "Ninh Bình", 853), "227": ("Thai Binh", "Thái Bình", "Thái Bình", 20.447, 106.337, "Hưng Yên", 1860),
 "228": ("Nam Dinh", "Nam Định", "Nam Định", 20.430, 106.170, "Ninh Bình", 1780), "229": ("Ninh Binh", "Ninh Bình", "Ninh Bình", 20.253, 105.975, "Ninh Bình", 983),
 "232": ("Quang Binh", "Quảng Bình", "Đồng Hới", 17.468, 106.622, "Quảng Trị", 895), "233": ("Quang Tri", "Quảng Trị", "Đông Hà", 16.816, 107.100, "Quảng Trị", 632),
 "234": ("Thua Thien - Hue", "Thừa Thiên Huế", "Huế", 16.463, 107.585, "Huế", 1129), "235": ("Quang Nam", "Quảng Nam", "Tam Kỳ", 15.565, 108.480, "Đà Nẵng", 1496),
 "236": ("Da Nang city", "Đà Nẵng", "Đà Nẵng", 16.060, 108.210, "Đà Nẵng", 1134), "237": ("Thanh Hoa", "Thanh Hóa", "Thanh Hóa", 19.807, 105.776, "Thanh Hóa", 3640),
 "238": ("Nghe An", "Nghệ An", "Vinh", 18.679, 105.682, "Nghệ An", 3328), "239": ("Ha Tinh", "Hà Tĩnh", "Hà Tĩnh", 18.343, 105.905, "Hà Tĩnh", 1289),
 "24": ("Ha Noi city", "Hà Nội", "Hà Nội", 21.028, 105.845, "Hà Nội", 8054),
 "251": ("Dong Nai", "Đồng Nai", "Biên Hòa", 10.957, 106.843, "Đồng Nai", 3097), "252": ("Binh Thuan", "Bình Thuận", "Phan Thiết", 10.933, 108.100, "Lâm Đồng", 1231),
 "254": ("Ba Ria - Vung Tau", "Bà Rịa – Vũng Tàu", "Vũng Tàu", 10.360, 107.085, "Hồ Chí Minh City", 1148), "255": ("Quang Ngai", "Quảng Ngãi", "Quảng Ngãi", 15.120, 108.795, "Quảng Ngãi", 1232),
 "256": ("Binh Dinh", "Bình Định", "Quy Nhơn", 13.776, 109.223, "Gia Lai", 1487), "257": ("Phu Yen", "Phú Yên", "Tuy Hòa", 13.090, 109.300, "Đắk Lắk", 872),
 "258": ("Khanh Hoa", "Khánh Hòa", "Nha Trang", 12.245, 109.185, "Khánh Hòa", 1231), "259": ("Ninh Thuan", "Ninh Thuận", "Phan Rang", 11.567, 108.990, "Khánh Hòa", 590),
 "260": ("Kon Tum", "Kon Tum", "Kon Tum", 14.350, 108.000, "Quảng Ngãi", 540), "261": ("Dak Nong", "Đắk Nông", "Gia Nghĩa", 12.004, 107.690, "Lâm Đồng", 622),
 "262": ("Dak Lak", "Đắk Lắk", "Buôn Ma Thuột", 12.667, 108.038, "Đắk Lắk", 1869), "263": ("Lam Dong", "Lâm Đồng", "Đà Lạt", 11.940, 108.458, "Lâm Đồng", 1297),
 "269": ("Gia Lai", "Gia Lai", "Pleiku", 13.983, 108.000, "Gia Lai", 1514),
 "270": ("Vinh Long", "Vĩnh Long", "Vĩnh Long", 10.245, 105.965, "Vĩnh Long", 1023), "271": ("Binh Phuoc", "Bình Phước", "Đồng Xoài", 11.535, 106.890, "Đồng Nai", 995),
 "272": ("Long An", "Long An", "Tân An", 10.535, 106.413, "Tây Ninh", 1689), "273": ("Tien Giang", "Tiền Giang", "Mỹ Tho", 10.363, 106.360, "Đồng Tháp", 1764),
 "274": ("Binh Duong", "Bình Dương", "Thủ Dầu Một", 10.980, 106.660, "Hồ Chí Minh City", 2427), "275": ("Ben Tre", "Bến Tre", "Bến Tre", 10.235, 106.375, "Vĩnh Long", 1288),
 "276": ("Tay Ninh", "Tây Ninh", "Tây Ninh", 11.310, 106.100, "Tây Ninh", 1169), "277": ("Dong Thap", "Đồng Tháp", "Cao Lãnh", 10.460, 105.635, "Đồng Tháp", 1599),
 "28": ("Ho Chi Minh city", "Hồ Chí Minh City", "Sài Gòn", 10.776, 106.695, "Hồ Chí Minh City", 8993),
 "290": ("Ca Mau", "Cà Mau", "Cà Mau", 9.177, 105.150, "Cà Mau", 1194), "291": ("Bac Lieu", "Bạc Liêu", "Bạc Liêu", 9.294, 105.724, "Cà Mau", 907),
 "292": ("Can Tho city", "Cần Thơ", "Cần Thơ", 10.034, 105.775, "Cần Thơ", 1235), "293": ("Hau Giang", "Hậu Giang", "Vị Thanh", 9.784, 105.470, "Cần Thơ", 733),
 "294": ("Tra Vinh", "Trà Vinh", "Trà Vinh", 9.935, 106.340, "Vĩnh Long", 1009), "296": ("An Giang", "An Giang", "Long Xuyên", 10.386, 105.435, "An Giang", 1908),
 "297": ("Kien Giang", "Kiên Giang", "Rạch Giá", 10.012, 105.090, "An Giang", 1723), "299": ("Soc Trang", "Sóc Trăng", "Sóc Trăng", 9.603, 105.980, "Cần Thơ", 1200),
}
assert len(V) == 63 and len({v[5] for v in V.values()}) == 34
by = {v[0]: c for c, v in V.items()}
src = rd(os.path.join(W, "old.geojson")); feats = []
for f in src["features"]:
    c = by[f["properties"]["Name"]]
    feats.append(dict(type="Feature", properties=dict(p=c, f=c[:2], now=V[c][5], isl=1 if f["properties"]["Note"] else 0), geometry=f["geometry"]))
assert {f["properties"]["p"] for f in feats} == set(V)
at = lambda n: os.path.join(W, n)
json.dump(dict(type="FeatureCollection", features=feats), open(at("in.geojson"), "w"))
def ms(*a): subprocess.run([os.environ["MAPSHAPER"], *a], check=True, shell=os.name == "nt", capture_output=True)
o = ["format=geojson", "precision=0.001"]
ms(at("in.geojson"), "-snap", "interval=0.0005", "-clean", "-simplify", "weighted", "interval=700", "keep-shapes", "-filter-islands", "min-area=6km2", "-dissolve", "p", "copy-fields=f,now", "-clean",
   "-o", at("s3.json"), *o, "-dissolve", "f", "+", "name=two", "-o", at("s2.json"), *o, "target=two", "-target", "1", "-dissolve", "now", "-innerlines", "-o", at("sprov.json"), *o)
ms(at("in.geojson"), "-filter", "isl==0", "-snap", "interval=0.0005", "-clean", "-dissolve", "f", "-simplify", "weighted", "interval=5000", "keep-shapes", "-filter-islands", "min-area=500km2", "-o", at("c2.json"), *o)

P = Proj(101.9, 23.6, 42)
R3 = {f["properties"]["p"]: P.region(f["geometry"]) for f in rd(at("s3.json"))["features"]}
R2 = {f["properties"]["f"]: P.region(f["geometry"]) for f in rd(at("s2.json"))["features"]}
R3, R2 = dict(sorted(R3.items())), dict(sorted(R2.items()))
for k, r in R3.items(): r["p"] = [[V[k][5], 1]]
for k, r in R2.items():
    n = collections.Counter()
    for c in V:
        if c[:2] == k: n[V[c][5]] += P.shape(next(f["geometry"] for f in rd(at("s3.json"))["features"] if f["properties"]["p"] == c)).area
    r["p"] = [[a, round(v / sum(n.values()), 3)] for a, v in n.most_common()]
towns = {}
for c, v in V.items():
    x, y = P(v[4], v[3]); towns[c] = [v[1], x, y, v[6], v[2], v[5]]
from shapely.geometry import Point
S3 = {f["properties"]["p"]: P.shape(f["geometry"]) for f in rd(at("s3.json"))["features"]}
off = [(c, v[2], round(S3[c].distance(Point(*P(v[4], v[3]))), 2)) for c, v in V.items() if S3[c].distance(Point(*P(v[4], v[3]))) > 0]
print("main cities outside their own region:", off)
main = P.box(102.1, 23.45, 109.6, 8.45)
insets = [dict(t="Red River Delta close-up", b=P.box(105.1, 21.75, 107.15, 19.95)), dict(t="Mekong Delta and Saigon close-up", b=P.box(104.75, 11.45, 107.6, 9.0))]
write_js(os.path.join(OUT, "data", "vietnam-phone.js"), "window.LEARN_DATA", dict(r2=R2, r3=R3, prov=P.lines(rd(at("sprov.json"))), towns=towns, fit=[main[0], main[1], main[0] + main[2], main[1] + main[3]], insets=insets))
write_index(os.path.join(OUT, "index", "vietnam-phone.js"), "vietnam-phone", at("c2.json"), (102.0, 23.5, 109.6, 8.4), towns)
print(len(R2), len(R3), {k: len(r["l"]) for k, r in R2.items()})
