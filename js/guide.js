/* =========================================================
   guide.js — trang Hướng dẫn: thanh trượt 3 bước (vuốt được)
   Thanh trượt dùng "scroll-snap" của CSS: vuốt hay cuộn ngang thì trình duyệt
   tự dừng đúng ở từng bước. JS chỉ lo nút mũi tên, chấm tròn và số bước.
   ========================================================= */
import { applyTheme, getTheme, rosette } from "./theme.js";
import { initFx } from "./fx.js";

applyTheme(getTheme(), { instant: true });
rosette(document.getElementById("guil-bg"), 16, 9);
initFx();

const track = document.getElementById("track");
const slides = [...track.children];
const dots = document.getElementById("dots");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const count = document.getElementById("step-count");
let current = 0;

dots.innerHTML = slides.map((_, i) => `<button role="tab" aria-label="Bước ${i + 1}"></button>`).join("");
const dotBtns = [...dots.children];

function go(i) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: "smooth" });
}
function mark(i) {
  current = i;
  dotBtns.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  count.textContent = `Bước ${i + 1}/${slides.length}`;
  prev.disabled = i === 0;
  next.disabled = i === slides.length - 1;
}

prev.addEventListener("click", () => go(current - 1));
next.addEventListener("click", () => go(current + 1));
dotBtns.forEach((d, i) => d.addEventListener("click", () => go(i)));
track.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
});

/* Biết đang ở bước nào: bước nào hiện quá nửa trong khung thì là bước hiện tại */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) mark(slides.indexOf(en.target)); });
}, { root: track, threshold: 0.55 });
slides.forEach(s => io.observe(s));
mark(0);
