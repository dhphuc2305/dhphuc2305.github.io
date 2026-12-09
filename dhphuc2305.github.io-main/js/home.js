/* =========================================================
   home.js — phần Giới thiệu
   1) Quỹ đạo 3D 9 "tờ tiền kính"  2) Tách chữ tiêu đề cho hiệu ứng mở màn (CSS lo phần chạy)
   3) Thanh nối 3 bước dài dần theo vị trí cuộn  4) Khối mời chơi Quest
   Không dùng thư viện chuyển động ngoài: chỉ CSS + requestAnimationFrame.
   ========================================================= */
import { NOTES, DEFAULT_THEME, fmt, money, spoken, rippleFrom, rosette, getTheme, reduceMotion } from "./theme.js";

const $ = s => document.querySelector(s);
const reduced = reduceMotion();

export function initHome() {
  rosette($("#core-guil"), 10, 7);
  splitTitle();
  buildOrbit();
  buildTeaser();
  scrollStory();
}

/* =========================================================
   1. QUỸ ĐẠO 3D
   Mỗi tờ nằm trên 1 hình elip nghiêng:
     x = Rx·cos θ,  z = Rz·sin θ (độ sâu),  y = Ry·sin θ (tờ ở xa thì cao hơn)
   θ tăng dần theo thời gian → các tờ xoay vòng. Tờ luôn quay mặt về người xem
   nên con số lúc nào cũng đọc được.
   Vòng lặp chỉ chạy khi phần Giới thiệu đang hiện trên màn hình → không tốn pin khi cuộn đi chỗ khác.
   ========================================================= */
function buildOrbit() {
  const stage = $("#stage"), ring = $("#orbit"), core = $("#core");
  ring.insertAdjacentHTML("beforeend", NOTES.map((n, i) => `
    <button class="note-card holo-sheen" style="--n1:${n.c1};--n2:${n.c2}" data-i="${i}"
            aria-label="Xem màu tờ ${fmt(n.v)} đồng">
      <svg class="nc-guil" aria-hidden="true"></svg>
      <span class="nc-mat">${n.mat}</span>
      <span class="nc-v num">${fmt(n.v)}<small>đ</small></span>
    </button>`).join(""));
  const cards = [...ring.querySelectorAll(".note-card")];
  cards.forEach((c, i) => rosette(c.querySelector(".nc-guil"), 6, 4 + (i % 4)));

  // spread: 0 = các tờ chụm ở lõi, 1 = bung hết ra quỹ đạo (chạy lúc mở màn)
  const state = { angle: -Math.PI / 2, spread: reduced ? 1 : 0, tx: 0, ty: 0, cx: 0, cy: 0, paused: false };
  const t0 = performance.now() + 450;
  let Rx = 0, Rz = 0, Ry = 0;
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    Rx = w * 0.4; Rz = Rx * 0.7; Ry = h * 0.2;
  }
  measure();
  // Đo lại mỗi khi sân khấu đổi cỡ, kể cả lúc màn Trang chủ vừa hiện lại (khi ẩn, cỡ = 0)
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(stage);
  else addEventListener("resize", measure);

  /* Rê chuột vào sân khấu: dừng xoay để dễ chọn tờ (hover bình thường, không bám theo toạ độ chuột) */
  stage.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") state.paused = true; });
  stage.addEventListener("pointerleave", () => { state.paused = false; });
  stage.addEventListener("focusin", () => { state.paused = true; });
  stage.addEventListener("focusout", () => { state.paused = false; });

  /* Nghiêng theo cảm biến điện thoại. iPhone bắt buộc phải xin quyền bằng 1 cú chạm. */
  function onTilt(e) {
    if (e.gamma == null) return;
    state.tx = Math.max(-1, Math.min(1, e.gamma / 30));
    state.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
  }
  const DOE = window.DeviceOrientationEvent;
  const coarse = matchMedia("(pointer: coarse)").matches;
  if (!reduced && coarse && DOE && typeof DOE.requestPermission === "function") {
    const btn = $("#tilt-btn");
    btn.hidden = false;
    btn.addEventListener("click", async () => {
      try { if (await DOE.requestPermission() === "granted") { addEventListener("deviceorientation", onTilt, { passive: true }); btn.hidden = true; } }
      catch (err) { btn.hidden = true; }
    });
  } else if (!reduced && coarse && DOE) {
    addEventListener("deviceorientation", onTilt, { passive: true });
  }

  /* Chạm 1 tờ → xem trước màu bằng sóng nước */
  cards.forEach((c, i) => c.addEventListener("click", () => {
    const n = NOTES[i];
    setCore(n);
    if (getTheme() !== n) rippleFrom(c, n);
  }));
  core.addEventListener("click", () => { setCore(DEFAULT_THEME); if (getTheme() !== DEFAULT_THEME) rippleFrom(core, DEFAULT_THEME); });
  function setCore(n) {
    $("#core-v").textContent = n.v ? (n.cur === "VND" ? fmt(n.v) : money(n)) : "monee";
    $("#core-sub").textContent = n.v ? spoken(n) : "9 mệnh giá";
  }
  setCore(getTheme());
  document.addEventListener("monee:theme", e => setCore(e.detail));

  /* Vòng lặp vẽ */
  let raf = 0, last = performance.now(), visible = true;
  const easeOut = k => 1 - Math.pow(1 - k, 4);
  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    if (!reduced && !state.paused) state.angle += dt * (Math.PI * 2 / 48000);   // 48 giây / vòng
    if (!reduced && state.spread < 1) state.spread = easeOut(Math.max(0, Math.min(1, (now - t0) / 1600)));
    state.cx += (state.tx - state.cx) * 0.06;
    state.cy += (state.ty - state.cy) * 0.06;
    ring.style.transform = `rotateX(${(-state.cy * 9).toFixed(2)}deg) rotateY(${(state.cx * 14).toFixed(2)}deg)`;

    const s = state.spread;
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const th = state.angle + i * (Math.PI * 2 / NOTES.length);
      const x = Math.cos(th) * Rx * s, z = Math.sin(th) * Rz * s, y = Math.sin(th) * Ry * s;
      const depth = (Math.sin(th) + 1) / 2;                                      // 0 = xa nhất, 1 = gần nhất
      c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
      c.style.opacity = ((0.4 + depth * 0.6) * (0.3 + 0.7 * s)).toFixed(3);
      c.style.zIndex = String(Math.round(depth * 100));
      c.tabIndex = depth > 0.35 ? 0 : -1;                                        // tờ ở phía sau thì bỏ qua khi tab
    }
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  raf = requestAnimationFrame(frame);

  // Chỉ chạy khi sân khấu đang hiện; tab ẩn thì trình duyệt tự dừng requestAnimationFrame
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }).observe(stage);
}

