/* =========================================================
   home.js — riêng cho trang chủ (index.html)
   1) Quỹ đạo 3D 9 "tờ tiền kính"  2) Hiệu ứng mở màn  3) Thanh tiến trình khi cuộn
   ========================================================= */
import { NOTES, DEFAULT_THEME, fmt, rippleFrom, rosette, getTheme, applyTheme, reduceMotion } from "./theme.js";
import { CONFIG } from "./config.js";
import { initFx } from "./fx.js";

const $ = s => document.querySelector(s);
const reduced = reduceMotion();
const gsap = window.gsap;                 // GSAP nạp bằng thẻ <script> thường, nằm sẵn trên window

/* ---------- Khởi động ---------- */
applyTheme(getTheme(), { instant: true }); // đồng bộ theme đã lưu
rosette($("#guil-bg"), 16, 9);
rosette($("#core-guil"), 10, 7);
$("#repo-link").href = CONFIG.REPO_URL;
splitTitle();
const orbit = buildOrbit();
buildTeaser();
initFx();
intro();
scrollStory();

/* =========================================================
   1. QUỸ ĐẠO 3D
   Mỗi tờ nằm trên 1 hình elip nghiêng:
     x = Rx·cos θ,  z = Rz·sin θ (độ sâu),  y = Ry·sin θ (tờ ở xa thì cao hơn)
   θ tăng dần theo thời gian → các tờ xoay vòng. Tờ luôn quay mặt về người xem
   ("billboard") nên con số lúc nào cũng đọc được.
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

  const state = { angle: -Math.PI / 2, spread: reduced || !gsap ? 1 : 0, tx: 0, ty: 0, cx: 0, cy: 0, paused: false };
  let Rx = 0, Rz = 0, Ry = 0;
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    Rx = w * 0.4; Rz = Rx * 0.7; Ry = h * 0.2;
  }
  measure();
  addEventListener("resize", measure);

  /* Nghiêng theo chuột (desktop) */
  stage.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    state.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    state.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  stage.addEventListener("pointerleave", () => { state.tx = state.ty = 0; state.paused = false; });
  stage.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") state.paused = true; });

  /* Nghiêng theo cảm biến điện thoại. iPhone bắt buộc phải xin quyền bằng 1 cú chạm. */
  function onTilt(e) {
    if (e.gamma == null) return;
    state.tx = Math.max(-1, Math.min(1, e.gamma / 30));
    state.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
  }
  const DOE = window.DeviceOrientationEvent;
  const coarse = matchMedia("(pointer: coarse)").matches;   // chỉ điện thoại/máy tính bảng
  if (coarse && DOE && typeof DOE.requestPermission === "function") {
    const btn = $("#tilt-btn");
    btn.hidden = false;
    btn.addEventListener("click", async () => {
      try { if (await DOE.requestPermission() === "granted") { addEventListener("deviceorientation", onTilt); btn.hidden = true; } }
      catch (err) { btn.hidden = true; }
    });
  } else if (coarse && DOE) {
    addEventListener("deviceorientation", onTilt);
  }

  /* Chạm 1 tờ → xem trước màu bằng sóng nước */
  cards.forEach((c, i) => c.addEventListener("click", () => {
    const n = NOTES[i];
    setCore(n);
    if (getTheme().v !== n.v) rippleFrom(c, n);
  }));
  core.addEventListener("click", () => { setCore(DEFAULT_THEME); if (getTheme().v) rippleFrom(core, DEFAULT_THEME); });
  function setCore(n) {
    $("#core-v").textContent = n.v ? fmt(n.v) : "monee";
    $("#core-sub").textContent = n.v ? n.words + " đồng" : "9 mệnh giá";
  }
  setCore(getTheme());

  /* Vòng lặp vẽ: ~60 lần/giây */
  let last = performance.now();
  (function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    if (!reduced && !state.paused) state.angle += dt * (Math.PI * 2 / 42000);  // 42 giây / vòng
    state.cx += (state.tx - state.cx) * 0.06;                                    // làm mượt độ nghiêng
    state.cy += (state.ty - state.cy) * 0.06;
    ring.style.transform = `rotateX(${-state.cy * 9}deg) rotateY(${state.cx * 14}deg)`;

    cards.forEach((c, i) => {
      const th = state.angle + i * (Math.PI * 2 / NOTES.length);
      const s = state.spread;
      const x = Math.cos(th) * Rx * s, z = Math.sin(th) * Rz * s, y = Math.sin(th) * Ry * s;
      const depth = (Math.sin(th) + 1) / 2;                                      // 0 = xa nhất, 1 = gần nhất
      c.style.transform = `translate3d(${x}px, ${y}px, ${z}px)`;
      c.style.opacity = (0.4 + depth * 0.6).toFixed(3);
      c.style.zIndex = String(Math.round(depth * 100));
      c.tabIndex = depth > 0.35 ? 0 : -1;                                        // tờ ở phía sau thì bỏ qua khi tab
    });
    requestAnimationFrame(frame);
  })(last);

  return state;
}

