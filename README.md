# Monee — Mỗi tờ tiền một màu

Monee là web app có AI nhận diện **9 mệnh giá tiền Việt Nam** (1.000 → 500.000 đồng) qua camera, chạy hoàn toàn trên trình duyệt. Khi AI chắc chắn một tờ, một làn sóng nước lan ra và đổi cả giao diện sang màu của tờ tiền đó. Kèm mini game **Monee Quest: Unlock the Nine Notes**.

Dành cho người cần kiểm tiền nhanh, du khách mới làm quen với tiền Việt, và người nhìn kém (có chế độ đọc to tiếng Việt).

- **Website:** [https://dhphuc2305.github.io/](https://dhphuc2305.github.io/)
- **Repository:** [https://github.com/dhphuc2305/dhphuc2305.github.io](https://github.com/dhphuc2305/dhphuc2305.github.io)
- **Bảng tự thử (Google Sheets):** *dán link vào đây*

Đồ án 2, môn Nhập môn Công nghệ Thông tin (CSC00004), Khoa CNTT, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM.

## Các trang

| Trang | Nội dung |
|---|---|
| `index.html` | Giới thiệu: tên AI, làm được gì, dành cho ai |
| `scan.html` | Khung dùng thử: camera, mệnh giá, độ tin cậy (%), 3 lớp AI đang đoán |
| `quest.html` | Monee Quest: AI nhận ra tờ nào thì mở khóa ô đó (AI điều khiển web) |
| `guide.html` | Hướng dẫn: đưa tiền thế nào, cách bao xa, mẹo để AI đoán đúng |
| `errors.html` | AI sai khi nào: các trường hợp sai và biểu đồ phiên bản 1 / 2 |
| `team.html` | Thành viên, nhóm đã dùng AI vào việc gì, mã QR |

## AI của nhóm

- Huấn luyện bằng **Teachable Machine** (Image Project) từ ảnh nhóm tự chụp.
- Tên lớp: `1k`, `2k`, `5k`, `10k`, `20k`, `50k`, `100k`, `200k`, `500k` (+ `Vật lạ` ở phiên bản 2).
- Web chỉ "chốt" một mệnh giá khi AI đoán trùng **5 lần liên tiếp** với độ tin cậy ≥ ngưỡng (mặc định 80%).
- Phiên bản 2 đã sửa: *ghi vào đây*.

## Chạy thử trên máy

1. Mở thư mục bằng **VS Code**, cài extension **Live Server**.
2. Chuột phải `index.html` → **Open with Live Server** (không mở file trực tiếp vì `type="module"` cần server).
3. Muốn thử giao diện khi không có tiền: mở Console (F12), gõ `monee.simulate(500000)` ở trang Quét tiền. Trang Quest cần mở `quest.html?test=1`. **Không dùng cách này khi chạy bộ thử.**

## Nhóm cần sửa gì?

Chỉ một file: **`js/config.js`** — link model, link Google Sheets, thành viên, các trường hợp AI sai, kết quả bộ thử, phần đã dùng AI.

## Cấu trúc thư mục

```
├─ index.html · scan.html · quest.html · guide.html · errors.html · team.html · 404.html
├─ css/  base.css (màu, chữ, bố cục) · glass.css (Liquid Glass) · effects.css (chuyển trang) · camera.css
└─ js/   config.js (cấu hình) · theme.js (9 theme + sóng) · water.js (sóng WebGL) · ai.js (camera + AI)
         nav.js (menu + chuyển trang) · fx.js (con trỏ, pháo giấy)
         home.js · scan.js · quest.js · guide.js · errors.js · team.js (riêng từng trang)
```

## Công nghệ

HTML, CSS, JavaScript thuần (không build) · TensorFlow.js 1.7.4 + @teachablemachine/image 0.8.5 · GSAP 3.12.5 · WebGL · View Transitions API · qrcodejs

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
