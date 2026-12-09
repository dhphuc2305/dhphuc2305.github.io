/* =========================================================
   config.js — FILE DUY NHẤT NHÓM CẦN SỬA
   Mọi trang đều đọc cấu hình từ đây (import ... from "./config.js").
   ========================================================= */

export const CONFIG = {
  // Link model Teachable Machine (Export Model → Tensorflow.js → Upload my model).
  // Nhớ giữ dấu "/" ở cuối. Để trống thì trang Quét sẽ hiện ô cho người dùng tự dán link.
  // Model của Lộc (09/12): 9 tờ tiền Việt + lớp "nhiễu".
  // Các model khác:
  //   "./model/"  → 9 tờ tiền Việt + 6 tờ đô la Mỹ + Vật lạ (train trên máy, thư mục model/)
  //   "https://teachablemachine.withgoogle.com/models/8RWb0O20s/" → bản của Kỳ (9 tờ + "No money")
  //   "https://teachablemachine.withgoogle.com/models/_zftzpMnt/" → bản đầu tiên
  MODEL_URL: "https://teachablemachine.withgoogle.com/models/JIOfcebrC/",

  // Link repo GitHub công khai của nhóm
  REPO_URL: "https://github.com/dhphuc2305/dhphuc2305.github.io",

  // Link Google Sheets "bảng tự thử" (nhớ mở quyền xem). Để trống thì web không hiện nút.
  SHEETS_URL: "",

  // AI phải đoán cùng 1 mệnh giá bao nhiêu lần liên tiếp mới "chốt" (mỗi lần ≈ 0,11 giây)
  STABLE_FRAMES: 5,

  // Thời gian giữa 2 lần dự đoán (mili giây). 110ms ≈ 9 lần/giây: đủ nhanh mà không nóng máy
  PREDICT_EVERY_MS: 110,

  // Chờ hiệu ứng mở khóa/sóng nước hoàn tất trước khi nhận tờ tiếp theo
  SCAN_COOLDOWN_MS: 2200,

  // Ngưỡng chắc chắn mặc định (0..1). Người dùng chỉnh được bằng thanh trượt ở trang Quét
  DEFAULT_THRESHOLD: 0.8
};

/* Thành viên nhóm. role để trống ("") thì web không hiện dòng vai trò. */
export const TEAM = [
  { name: "Chu Minh Khánh",  role: "Nhóm trưởng" },
  { name: "Phạm Trí Hùng",   role: "" },
  { name: "Trần Thiên Lộc",  role: "" },
  { name: "Phan Phúc Tiến",  role: "" },
  { name: "Thái Gia Kỳ",     role: "" },
  { name: "Đặng Hoàng Phúc", role: "" }
];

/* Mục "AI sai khi nào?"
   verified: false = nhóm mới DỰ ĐOÁN, chưa thử thật → web hiện nhãn "Cần xác nhận".
   Chạy bộ thử xong thì sửa nội dung theo kết quả thật và đổi thành verified: true. */
export const AI_ERRORS = [
  { verified: false, title: "1.000 và 2.000 bị đoán lẫn nhau",
    said: "Đưa tờ 2.000 cũ, AI có thể trả lời 1.000",
    why: "Hai tờ giấy cotton cùng tông nâu xỉn, khi nhàu và thiếu sáng thì màu gần như giống nhau." },
  { verified: false, title: "20.000 bị nhầm với 500.000 dưới đèn vàng",
    said: "Đưa tờ 20.000, AI có thể trả lời 500.000",
    why: "Cả hai đều xanh dương; đèn vàng làm lệch màu nên AI khó phân biệt nếu không thấy rõ con số." },
  { verified: false, title: "Lóa đèn trên tiền polymer",
    said: "AI không đủ chắc chắn hoặc đoán sang mệnh giá khác",
    why: "Vệt sáng trắng che mất họa tiết và con số, AI chỉ còn thấy một phần tờ tiền." },
  { verified: false, title: "Giấy in màu có khung số",
    said: "Đưa phiếu giảm giá, AI có thể nhận thành tờ tiền",
    why: "Teachable Machine luôn chọn một lớp; nếu lớp Vật lạ có ít ảnh giấy in màu thì AI dễ bị lừa." }
];

/* Kết quả bộ thử THẬT, chép từ Google Sheets của nhóm: [số lần đúng, tổng số lần].
   Để [0, 0] khi chưa thử → biểu đồ hiện lời nhắc, không bao giờ vẽ số giả. */
export const TEST_RESULTS = {
  V1: { "Bình thường": [0, 0], "Điều kiện khác": [0, 0], "Vật lạ": [0, 0] },
  V2: { "Bình thường": [0, 0], "Điều kiện khác": [0, 0], "Vật lạ": [0, 0] }
};

// Ghi rõ phiên bản 2 đã sửa gì. Ví dụ: "Thêm 60 ảnh gấp mép, đèn vàng; thêm lớp Vật lạ 80 ảnh."
export const FIX_NOTE = "";

/* Nhóm đã dùng AI vào việc gì (hiện ở trang Nhóm). Sửa cho đúng với thực tế của nhóm. */
export const AI_USAGE = [
  { tool: "Teachable Machine", what: "Huấn luyện model nhận diện 9 mệnh giá tiền Việt và 6 mệnh giá đô la Mỹ từ ảnh nhóm tự chụp và bộ ảnh tải về." },
  { tool: "Claude (trợ lý AI)", what: "Gợi ý thiết kế, viết code giao diện, hiệu ứng sóng nước và mini game; nhóm đọc hiểu, chỉnh sửa và thử trên điện thoại." },
  { tool: "Nhóm tự làm", what: "Chụp ảnh dữ liệu, soạn và chạy bộ thử, ghi kết quả vào Google Sheets, phân tích lỗi, làm poster." }
];
