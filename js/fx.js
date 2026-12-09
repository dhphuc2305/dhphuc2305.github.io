/* =========================================================
   fx.js — pháo giấy khi hoàn thành Quest
   (Đã bỏ con trỏ tùy chỉnh, nút "từ tính" và đốm sáng chạy theo chuột:
    web dùng con trỏ mặc định của hệ điều hành.)
   ========================================================= */

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Pháo giấy. colors = mảng mã màu */
let confettiCanvas = null;
export function confetti(colors) {
  if (reduced) return;
  if (!confettiCanvas) {
    confettiCanvas = document.createElement("canvas");
    confettiCanvas.setAttribute("aria-hidden", "true");
    confettiCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:120;pointer-events:none";
  }
  // Gắn vào hộp thoại đang mở (nếu có) để nằm trên lớp "top layer", không bị nền mờ che
  const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
  host.appendChild(confettiCanvas);
  const cv = confettiCanvas, ctx = cv.getContext("2d");
  const W = cv.width = innerWidth, H = cv.height = innerHeight;
  // Mỗi mảnh giấy: vị trí (x,y), vận tốc (vx,vy), góc xoay r → mỗi khung hình cộng trọng lực vào vy
  const bits = Array.from({ length: 160 }, (_, i) => ({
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
    if (now - t0 < 3200) requestAnimationFrame(step); else { ctx.clearRect(0, 0, W, H); cv.remove(); }
  })(t0);
}
