/* =========================================================
   fx.js — hiệu ứng chung: con trỏ chất lỏng, nút "từ tính"
   Chỉ bật khi: có chuột (pointer: fine) VÀ người dùng không chọn giảm chuyển động.
   ========================================================= */

const finePointer = matchMedia("(pointer: fine)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initFx() {
  if (!finePointer || reduced) return;
  initCursor();
  initMagnetic();
  initGlassLight();
}

/* Đốm sáng trên kính đi theo chuột: ghi toạ độ chuột (tính từ góc mặt kính) vào biến --mx, --my */
function initGlassLight() {
  let last = null;
  addEventListener("pointermove", e => {
    const g = e.target.closest && e.target.closest(".glass, .glass-strong, .glass-clear");
    if (last && last !== g) { last.style.removeProperty("--mx"); last.style.removeProperty("--my"); }
    last = g;
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty("--mx", (e.clientX - r.left) + "px");
    g.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });
}

/* Con trỏ: 1 chấm nhỏ bám sát chuột + 1 giọt kính đi theo sau (nội suy - lerp).
   lerp(a, b, t) = a + (b - a) * t → mỗi khung hình giọt kính tiến gần chuột thêm t phần. */
function initCursor() {
  const dot = document.createElement("div");
  const blob = document.createElement("div");
  dot.className = "cursor-dot"; blob.className = "cursor-blob";
  dot.setAttribute("aria-hidden", "true"); blob.setAttribute("aria-hidden", "true");
  document.body.append(blob, dot);
  document.documentElement.classList.add("has-cursor");

  let mx = -100, my = -100, bx = -100, by = -100, shown = false;
  addEventListener("pointermove", e => {
    mx = e.clientX; my = e.clientY;
    if (!shown) { bx = mx; by = my; shown = true; }
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
  }, { passive: true });
  addEventListener("pointerdown", () => blob.classList.add("down"));
  addEventListener("pointerup", () => blob.classList.remove("down"));
  document.addEventListener("pointerleave", () => { shown = false; mx = my = bx = by = -100; });

  // To ra khi rê lên thứ bấm được
  document.addEventListener("pointerover", e => {
    blob.classList.toggle("hover", !!e.target.closest("a, button, [data-hover]"));
  });

  (function loop() {
    bx += (mx - bx) * 0.18;
    by += (my - by) * 0.18;
    blob.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
    requestAnimationFrame(loop);
  })();
}

/* Nút từ tính: khi chuột ở gần, nút bị "hút" nhẹ về phía chuột */
function initMagnetic() {
  document.querySelectorAll(".magnetic").forEach(el => {
    const strength = 0.28;
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * strength}px, ${dy * strength * 1.3}px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
}

/* Pháo giấy: dùng khi hoàn thành Quest. colors = mảng mã màu */
let confettiCanvas = null;
export function confetti(colors) {
  if (reduced) return;
  if (!confettiCanvas) {
    confettiCanvas = document.createElement("canvas");
    confettiCanvas.setAttribute("aria-hidden", "true");
    confettiCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:120;pointer-events:none";
    document.body.appendChild(confettiCanvas);
  }
  const cv = confettiCanvas, ctx = cv.getContext("2d");
  const W = cv.width = innerWidth, H = cv.height = innerHeight;
  // Mỗi mảnh giấy: vị trí (x,y), vận tốc (vx,vy), góc xoay r → mỗi khung hình cộng trọng lực vào vy
  const bits = Array.from({ length: 200 }, (_, i) => ({
    x: W / 2 + (Math.random() - .5) * W * .35, y: H * .6,
    vx: (Math.random() - .5) * 15, vy: -9 - Math.random() * 13,
    s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
    c: colors[i % colors.length]
  }));
  const t0 = performance.now();
  (function step(now) {
    ctx.clearRect(0, 0, W, H);
    bits.forEach(b => {
      b.vy += .33; b.vx *= .99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
      ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    });
    if (now - t0 < 3400) requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
  })(t0);
}
