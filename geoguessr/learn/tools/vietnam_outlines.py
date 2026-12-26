"""Vietnam: the 63 provinces of before July 2025, put together from their districts. python vietnam_outlines.py <workdir>
workdir needs vn-adm2.geojson = geoBoundaries gbOpen VNM ADM2 (OCHA and the Government of Viet Nam, 2020, CC BY 3.0 IGO):
https://github.com/wmgeolab/geoBoundaries, releaseData/gbOpen/VNM/ADM2/geoBoundaries-VNM-ADM2.geojson. The provinces of geoBoundaries themselves (ADM1) are off by up to some kilometers.
Writes old.geojson for vietnam_phone.py. Then, all with the same learn dir (they need shapely, vietnam_phone.py mapshaper, too):
    vietnam_phone.py <workdir> <learn dir>, geography.py vietnam <workdir> <learn dir>/geo <learn dir> borders, vietnam_provinces.py <workdir>/s3.json <learn dir>, vietnam_old_codes.py <workdir>/s3.json <learn dir>, vietnam_roads.py <learn dir>"""
import json, os, sys
from shapely import make_valid
from shapely.geometry import Point, mapping, shape
W = sys.argv[1]
# phone code of the province: its districts as they are called in the file. A name that exists more than once has a point inside the district
DISTRICTS = """203: Ba Che, Binh Lieu, Cam Pha, Co To, Dam Ha, Dong Trieu, Ha Long, Hai Ha, Hoanh Bo, Mong Cai, Quang Yen, Tien Yen, Uong Bi, Van Don
204: Bac Giang, Hiep Hoa, Lang Giang, Luc Nam, Luc Ngan, Son Dong, Tan Yen, Viet Yen, Yen Dung, Yen The
205: Bac Son, Binh Gia, Cao Loc, Chi Lang, Dinh Lap, Huu Lung, Lang Son, Loc Binh, Trang Dinh, Van Lang, Van Quan
206: Bao Lac, Bao Lam@105.47 22.88, Cao Bang, Ha Lang, Ha Quang, Hoa An, Nguyen Binh, Phuc Hoa, Quang Uyen, Thach An, Thong Nong, Tra Linh, Trung Khanh
207: Chiem Hoa, Ham Yen, Lam Binh, Na Hang, Son Duong, Tuyen Quang, Yen Son
208: Dai Tu, Dinh Hoa, Dong Hy, Pho Yen, Phu Binh, Phu Luong, Song Cong, Thai Nguyen, Vo Nhai
209: Ba Be, Bac Kan, Bach Thong, Cho Don, Cho Moi@105.88 21.96, Na Ri, Ngan Son, Pac Nam
210: Cam Khe, Doan Hung, Ha Hoa, Lam Thao, Phu Ninh@105.30 21.46, Phu Tho, Tam Nong@105.23 21.31, Tan Son, Thanh Ba, Thanh Son, Thanh Thuy, Viet Tri, Yen Lap
211: Binh Xuyen, Lap Thach, Phuc Yen, Song Lo, Tam Dao, Tam Duong@105.56 21.36, Vinh Tuong, Vinh Yen, Yen Lac
212: Bac Yen, Mai Son, Moc Chau, Muong La, Phu Yen, Quynh Nhai, Son La, Song Ma, Sop Cop, Thuan Chau, Van Ho, Yen Chau
213: Lai Chau, Muong Te, Nam Nhun, Phong Tho, Sin Ho, Tam Duong@103.61 22.33, Tan Uyen@103.75 22.13, Than Uyen
214: Bac Ha, Bao Thang, Bao Yen, Bat Xat, Lao Cai, Muong Khuong, Sa Pa, Si Ma Cai, Van Ban
215: Dien Bien, Dien Bien Dong, Dien Bien Phu, Muong Ang, Muong Cha, Muong Lay, Muong Nhe, Nam Po, Tua Chua, Tuan Giao
216: Luc Yen, Mu Cang Chai, Nghia Lo, Tram Tau, Tran Yen, Van Chan, Van Yen, Yen Bai, Yen Binh
218: Cao Phong, Da Bac, Hoa Binh@105.33 20.84, Kim Boi, Ky Son@105.40 20.90, Lac Son, Lac Thuy, Luong Son, Mai Chau, Tan Lac, Yen Thuy
219: Bac Me, Bac Quang, Dong Van, Ha Giang, Hoang Su Phi, Meo Vac, Quan Ba, Quang Binh, Vi Xuyen, Xin Man, Yen Minh
220: Binh Giang, Cam Giang, Chi Linh, Gia Loc, Hai Duong, Kim Thanh, Kinh Mon, Nam Sach, Ninh Giang, Thanh Ha, Thanh Mien, Tu Ky
221: An Thi, Hung Yen, Khoai Chau, Kim Dong, My Hao, Phu Cu, Tien Lu, Van Giang, Van Lam, Yen My
222: Bac Ninh, Gia Binh, Luong Tai, Que Vo, Thuan Thanh, Tien Du, Tu Son, Yen Phong
225: An Duong, An Lao@106.57 20.80, Bach Long Vi, Cat Hai, Do Son, Duong Kinh, Hai An, Hong Bang, Kien An, Kien Thuy, Le Chan, Ngo Quyen, Thuy Nguyen, Tien Lang, Vinh Bao
226: Binh Luc, Duy Tien, Kim Bang, Ly Nhan, Phu Ly, Thanh Liem
227: Dong Hung, Hung Ha, Kien Xuong, Quynh Phu, Thai Binh, Thai Thuy, Tien Hai, Vu Thu
228: Giao Thuy, Hai Hau, My Loc, Nam Truc, Nam Định, Nghia Hung, Truc Ninh, Vu Ban, Xuan Truong, Y Yen
229: Gia Vien, Hoa Lu, Kim Son, Nho Quan, Ninh Bình, Tam Diep, Yen Khanh, Yen Mo
232: Ba Don, Bo Trach, Dong Hoi, Le Thuy, Minh Hoa, Quang Ninh, Quang Trach, Tuyen Hoa
233: Cam Lo, Con Co, Da Krong, Dong Ha, Gio Linh, Hai Lang, Huong Hoa, Quang Tri, Trieu Phong, Vinh Linh
234: A Luoi, Hue, Huong Thuy, Huong Tra, Nam Dong, Phong Dien@107.27 16.54, Phu Loc, Phu Vang, Quang Dien
235: Bac Tra My, Dai Loc, Dien Ban, Dong Giang, Duy Xuyen, Hiep Duc, Hoi An, Nam Giang, Nam Tra My, Nong Son, Nui Thanh, Phu Ninh@108.43 15.51, Phuoc Son, Que Son, Tam Ky, Tay Giang, Thang Binh, Tien Phuoc
236: Cam Le, Hai Chau, Hoa Vang, Hoang Sa, Lien Chieu, Ngu Hanh Son, Son Tra, Thanh Khe
237: Ba Thuoc, Bim Son, Cam Thuy, Dong Son, Ha Trung, Hau Loc, Hoang Hoa, Lang Chanh, Muong Lat, Nga Son, Ngoc Lac, Nhu Thanh, Nhu Xuan, Nong Cong, Quan Hoa, Quan Son, Quang Xuong, Sam Son, Thach Thanh, Thanh Hoa@105.79 19.81, Thieu Hoa, Tho Xuan, Thuong Xuan, Tinh Gia, Trieu Son, Vinh Loc, Yen Dinh
238: Anh Son, Con Cuong, Cua Lo, Dien Chau, Do Luong, Hoang Mai@105.71 19.27, Hung Nguyen, Ky Son@104.19 19.41, Nam Dan, Nghi Loc, Nghia Dan, Que Phong, Quy Chau, Quy Hop, Quynh Luu, Tan Ky, Thai Hoa, Thanh Chuong, Tuong Duong, Vinh, Yen Thanh
239: Cam Xuyen, Can Loc, Duc Tho, Ha Tinh, Hong Linh, Huong Khe, Huong Son, Ky Anh, Loc Ha, Nghi Xuan, Thach Ha, Vu Quang
24: Ba Dinh, Ba Vi, Bac Tu Liem, Cau Giay, Chuong My, Dan Phuong, Dong Anh, Dong Da, Gia Lam, Ha Dong, Hai Ba Trung, Hoai Duc, Hoan Kiem, Hoang Mai@105.86 20.97, Long Bien, Me Linh, My Duc, Nam Tu Liem, Phu Xuyen, Phuc Tho, Quoc Oai, Soc Son, Son Tay@105.47 21.10, Tay Ho, Thach That, Thanh Oai, Thanh Tri@105.84 20.94, Thanh Xuan, Thuong Tin, Ung Hoa
251: Bien Hoa, Cam My, Dinh Quan, Long Khanh, Long Thanh, Nhon Trach, Tan Phu@107.43 11.38, Thong Nhat, Trang Bom, Vinh Cuu, Xuan Loc
252: Bac Binh, Duc Linh, Ham Tan, Ham Thuan Bac, Ham Thuan Nam, La Gi, Phan Thiet, Phu Quy, Tanh Linh, Tuy Phong
254: Ba Ria, Chau Duc, Con Dao, Dat Do, Long Dien, Tan Thanh@107.10 10.59, Vung Tau, Xuyen Moc
255: Ba To, Binh Son, Duc Pho, Ly Son, Minh Long, Mo Duc, Nghia Hanh, Quang Ngai, Son Ha, Son Tay@108.36 14.97, Son Tinh, Tay Tra, Tra Bong, Tu Nghia
256: An Lao@108.78 14.53, An Nhon, Hoai An, Hoai Nhon, Phu Cat, Phu My, Quy Nhon, Tay Son, Tuy Phuoc, Van Canh, Vinh Thanh@108.74 14.24
257: Dong Hoa, Dong Xuan, Phu Hoa, Son Hoa, Song Cau, Song Hinh, Tay Hoa, Tuy An, Tuy Hoa
258: Cam Lam, Cam Ranh, Dien Khanh, Khanh Son, Khanh Vinh, Nha Trang, Ninh Hoa, Truong Sa, Van Ninh
259: Bac Ai, Ninh Hai, Ninh Phuoc, Ninh Son, Phan Rang-Thap Cham, Thuan Bac, Thuan Nam
260: Dak Glei, Dak Ha, Dak To, Kon Plong, Kon Ray, Kon Tum, Ngoc Hoi, Sa Thay, Tu Mo Rong
261: Cu Jut, Dak Glong, Dak Mil, Dak Rlap, Dak Song, Gia Nghia, Krong No, Tuy Duc
262: Buon Don, Buon Ho, Buon Ma Thuot, Cu Kuin, Cu Mgar, EA Hleo, Ea Kar, Ea Sup, Krong A Na, Krong Bong, Krong Buk, Krong Nang, Krong Pac, Lak, Mdrak District
263: Bao Lam@107.85 11.64, Bao Loc, Cat Tien, Da Huoai, Da Lat, Da Teh, Dam Rong, Di Linh, Don Duong, Duc Trong, Lac Duong, Lam Ha
269: An Khe, Ayun Pa, Chu Pah, Chu Prong, Chu Puh, Chu Se, Dak Doa, Dak Po, Duc Co, Ia Grai, Ia Pa, KBang, Kong Chro, Krong Pa, Mang Yang, Phu Thien, Pleiku
270: Binh Minh, Binh Tan@105.78 10.13, Long Ho, Mang Thit, Tam Binh, Tra On, Vinh Long, Vung Liem
271: Binh Long, Bu Dang, Bu Dop, Bu Gia Map, Chon Thanh, Dong Phu, Dong Xoai, Hon Quan, Loc Ninh, Phuoc Long@106.99 11.82
272: Ben Luc, Can Duoc, Can Giuoc, Chau Thanh@106.48 10.46, Duc Hoa, Duc Hue, Kien Tuong, Moc Hoa, Tan An, Tan Hung, Tan Thanh@105.96 10.63, Tan Tru, Thanh Hoa@106.14 10.69, Thu Thua, Vinh Hung
273: Cai Be, Chau Thanh@106.27 10.42, Cho Gao, Go Cong, Go Cong Dong, Go Cong Tay, Huyen Cai Lay, My Tho, Tan Phu Dong, Tan Phuoc, Thi xa Cai Lay
274: Bac Tan Uyen, Bau Bang, Ben Cat, Dau Tieng, Di An, Phu Giao, Tan Uyen@106.76 11.06, Thu Dau Mot, Thuan An
275: Ba Tri, Ben Tre, Binh Dai, Chau Thanh@106.30 10.29, Cho Lach, Giong Trom, Mo Cay Bac, Mo Cay Nam, Thanh Phu
276: Ben Cau, Chau Thanh@105.97 11.32, Duong Minh Chau, Go Dau, Hoa Thanh, Tan Bien, Tan Chau@106.30 11.58, Tay Ninh, Trang Bang
277: Chau Thanh@105.81 10.22, Huyen Cao Lanh, Huyen Hong Ngu, Lai Vung, Lap Vo, Sa Dec, Tam Nong@105.51 10.73, Tan Hong, Thanh Binh, Thap Muoi, Thi xa Cao Lanh, Thi xa Hong Ngu
28: Binh Chanh, Binh Tan@106.60 10.77, Binh Thanh, Can Gio, Cu Chi, Go Vap, Hoc Mon, Nha Be, Phu Nhuan, Quan 1, Quan 10, Quan 11, Quan 12, Quan 2, Quan 3, Quan 4, Quan 5, Quan 6, Quan 7, Quan 8, Quan 9, Tan Binh, Tan Phu@106.63 10.79, Thu Duc
290: Ca Mau, Cai Nuoc, Dam Doi, Nam Can, Ngoc Hien, Phu Tan@104.89 8.88, Thoi Binh, Tran Van Thoi, U Minh
291: Bac Lieu, Dong Hai, Gia Rai, Hoa Binh@105.62 9.26, Hong Dan, Phuoc Long@105.44 9.39, Vinh Loi
292: Binh Thuy, Cai Rang, Co Do, Ninh Kieu, O Mon, Phong Dien@105.66 10.00, Thoi Lai, Thot Not, Vinh Thanh@105.36 10.21
293: Chau Thanh A, Chau Thanh@105.82 9.92, Long My, Nga Bay, Phung Hiep, Vi Thanh, Vi Thuy
294: Cang Long, Cau Ke, Cau Ngang, Chau Thanh@106.33 9.88, Duyen Hai, Tieu Can, Tra Cu, Tra Vinh
296: An Phu, Chau Doc, Chau Phu, Chau Thanh@105.26 10.43, Cho Moi@105.48 10.46, Long Xuyen, Phu Tan@105.28 10.66, Tan Chau@105.19 10.81, Thoai Son, Tinh Bien, Tri Ton
297: An Bien, An Minh, Chau Thanh@105.19 9.96, Giang Thanh, Giong Rieng, Go Quao, Ha Tien, Hon Dat, Kien Hai, Kien Luong, Phu Quoc, Rach Gia, Tan Hiep, U Minh Thuong, Vinh Thuan
299: Chau Thanh@105.90 9.67, Cu Lao Dung, Ke Sach, Long Phu, My Tu, My Xuyen, Nga Nam, Soc Trang, Thanh Tri@105.69 9.47, Tran De, Vinh Chau"""
rd = lambda f: json.load(open(os.path.join(W, f), encoding="utf-8"))
src = [(f["properties"]["shapeName"], make_valid(shape(f["geometry"]))) for f in rd("vn-adm2.geojson")["features"]]; used, out = set(), []
for row in DISTRICTS.split("\n"):
    code, names = row.split(": ")
    for n in names.split(", "):
        n, _, at = n.partition("@"); i = [i for i, (m, g) in enumerate(src) if m == n and i not in used and (not at or g.distance(Point(*map(float, at.split()))) < .01)]; assert len(i) == 1, (code, n, at, i); used.add(i[0])
        g = src[i[0]][1]; g = g if g.geom_type in ("Polygon", "MultiPolygon") else max((p for p in g.geoms if p.area), key=lambda p: p.area)
        out.append(dict(type="Feature", properties=dict(code=code, far=n in ("Hoang Sa", "Truong Sa")), geometry=mapping(g)))
assert len(used) == len(src), [src[i][0] for i in range(len(src)) if i not in used]
json.dump(dict(type="FeatureCollection", features=out), open(os.path.join(W, "old.geojson"), "w")); print(len(out), "districts,", len({f["properties"]["code"] for f in out}), "provinces")
