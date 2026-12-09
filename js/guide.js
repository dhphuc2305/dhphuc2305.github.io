/* =========================================================
   guide.js — phần Hướng dẫn: thanh trượt 3 bước (vuốt được)
   Thanh trượt dùng "scroll-snap" của CSS: vuốt hay cuộn ngang thì trình duyệt
   tự dừng đúng ở từng bước. JS chỉ lo nút mũi tên, chấm tròn và số bước.
   Hoạt hình minh hoạ chỉ chạy ở bước đang hiện (class .playing).
   ========================================================= */
export function initGuide() {
  const track = document.getElementById("g-track");
  const slides = [...track.children];
  const dots = document.getElementById("dots");
  const prev = document.getElementById("prev");
  const next = document.getElementById("next");
  const count = document.getElementById("step-count");
  let current = 0;

  dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Bước ${i + 1}"></button>`).join("");
  const dotBtns = [...dots.children];

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function mark(i) {
    current = i;
    dotBtns.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
    slides.forEach((s, k) => s.classList.toggle("playing", k === i && inView));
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

  /* Bước nào hiện quá nửa trong khung thì là bước hiện tại */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) mark(slides.indexOf(en.target)); });
  }, { root: track, threshold: 0.55 });
  slides.forEach(s => io.observe(s));

  /* Cả khối hướng dẫn ra khỏi màn hình → dừng hoạt hình cho nhẹ máy */
  let inView = false;
  new IntersectionObserver(([en]) => { inView = en.isIntersecting; mark(current); }).observe(track);
  mark(0);
}
