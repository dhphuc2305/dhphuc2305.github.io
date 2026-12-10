# Monee — Mỗi tờ tiền một màu

Monee là ứng dụng web dùng camera và model học máy để nhận diện mệnh giá tiền. Khi nhận diện đủ chắc chắn, ứng dụng đọc mệnh giá, đổi màu giao diện theo tờ tiền và phát hiệu ứng sóng nước.

- **Dùng thử:** [dhphuc2305.github.io](https://dhphuc2305.github.io/)
- **Mã nguồn:** [dhphuc2305/dhphuc2305.github.io](https://github.com/dhphuc2305/dhphuc2305.github.io)
- **Dành cho:** người cần kiểm tiền nhanh, du khách làm quen với tiền Việt và người nhìn kém.

Ảnh camera được xử lý ngay trên thiết bị, không tải ảnh lên máy chủ. Trình duyệt cần được cấp quyền camera; trang web công khai chạy qua HTTPS.

## Các chức năng

| Đường dẫn | Nội dung |
|---|---|
| `#/` | Trang chủ, xem màu của các tờ tiền và mở các chức năng |
| `#/about` | Cách Monee nhận diện tiền và những người có thể sử dụng |
| `#/scan` | Quét tiền, xem 3 lớp dự đoán hàng đầu và độ tin cậy; chỉnh ngưỡng, bật đọc to và xem các lần nhận diện gần đây |
| `#/guide` | Hướng dẫn sử dụng theo 3 bước và các mẹo để AI nhận diện tốt hơn |
| `#/errors` | Bốn thẻ tình huống AI có thể nhận diện sai; chạm thẻ để xem lý do |
| `#/quest` | Hai chế độ chơi: Sưu tầm đủ 9 mệnh giá Việt Nam hoặc Thử thách 60 giây |
| `#/team` | Thành viên, thông tin nhóm sử dụng AI và mã QR mở trang web |

Các tình huống trong `#/errors` hiện là giả thuyết minh họa, chưa được đánh dấu là đã kiểm chứng. Quest chỉ tính 9 mệnh giá tiền Việt Nam; ngoại tệ không mở ô.

## Nhận diện và model

Monee tải model Teachable Machine và thực hiện dự đoán trong trình duyệt. Mặc định, `js/config.js` trỏ đến model Teachable Machine `JIOfcebrC`, được ghi chú là có 9 mệnh giá Việt Nam và lớp nhiễu.

Code có thể hiểu tên lớp cho tiền Việt Nam, USD, EUR và CNY. Tuy nhiên, ứng dụng chỉ nhận diện được những lớp thực sự có trong model đang dùng:

| Tiền | Ví dụ tên lớp |
|---|---|
| Việt Nam | `1k`, `500k`, `500000`, `VND_500000` |
| USD | `USD_100`, `100 dollar`, `$100` |
| EUR | `EUR_50`, `50 euro`, `€50` |
| CNY | `CNY_20`, `RMB 20`, `¥20` |
| Vật không phải tiền | `Vật lạ`, `nhiễu`, `OTHER`, `Vat_la` |

Model có sẵn trong thư mục `model/` gồm 9 mệnh giá Việt Nam, 6 mệnh giá USD (1, 2, 5, 10, 50, 100) và lớp `Vat_la`. Báo cáo ghi nhận độ chính xác **89% trên 372 ảnh kiểm tra chưa dùng để huấn luyện**; đây là kết quả trên tập ảnh, không phải cam kết độ chính xác khi quét tiền thật. Xem [model/report.json](model/report.json) để biết kết quả từng lớp và các nhầm lẫn.

### Cập nhật dữ liệu hoặc thêm lớp

Ứng dụng không tự huấn luyện model. Muốn thêm ảnh hoặc lớp, hãy huấn luyện lại model bên ngoài (ví dụ Teachable Machine), xuất model TensorFlow.js rồi cập nhật `CONFIG.MODEL_URL` trong `js/config.js`. Có thể trỏ đến model đã xuất trên web hoặc model cục bộ bằng `./model/`. Tên lớp cần có mã tiền và mệnh giá hợp lệ; các lớp ngoại tệ mới chỉ dùng được nếu vừa được hỗ trợ trong code vừa có trong model.

Mặc định, Monee cần 5 dự đoán liên tiếp vượt ngưỡng chắc chắn 80% mới xác nhận một tờ tiền. Ngưỡng có thể điều chỉnh ở màn Quét tiền; sau mỗi lần xác nhận, AI chờ hiệu ứng kết thúc trước khi nhận tờ tiếp theo.

## Chạy trên máy

Không cần bước build hay cài package:

1. Mở thư mục dự án bằng VS Code.
2. Chạy `index.html` qua Live Server; hoặc chạy `python -m http.server 8000` ở thư mục gốc rồi mở `http://localhost:8000`.
3. Cấp quyền camera cho trình duyệt. Mở trực tiếp file `index.html` bằng `file://` sẽ không hoạt động đúng với JavaScript modules và camera.

Để thử hiệu ứng giao diện bằng dữ liệu mô phỏng, mở Console và chạy `monee.simulate(500000)`; có thể truyền tiền tệ, ví dụ `monee.simulate(100, "USD")`. Mô phỏng không phải kết quả nhận diện thật. Khi thử Quest bằng mô phỏng, thêm `?test=1` vào URL.

## Công nghệ

- HTML, CSS và JavaScript modules; không cần công cụ build.
- TensorFlow.js 1.7.4 và Teachable Machine Image 0.8.5; chỉ tải khi cần dùng camera.
- WebGL cho hiệu ứng sóng nước, có hiệu ứng dự phòng khi không hỗ trợ.
- QRCode.js được tải khi mở phần mã QR.

## Cấu trúc chính

```text
index.html       Các màn hình của ứng dụng
css/             Giao diện, hiệu ứng và bố cục responsive
js/app.js        Khởi tạo ứng dụng
js/router.js     Điều hướng giữa các màn hình
js/config.js     Model, thành viên, tình huống AI và nội dung nhóm
js/ai.js         Camera, tải model và xử lý dự đoán
js/theme.js      Mệnh giá, màu giao diện và hiệu ứng sóng
js/scan.js       Màn Quét tiền
js/quest.js      Monee Quest
js/guide.js      Hướng dẫn
js/errors.js     Các tình huống AI nhận diện sai
js/team.js       Thông tin nhóm và mã QR
model/           Model cục bộ và báo cáo đánh giá
tools/train/     Scripts thử nghiệm phục vụ huấn luyện model nội bộ
```

## Nhóm

Đồ án 2, môn Nhập môn Công nghệ Thông tin (CSC00004), Khoa Công nghệ Thông tin, Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM.

| Thành viên | Vai trò |
|---|---|
| Chu Minh Khánh | Nhóm trưởng |
| Phạm Trí Hùng | Thành viên |
| Trần Thiên Lộc | Thành viên |
| Phan Phúc Tiến | Thành viên |
| Thái Gia Kỳ | Thành viên |
| Đặng Hoàng Phúc | Thành viên |

Nhóm dùng Teachable Machine để huấn luyện model; dùng trợ lý AI để gợi ý thiết kế và hỗ trợ viết code; nhóm tự chụp dữ liệu, chạy bộ thử, phân tích lỗi và hoàn thiện sản phẩm.
