# Monee — Mỗi tờ tiền một màu

Monee là web app có AI nhận diện **9 mệnh giá tiền Việt Nam** (1.000 → 500.000 đồng) qua camera, chạy hoàn toàn trên trình duyệt. Khi AI chắc chắn một tờ, một làn sóng nước lan ra và đổi cả giao diện sang màu của tờ tiền đó. Kèm mini game **Monee Quest: Unlock the Nine Notes**.

Dành cho người cần kiểm tiền nhanh, du khách mới làm quen với tiền Việt, và người nhìn kém (có chế độ đọc to tiếng Việt).

- **Website:** [https://dhphuc2305.github.io/](https://dhphuc2305.github.io/)
- **Repository:** [https://github.com/dhphuc2305/dhphuc2305.github.io](https://github.com/dhphuc2305/dhphuc2305.github.io)
- **Bảng tự thử (Google Sheets):** *dán link vào đây*

Đồ án 2, môn Nhập môn Công nghệ Thông tin (CSC00004), Khoa CNTT, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM.

## Các màn hình

Web chạy như một ứng dụng: mỗi chức năng là một màn hình riêng trong `index.html`. Bấm menu là chuyển màn (có hiệu ứng, không tải lại trang, dữ liệu đang có được giữ nguyên). Mỗi màn có địa chỉ riêng nên nút Back/Forward của trình duyệt, gửi link hay tải lại trang đều vào đúng màn.

| Địa chỉ | Màn hình |
|---|---|
| `#/` | Trang chủ: tên AI, làm được gì, lối vào các chức năng |
| `#/about` | Cách hoạt động · Dành cho ai |
| `#/scan` | Quét tiền: camera, mệnh giá, độ tin cậy (%), 3 lớp AI đang đoán |
| `#/guide` | Hướng dẫn: ba bước · mẹo · cách đặt tên lớp khi tự dạy model |
| `#/errors` | AI sai khi nào: các trường hợp sai · biểu đồ phiên bản 1 / 2 |
| `#/quest` | Monee Quest: AI nhận ra tờ nào thì mở khóa ô đó |
| `#/team` | Thành viên · nhóm đã dùng AI vào việc gì · mã QR |

Rời màn Quét tiền hoặc Quest thì camera tự tắt. Các file cũ `scan.html`, `quest.html`, `guide.html`, `errors.html`, `team.html` và link kiểu `#scan` vẫn dùng được: tự chuyển sang đúng màn.

## AI của nhóm

- Huấn luyện bằng **Teachable Machine** (Image Project) từ ảnh nhóm tự chụp.
- Tên lớp: `1k`, `2k`, `5k`, `10k`, `20k`, `50k`, `100k`, `200k`, `500k` (+ `Vật lạ` ở phiên bản 2).
- Web chỉ "chốt" một mệnh giá khi AI đoán trùng **5 lần liên tiếp** với độ tin cậy ≥ ngưỡng (mặc định 80%).
- Phiên bản 2 đã sửa: *ghi vào đây*.

## Nâng cấp: nhận diện nhiều loại tiền (Việt, Mỹ, Euro, Trung Quốc)

Code đã sẵn sàng; chỉ cần dạy model mới trên Teachable Machine rồi dán link vào `js/config.js`.

**Tên lớp** (web đọc mã tiền + mệnh giá từ tên lớp):

| Loại tiền | Tên lớp | Mệnh giá web hiểu |
|---|---|---|
| Việt Nam | `1k` … `500k` (giữ như cũ) | 1.000, 2.000, 5.000, 10.000, 20.000, 50.000, 100.000, 200.000, 500.000 |
| Đô la Mỹ | `USD_1`, `USD_5`, `USD_100`… | 1, 2, 5, 10, 20, 50, 100 |
| Euro | `EUR_5`, `EUR_50`, `EUR_500`… | 5, 10, 20, 50, 100, 200, 500 |
| Nhân dân tệ | `CNY_1`, `CNY_20`, `CNY_100`… | 1, 5, 10, 20, 50, 100 |
| Không phải tiền | `Vật lạ` | |

Web cũng hiểu cách viết khác: `$100`, `€50`, `¥20`, `RMB 20`, `50 euro`, `100 dollar`. Tên không ghi mã tiền thì coi là tiền Việt.

**Dạy model:**
1. Teachable Machine → Image Project → Standard image model. Mỗi lớp ở bảng trên là một Class.
2. Mỗi lớp nên có **150–300 ảnh**, cả hai mặt, nhiều góc, đèn trắng và đèn vàng, tờ phẳng và tờ gấp. Ảnh tải từ bộ dữ liệu trên mạng nên **trộn với ảnh nhóm tự chụp** (ảnh mạng thường quá sạch, AI dễ sai khi gặp tiền thật).
3. Lớp `Vật lạ` cần nhiều ảnh hơn (300+): bàn tay, mặt bàn, thẻ, phiếu in màu, tiền nước khác.
4. Train → Export Model → Tensorflow.js → Upload → dán link vào `MODEL_URL` trong `js/config.js`.
5. Nhiều lớp quá (≈ 30) thì model kém chính xác và nặng hơn. Có thể bắt đầu bằng vài mệnh giá phổ biến mỗi nước, đo kết quả, rồi thêm dần.

**Bộ dữ liệu tham khảo** (kiểm tra giấy phép trước khi dùng, CC BY thì phải ghi nguồn):
- Tiền Việt: [Vietnamese currency detector – Roboflow](https://universe.roboflow.com/cv-aal82/vietnamese-currency-detector)
- Nhân dân tệ: [banknote2 – Roboflow](https://universe.roboflow.com/yu-a7y41/banknote2)
- USD, EUR: [microsoft/banknote-net](https://github.com/microsoft/banknote-net) (chỉ có embedding, không có ảnh gốc — dùng được nếu tự viết code huấn luyện, không dùng được cho Teachable Machine), [worldwide_currency – Roboflow](https://universe.roboflow.com/tatmantech/worldwide_currency)

**Monee Quest** vẫn chỉ tính 9 tờ tiền Việt; đưa ngoại tệ vào thì web báo "không có trong bảng".

Thử giao diện không cần tiền: `monee.simulate(100, "USD")`, `monee.simulate(50, "EUR")`, `monee.simulate(20, "CNY")`.

### Các model

Web đang dùng **model của Lộc** (`JIOfcebrC`, 9 tờ tiền Việt + lớp `nhiễu`). Đổi model ở `MODEL_URL` trong `js/config.js`; các link khác được ghi sẵn trong file đó.

Model trong thư mục `model/` (để dùng thì đặt `MODEL_URL: "./model/"`) nhận **16 lớp**: 9 tờ tiền Việt, 6 tờ đô la Mỹ (1, 2, 5, 10, 50, 100 — **chưa có tờ 20 đô**) và `Vat_la`. Được train trên máy bằng đúng thư viện Teachable Machine mà web dùng (tfjs 1.7.4, MobileNet v2 α=0.35), 2.101 ảnh, 60 epoch.

Độ chính xác trên 372 ảnh **không dùng để train**: **89%**. Tiền đô 68/72, Vật lạ 22/23. Yếu nhất là tờ 1.000 (20/35, hay bị nhầm sang 500k và 5k). Chi tiết ở `model/report.json`. Đây là số đo trên ảnh có sẵn; nhóm vẫn cần thử với tiền thật qua camera.

Train lại: chạy `tools/train/prep.ps1` (gom ảnh từ thư mục Downloads về `tools/train/data`, sửa đường dẫn trong file nếu ảnh ở chỗ khác), rồi `node tools/train/server.js D:\moneee\model 5520`, mở `http://localhost:5520`, gõ `await run()` rồi `await saveModel()` trong Console.

## Chạy thử trên máy

1. Mở thư mục bằng **VS Code**, cài extension **Live Server**.
2. Chuột phải `index.html` → **Open with Live Server** (không mở file trực tiếp vì `type="module"` cần server).
3. Muốn thử giao diện khi không có tiền: mở Console (F12), gõ `monee.simulate(500000)`. Muốn thử trong màn chơi Quest thì mở `index.html?test=1#/quest` rồi gõ lệnh trên. **Không dùng cách này khi chạy bộ thử.**

## Nhóm cần sửa gì?

Chỉ một file: **`js/config.js`** — link model, link Google Sheets, thành viên, các trường hợp AI sai, kết quả bộ thử, phần đã dùng AI.

## Cấu trúc thư mục

```
├─ index.html (toàn bộ các màn hình) · 404.html · scan/quest/guide/errors/team.html (chỉ để chuyển hướng link cũ)
├─ css/  base.css (biến thiết kế, chữ, nút, menu, màn hình, tab, chuyển cảnh, toast, modal) · glass.css (Liquid Glass)
│        effects.css (sóng đổi màu, mở màn) · camera.css · app.css (giao diện từng màn)
└─ js/   app.js (khởi động) · router.js (chuyển màn + Back/Forward) · config.js (cấu hình)
         theme.js (9 theme + sóng) · water.js (sóng WebGL) · ai.js (camera + AI)
         nav.js (menu + đánh dấu màn đang mở) · ui.js (tab, accordion, modal, toast) · fx.js (pháo giấy)
         home.js · scan.js · quest.js · guide.js · errors.js · team.js (riêng từng màn)
```

## Công nghệ

HTML, CSS, JavaScript thuần (không build, không thư viện chuyển động) · View Transitions API (chuyển màn; trình duyệt cũ dùng animation CSS thay thế) · TensorFlow.js 1.7.4 + @teachablemachine/image 0.8.5 (chỉ tải khi bật camera) · WebGL · qrcodejs (chỉ tải khi mở mã QR)

## Thành viên

| Thành viên | Phụ trách |
|---|---|
| Chu Minh Khánh (nhóm trưởng) | |
| Phạm Trí Hùng | |
| Trần Thiên Lộc | |
| Phan Phúc Tiến | |
| Thái Gia Kỳ | |
| Đặng Hoàng Phúc | |

## Nhóm đã dùng AI vào việc gì

- **Teachable Machine:** huấn luyện model từ ảnh nhóm tự chụp.
- **Claude:** gợi ý thiết kế, viết code giao diện, hiệu ứng và mini game; nhóm đọc hiểu, chỉnh sửa, thử trên điện thoại.
- **Nhóm tự làm:** chụp dữ liệu, soạn và chạy bộ thử, phân tích lỗi, làm poster.
