/* =========================================================
   ai.js — tải model Teachable Machine, bật camera, dự đoán, "chốt" mệnh giá
   Trang Quét tiền và trang Quest đều dùng chung file này.

   Cách dùng:
     const ai = new MoneeAI();
     ai.addEventListener("lock", e => console.log(e.detail.note));   // AI đã chắc chắn 1 tờ
     await ai.start(CONFIG.MODEL_URL, phanTuChuaVideo);

   Các sự kiện (event) MoneeAI phát ra:
     "status"  : đang tải / đang chạy / tắt / lỗi        detail: { state, text }
     "predict" : mỗi lần dự đoán (~9 lần/giây)            detail: { preds, top }
     "hint"    : gợi ý cho người dùng ("Giữ yên…")         detail: { text, progress }
     "lock"    : đã chốt 1 mệnh giá                        detail: { note, p, simulated }
     "release" : tờ tiền đã rời khỏi khung
   Ngoài ra còn phát "monee:note" trên document mỗi khi chốt.
   ========================================================= */
import { NOTE_BY_V } from "./theme.js";
import { CONFIG } from "./config.js";

/* ---------------------------------------------------------
   Đọc tên lớp của Teachable Machine → mệnh giá
   Chỉ nhận nhãn mệnh giá VND, ví dụ "1k", "500.000", "VND_500000", "Tờ 500 nghìn"
   Lớp vật lạ: "Vật lạ", "OTHER", "Nền", "Background", "Không phải tiền"
   --------------------------------------------------------- */
export function parseClass(name) {
  const s = String(name || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")   // bỏ dấu tiếng Việt
    .replace(/đ/gi, "d").toUpperCase().trim();
  if (!s) return { kind: "unknown" };
  const label = s.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (/\b(OTHER|VAT ?LA|VATLA|NEN|BACKGROUND|NONE|NO ?MONEY|KHONG ?PHAI ?TIEN|NOTHING)\b/.test(label)) {
    return { kind: "other" };
  }
  const m = label.match(/^(?:VND\s+)?(?:TO\s+)?(\d[\d., ]*\d|\d)\s*(K|NGHIN|NGAN)?(?:\s+(?:VND|DONG))?$/);
  if (!m) return { kind: "unknown" };
  let v = Number(m[1].replace(/[.,\s]/g, ""));
  if (m[2]) v *= 1000;
  return NOTE_BY_V.has(v) ? { kind: "note", note: NOTE_BY_V.get(v) } : { kind: "unknown" };
}

/* Chờ thư viện (nạp bằng thẻ <script defer>) sẵn sàng */
function waitFor(test, ms = 15000) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    (function check() {
      if (test()) return resolve();
      if (performance.now() - t0 > ms) return reject(Object.assign(new Error("LIB_TIMEOUT"), { name: "LibTimeout" }));
      setTimeout(check, 150);
    })();
  });
}

/* Đổi lỗi kỹ thuật thành câu dễ hiểu, kèm cách sửa */
function explain(err) {
  if (!window.isSecureContext) return "Camera chỉ chạy trên trang https (hoặc Live Server trên máy). Hãy mở web bằng link GitHub Pages.";
  switch (err && err.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Trình duyệt chưa cho dùng camera. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép Camera rồi thử lại.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "Không tìm thấy camera phù hợp. Thử bấm Đổi camera, hoặc dùng máy có camera.";
    case "NotReadableError":
      return "Camera đang bị ứng dụng khác dùng (Zoom, Meet…). Tắt ứng dụng đó rồi thử lại.";
    case "LibTimeout":
      return "Không tải được thư viện AI. Kiểm tra kết nối mạng rồi tải lại trang.";
    default:
      return "Không tải được model. Kiểm tra link Teachable Machine trong js/config.js và kết nối mạng.";
  }
}

const modelCache = new Map();   // model đã tải thì giữ lại, đổi camera không phải tải lại

export class MoneeAI extends EventTarget {
  constructor({ threshold = CONFIG.DEFAULT_THRESHOLD } = {}) {
    super();
    this.threshold = threshold;
    this.stableFrames = CONFIG.STABLE_FRAMES;
    this.every = CONFIG.PREDICT_EVERY_MS;
    this.facing = "environment";      // camera sau
    this.session = 0;                  // tăng mỗi lần bật/tắt → bỏ qua kết quả của lần cũ
    this.running = false;
    this.webcam = null; this.model = null; this.timer = null;
    this.url = ""; this.mount = null;
    this.resetLock();

    // Rời trang hoặc chuyển tab → tắt camera (tiết kiệm pin, tôn trọng quyền riêng tư)
    document.addEventListener("visibilitychange", () => { if (document.hidden && this.running) this.stop("hidden"); });
    addEventListener("pagehide", () => this.stop("leave", true));
  }

  emit(type, detail = {}) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  resetLock() { this.candidate = null; this.streak = 0; this.locked = null; this.lastSeen = 0; }

