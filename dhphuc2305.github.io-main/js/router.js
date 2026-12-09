/* =========================================================
   router.js — chuyển giữa các MÀN HÌNH như một ứng dụng
   - Mỗi màn hình là một <section class="screen" data-screen="...">.
   - Địa chỉ dạng  index.html#/scan  → Back/Forward của trình duyệt chạy đúng,
     gửi link hay tải lại trang vẫn vào đúng màn (GitHub Pages không cần cấu hình thêm).
   - Không tải lại trang: các màn nằm sẵn trong DOM, chỉ ẩn/hiện,
     nên dữ liệu đang có (kết quả quét, tab đang chọn…) được giữ nguyên.
   - Chuyển cảnh: View Transitions API nếu trình duyệt có (mờ + trượt nhẹ),
     không thì animation CSS cho màn mới. Màn mới bấm được ngay.

   Phát sự kiện trên document:  "monee:screen"  detail: { from, to }
   ========================================================= */

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Thứ tự màn: đi sang màn đứng sau thì trượt sang trái, ngược lại trượt sang phải */
const ORDER = ["home", "about", "scan", "guide", "errors", "quest", "team"];
const TITLES = {
  home: "Monee — Mỗi tờ tiền một màu",
  about: "Cách hoạt động · Monee",
  scan: "Quét tiền · Monee",
  guide: "Hướng dẫn · Monee",
  errors: "AI sai khi nào? · Monee",
  quest: "Monee Quest · Monee",
  team: "Nhóm · Monee"
};
/* Link cũ (bản nhiều file .html và bản một trang) → màn tương ứng */
const ALIASES = { "": "home", top: "home", play: "quest" };

const screens = new Map();
const scrollMem = new Map();      // nhớ vị trí cuộn từng màn để Back quay về đúng chỗ
let current = null;
let depth = 0;                    // đang ở bước thứ mấy trong lịch sử của web này

/* "#/scan", "#scan", "#play" → "scan" / "quest". Không phải màn nào (vd "#main") → null */
function parse(hash) {
  const raw = hash.replace(/^#\/?/, "").split(/[?/]/)[0];
  const id = raw in ALIASES ? ALIASES[raw] : raw;
  return screens.has(id) ? id : null;
}
export const hrefOf = id => (id === "home" ? "#/" : "#/" + id);
export const currentScreen = () => current;

/* Đi tới một màn từ code */
export function go(id, { replace = false } = {}) {
  if (!screens.has(id)) id = "home";
  if (id === current) return;
  if (replace) history.replaceState({ monee: depth }, "", hrefOf(id));
  else history.pushState({ monee: ++depth }, "", hrefOf(id));
  show(id, { pop: false });
}

/* Nút Back trong màn: có bước trước trong web thì lùi thật, không (mở thẳng link) thì về trang chủ */
export function back() {
  if (depth > 0) history.back();
  else go("home");
}

function show(id, { pop = false, instant = false } = {}) {
  if (id === current) return;
  const from = current;
  const next = screens.get(id), prev = screens.get(from);
  if (from) scrollMem.set(from, scrollY);

  const root = document.documentElement;
  root.dataset.dir = from && ORDER.indexOf(id) < ORDER.indexOf(from) ? "back" : "forward";

  const swap = () => {
    if (prev) prev.hidden = true;
    next.hidden = false;
    current = id;
    root.dataset.screen = id;
    document.title = TITLES[id] || TITLES.home;
    window.scrollTo({ top: pop ? (scrollMem.get(id) || 0) : 0, behavior: "instant" });
    // Đánh số các khối để chúng hiện lần lượt (CSS: .screen.stagger)
    next.querySelectorAll("[data-in]").forEach((el, i) => el.style.setProperty("--i", String(Math.min(i, 8))));
    next.classList.remove("stagger", "enter");
    if (from && !reduced()) { void next.offsetWidth; next.classList.add("stagger"); }
    document.dispatchEvent(new CustomEvent("monee:screen", { detail: { from, to: id } }));
  };

  const animate = !instant && from && !reduced();
  if (animate && document.startViewTransition) {
    document.startViewTransition(swap);
  } else {
    swap();
    if (animate) next.classList.add("enter");
  }

  // Đưa tiêu điểm tới tiêu đề màn mới để trình đọc màn hình đọc ngay, không cuộn trang
  if (from) {
    const h = next.querySelector("h1");
    if (h) { h.setAttribute("tabindex", "-1"); requestAnimationFrame(() => h.focus({ preventScroll: true })); }
  }
}

export function initRouter() {
  document.querySelectorAll(".screen[data-screen]").forEach(s => { screens.set(s.dataset.screen, s); s.hidden = true; });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // Link nội bộ "#/..." và nút [data-back]
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (e.target.closest("[data-back]")) { e.preventDefault(); return back(); }
    const a = e.target.closest('a[href^="#/"]');
    if (!a) return;
    e.preventDefault();
    go(parse(a.getAttribute("href")) || "home");
  });

  // Back / Forward của trình duyệt, hoặc gõ tay "#scan" vào thanh địa chỉ
  addEventListener("popstate", e => {
    const id = parse(location.hash);
    if (!id) return;                                   // neo khác trong trang (vd #main): bỏ qua
    if (e.state && typeof e.state.monee === "number") depth = e.state.monee;
    else { depth++; history.replaceState({ monee: depth }, "", hrefOf(id)); }
    show(id, { pop: true });
  });

  // Màn đầu tiên lấy từ địa chỉ (giữ ?test=1 và các tham số khác)
  const first = parse(location.hash) || "home";
  depth = 0;
  history.replaceState({ monee: 0 }, "", location.pathname + location.search + hrefOf(first));
  show(first, { instant: true });
}