/* =========================================================
   2. TÁCH CHỮ TIÊU ĐỀ
   Mỗi chữ cái được bọc trong <span class="char" style="--ci:n">,
   effects.css cho từng chữ trồi lên lần lượt (stagger).
   ========================================================= */
function splitTitle() {
  let ci = 0;
  document.querySelectorAll("[data-split]").forEach(line => {
    const words = line.textContent.trim().split(/\s+/);
    line.innerHTML = words.map(w =>
      `<span class="word">${[...w].map(ch => `<span class="char" style="--ci:${ci++}">${ch}</span>`).join("")}</span>`
    ).join(" ");
  });
  document.querySelectorAll("[data-intro]").forEach((el, i) => el.style.setProperty("--ii", String(i)));
}

/* =========================================================
   3. THANH NỐI 3 BƯỚC: mỗi lần mở màn "Cách hoạt động",
   thanh nối chạy dài ra và 3 bước sáng lên lần lượt.
   ========================================================= */
function scrollStory() {
  const line = $(".how-line");
  const steps = [...document.querySelectorAll(".how-step")];
  if (!line) return;
  let timers = [];
  function play() {
    timers.forEach(clearTimeout); timers = [];
    if (reduced) { line.style.setProperty("--p", 1); steps.forEach(s => s.classList.add("lit")); return; }
    line.style.setProperty("--p", 0);
    steps.forEach(s => s.classList.remove("lit"));
    requestAnimationFrame(() => requestAnimationFrame(() => line.style.setProperty("--p", 1)));
    steps.forEach((s, i) => timers.push(setTimeout(() => s.classList.add("lit"), 250 + i * 420)));
  }
  document.addEventListener("monee:screen", e => { if (e.detail.to === "about") play(); });
}

/* ---------- Khối giới thiệu Quest: 9 ô khóa thu nhỏ ---------- */
function buildTeaser() {
  if (!$("#teaser-grid")) return;
  $("#teaser-grid").innerHTML = NOTES.map(n => `
    <div class="t-tile" style="--n1:${n.c1};--n2:${n.c2}">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
        <path d="M10 14v-4a6 6 0 0 1 12 0v4"/><rect x="6" y="14" width="20" height="14" rx="4" fill="currentColor" fill-opacity=".08"/><path d="M16 20v3"/>
      </svg>
      <span class="num">${fmt(n.v)}</span>
    </div>`).join("");
}
