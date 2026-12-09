/* =========================================================
   theme.js — 9 mệnh giá, màu theme, hiệu ứng sóng nước, hoa văn guilloché
   Dùng chung cho mọi trang.
   ========================================================= */
import { waterRipple } from "./water.js";

/* c1 = màu đậm, c2 = màu sáng, c3 = nền nhạt — lấy theo tông màu thật của từng tờ tiền */
export const NOTES = [
  { v: 1000,   words: "Một nghìn",      mat: "Giấy cotton", c1: "#5B3A63", c2: "#A0709B", c3: "#F4ECF3" },
  { v: 2000,   words: "Hai nghìn",      mat: "Giấy cotton", c1: "#6B4B2E", c2: "#B98B5C", c3: "#F6EFE6" },
  { v: 5000,   words: "Năm nghìn",      mat: "Giấy cotton", c1: "#2C3F8F", c2: "#6F83D6", c3: "#ECEFFB" },
  { v: 10000,  words: "Mười nghìn",     mat: "Polymer",     c1: "#7A4C12", c2: "#D39A3A", c3: "#FBF2E3" },
  { v: 20000,  words: "Hai mươi nghìn", mat: "Polymer",     c1: "#163F86", c2: "#3F7FE0", c3: "#E8F0FC" },
  { v: 50000,  words: "Năm mươi nghìn", mat: "Polymer",     c1: "#7D1F57", c2: "#D4579C", c3: "#FBEAF3" },
  { v: 100000, words: "Một trăm nghìn", mat: "Polymer",     c1: "#1D5C36", c2: "#43A868", c3: "#E8F5ED" },
  { v: 200000, words: "Hai trăm nghìn", mat: "Polymer",     c1: "#7F2A1C", c2: "#E0674A", c3: "#FCEDE8" },
  { v: 500000, words: "Năm trăm nghìn", mat: "Polymer",     c1: "#0F5466", c2: "#2BB0CF", c3: "#E4F5F9" }
];
export const DEFAULT_THEME = { v: 0, words: "Mặc định", c1: "#1B2A44", c2: "#7C8DB0", c3: "#F3F5F8" };
export const NOTE_BY_V = new Map(NOTES.map(n => [n.v, n]));

/* 500000 → "500.000" */
export const fmt = v => v.toLocaleString("vi-VN");

export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const KEY = "monee_theme";

/* Theme đang dùng (đọc từ localStorage để các trang dùng chung một màu) */
export function getTheme() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY));
    return (t && NOTE_BY_V.get(t.v)) || DEFAULT_THEME;
  } catch (e) { return DEFAULT_THEME; }
}

/* Đổi theme. instant = true: đổi ngay, không chuyển màu từ từ */
export function applyTheme(note, { instant = false } = {}) {
  const root = document.documentElement;
  if (instant) root.classList.add("no-color-trans");
  root.style.setProperty("--c1", note.c1);
  root.style.setProperty("--c2", note.c2);
  root.style.setProperty("--c3", note.c3);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = note.c3;
  if (instant) { void root.offsetWidth; requestAnimationFrame(() => root.classList.remove("no-color-trans")); }
  // Lưu cả mã màu để script nhỏ trong <head> của trang sau tô màu ngay, không chớp trắng
  try { localStorage.setItem(KEY, JSON.stringify({ v: note.v, c1: note.c1, c2: note.c2, c3: note.c3 })); } catch (e) {}
  document.dispatchEvent(new CustomEvent("monee:theme", { detail: note }));
}

/* ---------------------------------------------------------
   Sóng nước: ưu tiên bản WebGL (water.js, đẹp hơn).
   Máy không có WebGL thì dùng bản canvas 2D bên dưới làm dự phòng (fallback).
   Ý tưởng: vẽ 1 hình tròn có mép gợn, bán kính r lớn dần từ điểm (ox, oy).
   Mép gợn = r nhân thêm vài sóng sin theo góc θ và thời gian t.
   --------------------------------------------------------- */
let fxCanvas = null, busy = false;

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}

