/* =========================================================
   ai.js — tải model Teachable Machine, bật camera, dự đoán, "chốt" mệnh giá
   Phần Quét tiền và màn chơi Quest đều dùng chung file này.

   Cách dùng:
     const ai = new MoneeAI();
     ai.addEventListener("lock", e => console.log(e.detail.note));   // AI đã chắc chắn 1 tờ
     await ai.start(CONFIG.MODEL_URL, phanTuChuaVideo);

   Các sự kiện (event) MoneeAI phát ra:
     "status"  : đang tải / đang chạy / tắt / lỗi        detail: { state, text }
     "predict" : mỗi lần dự đoán (~9 lần/giây)            detail: { preds, top }
     "hint"    : gợi ý cho người dùng ("Giữ yên…")         detail: { text, progress }
     "lock"    : đã chốt 1 mệnh giá                        detail: { note, p, simulated }
     "cooldown": hiệu ứng đang chạy / sẵn sàng quét tiếp   detail: { state, durationMs }
     "release" : tờ tiền đã rời khỏi khung
   Ngoài ra còn phát "monee:note" trên document mỗi khi chốt.
   ========================================================= */
import { findNote, NOTE_BY_KEY } from "./theme.js";
import { CONFIG } from "./config.js";

/* ---------------------------------------------------------
   Đọc tên lớp của Teachable Machine → loại tiền + mệnh giá
   Tiền Việt (không ghi mã tiền thì mặc định là tiền Việt):
     "1k", "500k", "500000", "500.000", "VND_500000", "Tờ 500 nghìn"
   Ngoại tệ (phải có mã tiền hoặc ký hiệu):
     "USD_100", "USD 1", "$20", "100 dollar"
     "EUR_50", "€5", "50 euro"
     "CNY_100", "RMB 20", "¥10", "50 yuan", "100 te"
   Lớp vật lạ: "Vật lạ", "nhiễu", "No money", "OTHER", "Nền", "Background", "Không phải tiền"
   --------------------------------------------------------- */
// Từ khóa đứng riêng (không dính chữ cái khác), nhưng được dính số: "USD100", "EUR5" đều nhận
const word = list => new RegExp(`(?<![A-Z])(${list})(?![A-Z])`);
const CUR_RULES = [
  ["USD", word("USD|DOLLARS?|DO ?LA|DOLA")],
  ["EUR", word("EUR|EUROS?")],
  ["CNY", word("CNY|RMB|YUAN|TE|NDT|NHAN ?DAN ?TE")],
  ["VND", word("VND|DONG")]
];
const SYMBOLS = [["USD", "$"], ["EUR", "€"], ["CNY", "¥"]];
export function parseClass(name) {
  const s = String(name || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")   // bỏ dấu tiếng Việt
    .replace(/đ/gi, "d").toUpperCase().replace(/[_-]/g, " ").trim();
  if (!s) return { kind: "unknown" };
  if (/\b(OTHER|VAT ?LA|VATLA|NEN|NHIEU|NOISE|BACKGROUND|NONE|NO ?MONEY|KHONG ?PHAI ?TIEN|NOTHING)\b/.test(s)) {
    return { kind: "other" };
  }
  const cur = (SYMBOLS.find(([, sym]) => s.includes(sym)) || CUR_RULES.find(([, re]) => re.test(s)) || ["VND"])[0];
  const m = s.match(/(\d[\d.,\s]*\d|\d)\s*(K|NGHIN|NGAN)?/);
  if (!m) return { kind: "unknown" };
  let v = Number(m[1].replace(/[.,\s]/g, ""));
  if (m[2] && cur === "VND") v *= 1000;
  const note = findNote(cur, v);
  return note ? { kind: "note", note } : { kind: "unknown" };
}

/* ---------------------------------------------------------
   Tải thư viện AI KHI CẦN (lần đầu bấm Bật camera, hoặc rê chuột vào nút):
   TensorFlow.js khá nặng (~1 MB) nên không tải lúc mở trang → trang mở nhanh hơn.
   Đúng phiên bản model của nhóm: tfjs 1.7.4 + teachablemachine-image 0.8.5.
   --------------------------------------------------------- */
const LIBS = [
  "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.7.4/dist/tf.min.js",
  "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js"
];
let libsPromise = null;
function addScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src; s.crossOrigin = "anonymous";
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(Object.assign(new Error("LIB_LOAD"), { name: "LibTimeout" })); };
    document.head.appendChild(s);
  });
}
export function preloadLibs() {
  if (window.tf && window.tmImage) return Promise.resolve();
  if (!libsPromise) {
    // teachablemachine cần tf có sẵn → tải lần lượt
    libsPromise = addScript(LIBS[0]).then(() => addScript(LIBS[1]))
      .catch(err => { libsPromise = null; throw err; });
    libsPromise.catch(() => {});   // tải trước mà lỗi thì im lặng; lần bấm thật sẽ báo lỗi
  }
  return libsPromise;
}