/* =========================================================
   2. HIỆU ỨNG MỞ MÀN
   Tách tiêu đề thành từng chữ cái, cho từng chữ trồi lên lần lượt (stagger),
   sau đó các tờ tiền bung ra từ lõi giữa.
   ========================================================= */
function splitTitle() {
  document.querySelectorAll("[data-split]").forEach(line => {
    const words = line.textContent.trim().split(/\s+/);
    line.innerHTML = words.map(w =>
      `<span class="word">${[...w].map(ch => `<span class="char">${ch}</span>`).join("")}</span>`
    ).join(" ");
  });
}

function intro() {
  const html = document.documentElement;
  if (!gsap || reduced) { html.classList.remove("intro"); orbit.spread = 1; return; }
  gsap.set("[data-intro]", { opacity: 0, y: 26 });
  html.classList.remove("intro");
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from(".hero .char", { yPercent: 70, opacity: 0, filter: "blur(10px)", duration: 1.1, stagger: 0.028 })
    .to("[data-intro]", { opacity: 1, y: 0, duration: 0.9, stagger: 0.09 }, "-=0.8")
    .to(orbit, { spread: 1, duration: 1.8 }, "-=1.1");
}

/* =========================================================
   3. KỂ CHUYỆN KHI CUỘN: thanh nối 3 bước dài dần theo vị trí cuộn
   ========================================================= */
function scrollStory() {
  const steps = [...document.querySelectorAll(".how-step")];
  const line = $(".how-line");
  if (!gsap || !window.ScrollTrigger || reduced) {
    line.style.setProperty("--p", 1);
    steps.forEach(s => s.classList.add("lit"));
    return;
  }
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.fromTo(line, { "--p": 0 }, {
    "--p": 1, ease: "none",
    scrollTrigger: { trigger: ".how-steps", start: "top 78%", end: "bottom 60%", scrub: 0.6 }
  });
  steps.forEach(s => window.ScrollTrigger.create({
    trigger: s, start: "top 72%",
    onEnter: () => s.classList.add("lit"), onLeaveBack: () => s.classList.remove("lit")
  }));
}

/* ---------- Khối giới thiệu Quest: 9 ô khóa thu nhỏ ---------- */
function buildTeaser() {
  $("#teaser-grid").innerHTML = NOTES.map(n => `
    <div class="t-tile" style="--n1:${n.c1};--n2:${n.c2}" data-hover>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
        <path d="M10 14v-4a6 6 0 0 1 12 0v4"/><rect x="6" y="14" width="20" height="14" rx="4" fill="currentColor" fill-opacity=".08"/><path d="M16 20v3"/>
      </svg>
      <span class="num">${fmt(n.v)}</span>
    </div>`).join("");
}
