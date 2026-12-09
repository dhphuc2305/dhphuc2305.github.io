# 💵 MONEE
 MONEE là ứng dụng web tích hợp trí tuệ nhân tạo chạy trực tiếp trên trình duyệt (TensorFlow.js & Teachable Machine), giúp nhận diện nhanh mệnh giá tiền Việt Nam (VND) cùng 4 ngoại tệ phổ biến (USD, EUR, JPY, KRW), tự động quy đổi sang VND theo tỷ giá cập nhật và hỗ trợ người khiếm thị bằng giọng nói tiếng Việt.
 
-**Website:**  https://dhphuc2305.github.io/

-**Repository:** (https://github.com/dhphuc2305/monee)
 
✨ Tính năng nổi bật

Nhận diện đa tiền tệ & Phạm vi Model thực tế:

Danh mục gồm 27 mệnh giá thuộc 5 loại tiền tệ (VND, USD, EUR, JPY, KRW) cùng lớp Vật lạ.

Cho phép chuyển đổi giữa Model Tổng hợp (Đa quốc gia) và Model Riêng (Chỉ VND, Chỉ USD, Chỉ EUR...) để giảm thiểu nhầm lẫn chéo.

Tách bạch Chế độ Demo & AI Camera thật:

Chế độ Demo (Mô phỏng): Kiểm tra trực quan 27 mệnh giá trong 4 điều kiện (Bình thường, Thiếu sáng, Chói đèn, Gấp mép).

AI Camera thật (TensorFlow.js): Kết nối trực tiếp link model từ Teachable Machine, hỗ trợ đổi camera trước/sau trên điện thoại và thanh chỉnh ngưỡng tin cậy (mặc định 75%).

Để dùng model tích hợp, mở **Camera AI thật (TM)**, chọn **Model Riêng: Chỉ VND** rồi bấm **Bật Camera AI thật** và cấp quyền camera. Model có 9 lớp mệnh giá VND từ 1.000đ đến 500.000đ. Bạn có thể nhập link Teachable Machine khác theo phạm vi đã chọn.

Tỷ giá thời gian thực & Lịch sử quét xuất CSV:

Hiển thị nguồn tỷ giá, thời điểm cập nhật, trạng thái kết nối trực tuyến/ngoại tuyến (lấy từ open.er-api.com, có dự phòng tỷ giá tham chiếu).

Lưu nhật ký từng tờ tiền đã quét (thời gian, chế độ, phạm vi model, tỷ giá, quy đổi VND) và hỗ trợ xuất file .csv chuẩn UTF-8.

Chế độ hỗ trợ người khiếm thị:

Chuyển toàn bộ giao diện sang tương phản cực cao (đen – trắng – vàng), phóng to nút bấm ≥ 64px.

Tự động đọc tên tiền tệ, mệnh giá, số tiền quy đổi, độ tin cậy bằng giọng nói tiếng Việt (vi-VN) kèm âm thanh & rung cảnh báo khi không nhận diện được.

AI điều khiển Web (Tính năng mở rộng):

Máy đếm & Quy đổi tiền tự động: Cộng dồn tổng tiền VND và đọc tổng kết quả.

Mini-game Quầy đổi tiền siêu tốc (60s): Thử thách đưa đúng tờ tiền để đạt mục tiêu quy đổi, báo trả lố và lưu điểm kỷ lục.
heloo