/* Chờ thư viện sẵn sàng */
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
      // Thư viện Teachable Machine báo lỗi camera bằng một chuỗi chữ ("Could not open your camera…")
      if (/camera|webcam|getUserMedia/i.test(String((err && err.message) || err))) return "Không mở được camera. Cho phép trình duyệt dùng camera (biểu tượng ổ khóa cạnh thanh địa chỉ) rồi thử lại.";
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
    this.cooldownUntil = 0;
    this.cooldownTimer = null;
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
    // Đường dẫn trong dự án (vd "./model/") → đổi thành link đầy đủ theo trang đang mở
    try { if (url && !/^https?:\/\//.test(url)) url = new URL(url, location.href).href; } catch { url = ""; }
    if (!/^https?:\/\/.+/.test(url)) {
      this.emit("status", { state: "error", code: "NO_MODEL", text: "Chưa có link model. Dán link Teachable Machine (bắt đầu bằng https://)." });
      return false;
    }
    this.url = url; this.mount = mount;
    this.stop("restart", true);
    const my = ++this.session;

    try {
      this.emit("status", { state: "loading", text: "Đang tải thư viện AI…" });
      await preloadLibs();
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

    if (this.cooldownUntil) {
      if (performance.now() < this.cooldownUntil) return;
      this.endCooldown();
    }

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
    if (this.cooldownUntil) {
      if (performance.now() < this.cooldownUntil) return false;
      this.endCooldown();
    }
    this.locked = note;
    this.candidate = null;
    this.streak = 0;
    this.emit("lock", { note, p, simulated });
    document.dispatchEvent(new CustomEvent("monee:note", { detail: { note, p, simulated } }));
    this.cooldownUntil = performance.now() + CONFIG.SCAN_COOLDOWN_MS;
    this.emit("cooldown", { state: "active", durationMs: CONFIG.SCAN_COOLDOWN_MS });
    this.cooldownTimer = setTimeout(() => this.endCooldown(), CONFIG.SCAN_COOLDOWN_MS);
    return true;
  }

  endCooldown() {
    if (!this.cooldownUntil) return;
    this.cooldownUntil = 0;
    clearTimeout(this.cooldownTimer);
    this.cooldownTimer = null;
    this.emit("cooldown", { state: "ready" });
  }

  stop(reason = "user", silent = false) {
    this.session++;
    this.running = false;
    clearTimeout(this.timer);
    clearTimeout(this.cooldownTimer);
    this.cooldownTimer = null;
    this.cooldownUntil = 0;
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
  /* simulate(500000) = 500.000 đồng · simulate(100, "USD") · simulate(50, "EUR") · simulate(20, "CNY") */
  simulate(v, cur = "VND") {
    const n = NOTE_BY_KEY.get(`${String(cur).toUpperCase()}:${v}`);
    if (!n) return console.warn("Mệnh giá không hợp lệ:", v, cur);
    if (this.cooldownUntil && performance.now() < this.cooldownUntil) return false;
    this.locked = null;
    return this.lock(n, 1, true);
  }
}