export async function ripple(note, ox = innerWidth / 2, oy = innerHeight / 2) {
  if (reduceMotion() || busy) { applyTheme(note); return; }
  busy = true;
  const ok = await waterRipple(note, ox, oy, () => applyTheme(note, { instant: true }));
  if (ok) { busy = false; return; }
  return ripple2D(note, ox, oy);
}

function ripple2D(note, ox, oy) {
  return new Promise(resolve => {
    if (!fxCanvas) {
      fxCanvas = document.createElement("canvas");
      fxCanvas.className = "fx-canvas";
      fxCanvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(fxCanvas);
    }
    const ctx = fxCanvas.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const W = innerWidth, H = innerHeight;
    fxCanvas.width = W * dpr; fxCanvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 60;
    const DUR = 1200, t0 = performance.now();
    fxCanvas.classList.add("on");

    function wobbly(r, t) {
      ctx.beginPath();
      const N = 90, amp = Math.min(1, r / 160);
      for (let i = 0; i <= N; i++) {
        const th = i / N * Math.PI * 2;
        const k = 1 + amp * (0.022 * Math.sin(6 * th + t * 0.007)
                           + 0.014 * Math.sin(11 * th - t * 0.005)
                           + 0.008 * Math.sin(17 * th + t * 0.011));
        const x = ox + Math.cos(th) * r * k, y = oy + Math.sin(th) * r * k;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
    }

    function frame(now) {
      const t = now - t0, p = Math.min(1, t / DUR), e = 1 - Math.pow(1 - p, 3);
      const r = Math.max(1, e * R);
      ctx.clearRect(0, 0, W, H);
      for (let k = 3; k >= 1; k--) {               // các vòng sóng đi trước
        wobbly(r + k * 34 * (1 - p * 0.6), t + k * 90);
        ctx.lineWidth = 2.5; ctx.strokeStyle = hexA(note.c2, (0.45 / k) * (1 - p * 0.7)); ctx.stroke();
      }
      wobbly(r, t);                                 // khối nước màu mới
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      const band = Math.max(0, 1 - 140 / r);
      g.addColorStop(0, hexA(note.c3, 0.97));
      g.addColorStop(band, hexA(note.c3, 0.97));
      g.addColorStop(Math.min(1, band + (1 - band) * 0.6), hexA(note.c2, 0.85));
      g.addColorStop(1, hexA(note.c1, 0.9));
      ctx.fillStyle = g; ctx.fill();
      wobbly(Math.max(1, r - 10), t + 40);         // đường sáng như mặt nước bắt đèn
      ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.stroke();

      if (p < 1) { requestAnimationFrame(frame); return; }
      applyTheme(note, { instant: true });          // sóng đã phủ kín → đổi theme bên dưới
      requestAnimationFrame(() => {
        fxCanvas.classList.remove("on");            // rồi cho lớp nước mờ dần
        setTimeout(() => { ctx.clearRect(0, 0, W, H); busy = false; resolve(); }, 520);
      });
    }
    requestAnimationFrame(frame);
  });
}

/* Gợn sóng từ giữa 1 phần tử */
export function rippleFrom(el, note) {
  const r = el.getBoundingClientRect();
  return ripple(note, r.left + r.width / 2, r.top + r.height / 2);
}

/* ---------------------------------------------------------
   Hoa văn guilloché (đường lượn trên tiền): r = R + a·sin(k·θ)
   rings = số vòng, petals = số cánh
   --------------------------------------------------------- */
export function rosette(svg, rings = 14, petals = 9) {
  let d = "";
  for (let j = 0; j < rings; j++) {
    const R = 70 + j * 8, a = 22 + (j % 3) * 6, rot = j * 0.21;
    for (let i = 0; i <= 360; i += 2) {
      const t = i * Math.PI / 180, r = R + a * Math.sin(petals * t + rot);
      d += (i ? "L" : "M") + (r * Math.cos(t)).toFixed(1) + " " + (r * Math.sin(t)).toFixed(1);
    }
  }
  svg.setAttribute("viewBox", "-200 -200 400 400");
  svg.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-width=".7"/>`;
}