  async start(url, mount) {
    url = String(url || "").trim();
    if (url && !url.endsWith("/")) url += "/";
    if (!/^https:\/\/.+/.test(url)) {
      this.emit("status", { state: "error", code: "NO_MODEL", text: "Chưa có link model. Dán link Teachable Machine (bắt đầu bằng https://)." });
      return false;
    }
    this.url = url; this.mount = mount;
    this.stop("restart", true);
    const my = ++this.session;

    try {
      this.emit("status", { state: "loading", text: "Đang tải thư viện AI…" });
      await waitFor(() => window.tmImage && window.tf);

      this.emit("status", { state: "loading", text: "Đang tải model của nhóm…" });
      let model = modelCache.get(url);
      if (!model) { model = await window.tmImage.load(url + "model.json", url + "metadata.json"); modelCache.set(url, model); }
      if (my !== this.session) return false;

      this.emit("status", { state: "loading", text: "Đang xin quyền dùng camera…" });
      const cam = new window.tmImage.Webcam(320, 320, this.facing === "user");
      await cam.setup({ facingMode: this.facing });
      cam.webcam.setAttribute("playsinline", "");   // bắt buộc trên iPhone, nếu không video sẽ mở toàn màn hình
      cam.webcam.muted = true;
      await cam.play();
      if (my !== this.session) { cam.stop(); return false; }

      this.model = model; this.webcam = cam; this.running = true;
      const video = cam.webcam;
      video.classList.add("cam-video");
      video.classList.toggle("mirror", this.facing === "user");   // camera trước thì lật như gương
      mount.prepend(video);

      const labels = model.getClassLabels ? model.getClassLabels() : [];
      this.emit("status", { state: "live", text: "Đưa một tờ tiền vào khung ngắm.", labels });
      this.loop(my);
      return true;
    } catch (err) {
      if (my !== this.session) return false;
      console.error(err);
      this.stop("error", true);
      this.emit("status", { state: "error", text: explain(err) });
      return false;
    }
  }

  /* Vòng lặp dự đoán: cập nhật ảnh → dự đoán → xử lý → hẹn lần sau */
  async loop(my) {
    if (!this.running || my !== this.session) return;
    try {
      this.webcam.update();
      const preds = await this.model.predict(this.webcam.canvas);
      if (my !== this.session) return;
      this.handle(preds);
    } catch (e) { console.warn(e); }
    this.timer = setTimeout(() => this.loop(my), this.every);
  }

  handle(raw) {
    const preds = raw
      .map(r => ({ label: r.className, p: r.probability, info: parseClass(r.className) }))
      .sort((a, b) => b.p - a.p);
    const top = preds[0];
    this.emit("predict", { preds, top });

    // Đủ chắc chắn và là tiền → đếm số lần liên tiếp
    if (top.info.kind === "note" && top.p >= this.threshold) {
      this.lastSeen = performance.now();
      if (this.candidate === top.info.note) this.streak++;
      else { this.candidate = top.info.note; this.streak = 1; }

      if (this.streak >= this.stableFrames && this.locked !== top.info.note) this.lock(top.info.note, top.p);
      else if (this.locked !== top.info.note) this.emit("hint", { text: "Giữ yên…", progress: this.streak / this.stableFrames });
      return;
    }

    this.candidate = null; this.streak = 0;
    const text =
      top.info.kind === "unknown" ? `Lớp "${top.label}" chưa khớp mệnh giá nào` :
      top.info.kind === "other"   ? "Không thấy tờ tiền" :
                                    "Chưa chắc chắn, giữ phẳng tờ tiền hoặc thêm sáng";
    this.emit("hint", { text, progress: 0 });

    // Tờ tiền rời khung quá 1,2 giây → bỏ chốt, lần sau đưa lại sẽ được đọc lại
    if (this.locked && performance.now() - this.lastSeen > 1200) {
      this.locked = null;
      this.emit("release");
    }
  }

  lock(note, p, simulated = false) {
    this.locked = note;
    this.emit("lock", { note, p, simulated });
    document.dispatchEvent(new CustomEvent("monee:note", { detail: { note, p, simulated } }));
  }

  stop(reason = "user", silent = false) {
    this.session++;
    this.running = false;
    clearTimeout(this.timer);
    if (this.webcam) {
      try { this.webcam.stop(); } catch (e) {}
      if (this.webcam.webcam) this.webcam.webcam.remove();
      this.webcam = null;
    }
    this.resetLock();
    if (!silent) this.emit("status", {
      state: "off",
      text: reason === "hidden" ? "Đã tắt camera vì bạn rời khỏi trang. Bấm Bật camera để quét tiếp." : ""
    });
  }

  flip() {
    this.facing = this.facing === "user" ? "environment" : "user";
    return this.start(this.url, this.mount);
  }

  /* CHỈ ĐỂ THỬ GIAO DIỆN khi không có tiền thật. Không dùng khi chạy bộ thử. */
  simulate(v) {
    const n = NOTE_BY_V.get(v);
    if (!n) return console.warn("Mệnh giá không hợp lệ:", v);
    this.locked = null;
    this.lock(n, 1, true);
  }
}
