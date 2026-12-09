/* =========================================================
   quest.js — Monee Quest: Unlock the Nine Notes
   Đây là phần "AI điều khiển web": AI chốt tờ nào thì ô đó mở khóa.
   Màn chơi là một màn hình riêng (#quest, địa chỉ index.html#/quest).

   Trò chơi đi qua 4 giai đoạn (biến state.phase):
     "ready"  → màn chờ, chọn chế độ
     "count"  → đếm ngược 3-2-1
     "play"   → đang chơi, nghe sự kiện "lock" từ ai.js
     "done"   → hiện kết quả
   ========================================================= */
import { NOTES, fmt, money, spoken, getTheme, rippleFrom, rippleChroma, rosette, reduceMotion } from "./theme.js";
import { CONFIG } from "./config.js";
import { MoneeAI, preloadLibs } from "./ai.js";
import { confetti } from "./fx.js";
import { openSheet, closeSheet, wireSheet, toast } from "./ui.js";

const $ = id => document.getElementById(id);
const reduced = reduceMotion();
// Thêm ?test=1 vào cuối link thì Quest nhận cả lệnh monee.simulate() (chỉ để thử giao diện)
const TEST = new URLSearchParams(location.search).get("test") === "1";

const MODES = {
  collect: { name: "Sưu tầm", timeLabel: "Thời gian" },
  blitz:   { name: "Thử thách 60 giây", timeLabel: "Còn lại" }
};
const BLITZ_MS = 60000;

const state = {
  phase: "ready",
  mode: localStorage.getItem("monee_qmode") || "collect",
  open: new Set(),        // các mệnh giá đã mở
  start: 0,
  end: 0,
  timer: null
};

let ai = null, view = null;

/* =========================================================
   BẢNG 9 Ô
   ========================================================= */
const LOCK_SVG = `<svg class="lock" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path class="shackle" d="M10 14v-4a6 6 0 0 1 12 0v4"/><rect x="6" y="14" width="20" height="14" rx="4" fill="currentColor" fill-opacity=".08"/><path d="M16 20v3"/></svg>`;

function renderBoard() {
  $("board").innerHTML = NOTES.map((n, i) => `
    <li class="tile" id="tile-${n.v}" data-i="${i}" style="--n1:${n.c1};--n2:${n.c2}">
      <span class="sr" id="tile-sr-${n.v}">Ô ${fmt(n.v)} đồng: đang khóa</span>
      <div class="inner" aria-hidden="true">
        <div class="face locked">${LOCK_SVG}<span class="v num">${fmt(n.v)}</span></div>
        <div class="face unlocked">
          <svg class="guil-t"></svg>
          <span class="t">${n.mat}</span>
          <span class="v num">${fmt(n.v)}<small>đ</small></span>
        </div>
      </div>
    </li>`).join("");
  document.querySelectorAll(".guil-t").forEach((s, i) => rosette(s, 7, 4 + (i % 5)));
}

/* Mở khóa 1 ô: (1) chốt khóa bật lên (2) ô lật 3D (3) bắn hạt màu (4) các ô xung quanh rung theo sóng */
function unlock(note) {
  const tile = $("tile-" + note.v);
  if (state.open.has(note.v)) {                          // đã mở rồi → rung nhẹ báo "có rồi"
    tile.classList.remove("again"); void tile.offsetWidth; tile.classList.add("again");
    toast(`Ô ${fmt(note.v)} đã mở rồi, tìm tờ khác nhé`);
    return;
  }
  state.open.add(note.v);
  $("tile-sr-" + note.v).textContent = `Ô ${fmt(note.v)} đồng: đã mở khóa`;
  tile.classList.add("unlocking");
  setTimeout(() => {
    tile.classList.add("open");
    burst(tile, note);
    quake(Number(tile.dataset.i));
  }, reduced ? 0 : 300);
  unlockSound(NOTES.indexOf(note));
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
  if (getTheme() !== note) rippleFrom(tile, note);
  updateStats();
  $("live").textContent = `Mở khóa ${note.words} đồng. ${state.open.size} trên 9.`;
  if (state.open.size === NOTES.length) setTimeout(() => finish(true), reduced ? 200 : 1300);
}

function burst(tile, note) {
  if (reduced) return;
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("span");
    const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
    s.className = "spark";
    s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
    s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
    s.style.setProperty("--sc", i % 3 ? note.c2 : (i % 2 ? "#fff" : note.c1));
    tile.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

/* Sóng lan qua các ô: ô càng xa thì rung càng trễ (khoảng cách tính theo hàng/cột) */
function quake(i) {
  if (reduced) return;
  const r0 = Math.floor(i / 3), c0 = i % 3;
  document.querySelectorAll(".tile").forEach((t, j) => {
    if (j === i) return;
    const d = Math.hypot(Math.floor(j / 3) - r0, (j % 3) - c0);
    t.style.setProperty("--qd", (d * 90) + "ms");
    t.classList.remove("quake"); void t.offsetWidth; t.classList.add("quake");
  });
}

/* =========================================================
   GIAI ĐOẠN TRÒ CHƠI
   ========================================================= */
function setPhase(p) {
  state.phase = p;
  $("quest").dataset.phase = p;
  $("ov-ready").hidden = p !== "ready";
  $("ov-count").hidden = p !== "count";
}

async function begin() {
  ensureAudio();
  if (!ai.running) {
    const b = $("btn-begin");
    b.disabled = true; b.classList.add("is-busy");
    const ok = await ai.start(CONFIG.MODEL_URL || localStorage.getItem("monee_model"), view);
    b.disabled = false; b.classList.remove("is-busy");
    if (!ok) return;                                    // lỗi camera/model: thông báo đã hiện ở khung camera
  }
  countdown();
}

function countdown() {
  clearVictoryTheme();
  setPhase("count");
  state.open.clear(); renderBoard(); updateStats(true);
  const el = $("count-num");
  const seq = ["3", "2", "1", "Bắt đầu!"];
  let k = 0;
  (function next() {
    if (state.phase !== "count") return;
    if (k >= seq.length) return play();
    el.textContent = seq[k];
    el.classList.toggle("go", k === seq.length - 1);
    el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
    tone(k < 3 ? 660 : 990, 0, .25, .07);
    k++;
    setTimeout(next, reduced ? 400 : 800);
  })();
}

function play() {
  setPhase("play");
  state.start = Date.now(); state.end = 0;
  clearInterval(state.timer);
  state.timer = setInterval(tick, 200);
  tick();
  $("live").textContent = state.mode === "blitz" ? "Bắt đầu! Bạn có 60 giây." : "Bắt đầu! Mở đủ 9 ô càng nhanh càng tốt.";
}

function tick() {
  const el = Date.now() - state.start;
  if (state.mode === "blitz") {
    const left = Math.max(0, BLITZ_MS - el);
    $("q-time").textContent = mmss(left);
    $("q-time").classList.toggle("hurry", left <= 10000);
    if (left <= 0) finish(false);
  } else {
    $("q-time").textContent = mmss(el);
  }
}

async function finish(complete) {
  if (state.phase !== "play") return;
  setPhase("done");
  clearInterval(state.timer);
  state.end = Date.now();
  const ms = Math.min(state.end - state.start, state.mode === "blitz" ? BLITZ_MS : Infinity);
  const n = state.open.size;
  const won = n === NOTES.length;

  // Kỷ lục: Sưu tầm → thời gian ngắn nhất; 60 giây → nhiều ô nhất (bằng nhau thì nhanh hơn)
  const key = "monee_best_" + state.mode;
  const best = safeJSON(localStorage.getItem(key));
  let isBest = false;
  if (state.mode === "collect") isBest = complete && (!best || ms < best.ms);
  else isBest = n > 0 && (!best || n > best.n || (n === best.n && ms < best.ms));
  if (isBest) localStorage.setItem(key, JSON.stringify({ ms, n }));

  $("done-mode").textContent = MODES[state.mode].name;
  $("done-main").textContent = state.mode === "collect" ? mmss(ms) : `${n}/9`;
  $("done-unit").textContent = state.mode === "collect" ? "để mở đủ 9 ô" : "ô mở được trong 60 giây";
  $("done-title").textContent = rank(state.mode, ms, n);
  $("done-best").textContent = isBest ? "Kỷ lục mới trên máy này!" : best ? `Kỷ lục: ${fmtBest(state.mode, best)}` : "";
  updateStats();

  if (won && !reduced) {
    try {
      await rippleChroma(NOTES.map(note => note.c2), innerWidth / 2, innerHeight / 2, () => {
        if (state.phase === "done") setVictoryTheme(true);
      });
    } catch (err) {
      console.error("Không thể chạy sóng nước chiến thắng:", err);
    }
    if (state.phase !== "done") return;
    if (!document.documentElement.classList.contains("quest-victory")) setVictoryTheme(true);
  } else {
    setVictoryTheme(won);
  }

  openSheet($("dlg-done"));
  if (n) confetti(NOTES.filter(x => state.open.has(x.v)).map(x => x.c2).concat("#ffffff"));
  [0, 2, 4, 7].forEach((k, j) => tone(SCALE[k], j * .11, .6, .06));
}

/* Danh hiệu theo thành tích */
function rank(mode, ms, n) {
  if (mode === "collect") {
    if (ms <= 60000) return "Danh hiệu: Thần tốc";
    if (ms <= 120000) return "Danh hiệu: Tay nhanh";
    if (ms <= 240000) return "Danh hiệu: Nhà sưu tầm";
    return "Danh hiệu: Kiên trì";
  }
  if (n === 9) return "Danh hiệu: Hoàn hảo";
  if (n >= 6) return "Danh hiệu: Tay nhanh";
  if (n >= 3) return "Danh hiệu: Khởi động tốt";
  return "Thử lại nhé, lần sau sẽ nhanh hơn";
}

function backToReady() {
  clearVictoryTheme();
  clearInterval(state.timer);
  setPhase("ready");
  state.open.clear(); renderBoard(); updateStats(true);
  const cooling = ai.cooldownUntil > performance.now();
  view.classList.toggle("cooldown", cooling);
  $("q-status").textContent = cooling ? "Hiệu ứng mở khóa · chờ quét tiếp"
    : ai.running ? "Đang tìm tờ tiền" : "Camera đang tắt";
}

function setVictoryTheme(active) {
  const root = document.documentElement;
  const dialog = $("dlg-done");
  root.classList.toggle("quest-victory", active);
  dialog.classList.toggle("victory", active);
  $("done-win-theme").hidden = !active;
  if (!active) {
    root.style.removeProperty("--victory-chroma");
    return;
  }

  const colors = NOTES.map(note => note.c2);
  const stops = colors.map((color, i) => `${color} ${(i / colors.length * 100).toFixed(2)}%`);
  stops.push(`${colors[0]} 100%`);
  root.style.setProperty("--victory-chroma", `conic-gradient(from 0deg, ${stops.join(", ")})`);
}

function clearVictoryTheme() {
  setVictoryTheme(false);
}

/* =========================================================
   BẢNG THỐNG KÊ
   ========================================================= */
function updateStats(reset) {
  const n = state.open.size;
  $("q-count").innerHTML = `${n}<span>/9</span>`;
  $("q-bar").style.transform = `scaleX(${(n / 9).toFixed(3)})`;
  $("q-mode").textContent = MODES[state.mode].name;
  $("q-time-label").textContent = MODES[state.mode].timeLabel;
  if (reset) { $("q-time").textContent = state.mode === "blitz" ? "01:00" : "00:00"; $("q-time").classList.remove("hurry"); }
  const best = safeJSON(localStorage.getItem("monee_best_" + state.mode));
  $("q-best").textContent = best ? fmtBest(state.mode, best) : "Chưa có";
  const left = NOTES.filter(x => !state.open.has(x.v)).map(x => fmt(x.v));
  $("q-left").textContent = state.phase === "play" || state.phase === "done"
    ? (left.length ? `Còn thiếu: ${left.join(", ")}` : "Đã đủ 9 mệnh giá!")
    : "Chọn chế độ rồi bấm Bắt đầu.";
}

/* =========================================================
   KHỞI ĐỘNG — gọi từ app.js
   getScanAI(): trả về AI của phần Quét tiền để tắt camera đó khi mở Quest
   (mỗi lúc chỉ một khung dùng camera).
   ========================================================= */
export function initQuest({ getScanAI } = {}) {
  ai = new MoneeAI();
  view = $("q-view");

  /* ---------- Vào / rời màn hình Quest ----------
     Vào: tắt camera của màn Quét tiền (mỗi lúc chỉ một khung dùng camera), tải trước thư viện AI.
     Rời: tắt camera, dừng ván đang chơi (camera không chạy ngầm khi không nhìn thấy). */
  document.addEventListener("monee:screen", e => {
    const { from, to } = e.detail;
    if (to === "quest") {
      const scanAI = getScanAI && getScanAI();
      if (scanAI && scanAI.running) scanAI.stop();
      preloadLibs().catch(() => {});
    } else if (from === "quest") {
      if (ai.running) ai.stop("user", true);
      syncCam("off", "");
      if ($("dlg-done").open) closeSheet($("dlg-done"));
      backToReady();
    }
  });
  wireSheet($("dlg-done"), () => { if (state.phase === "done") backToReady(); });

  /* ---------- Kết nối với AI ---------- */
  ai.addEventListener("lock", e => {
    const { note, simulated } = e.detail;
    view.classList.add("found"); setHold(0);
    $("q-status").textContent = `Đã nhận ra ${money(note)}`;
    if (state.phase !== "play") return;                    // chỉ tính khi đang chơi
    if (simulated && !TEST) { toast("Mô phỏng không được tính trong Quest. Hãy dùng tiền thật.", "err"); return; }
    // Bảng 9 ô là 9 tờ tiền Việt → ngoại tệ không mở ô nào
    if (note.cur !== "VND") { toast(`${spoken(note)} không có trong bảng. Quest chỉ tính tiền Việt.`); return; }
    unlock(note);
  });
  ai.addEventListener("cooldown", e => {
    const active = e.detail.state === "active";
    view.classList.toggle("cooldown", active);
    $("q-status").textContent = active ? "Hiệu ứng mở khóa · chờ quét tiếp"
      : state.phase === "play" ? "Đang tìm tờ tiền"
      : state.phase === "done" ? "Ván đã kết thúc"
      : ai.running ? "Camera đang bật" : "Camera đang tắt";
  });
  ai.addEventListener("status", e => {
    const { state: st, text } = e.detail;
    syncCam(st, text);
    if (st === "error") toast("Chưa bật được camera. Xem dòng nhắc dưới khung camera.", "err");
    // Camera tắt giữa ván → dừng ván, quay lại màn chờ
    if ((st === "off" || st === "error") && (state.phase === "play" || state.phase === "count")) {
      backToReady();
      toast("Camera đã tắt nên ván chơi dừng lại.");
    }
  });
  ai.addEventListener("hint", e => { if (!ai.locked) $("q-status").textContent = e.detail.text; setHold(e.detail.progress); });
  ai.addEventListener("predict", e => {
    const t = e.detail.top;
    $("q-guess").textContent = t.info.kind === "note" ? `${money(t.info.note)} · ${Math.round(t.p * 100)}%` : "—";
  });
  ai.addEventListener("release", () => view.classList.remove("found"));

  /* ---------- Nút bấm ---------- */
  document.querySelectorAll("[data-mode]").forEach(b => {
    b.setAttribute("aria-checked", String(b.dataset.mode === state.mode));
    b.addEventListener("click", () => {
      state.mode = b.dataset.mode;
      localStorage.setItem("monee_qmode", state.mode);
      document.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      updateStats(true);
    });
  });
  $("btn-begin").addEventListener("click", begin);
  $("btn-restart").addEventListener("click", backToReady);
  $("q-flip").addEventListener("click", () => ai.flip());
  $("q-stop").addEventListener("click", () => ai.stop());
  $("q-idle-start").addEventListener("click", () => { ensureAudio(); ai.start(CONFIG.MODEL_URL || localStorage.getItem("monee_model"), view); });
  $("done-again").addEventListener("click", () => { closeSheet($("dlg-done")); setTimeout(countdown, reduced ? 0 : 300); state.phase = "count"; });

  renderBoard();
  setPhase("ready");
  updateStats(true);

  return { ai, test: TEST };
}

/* Cập nhật khung camera nhỏ theo trạng thái */
function syncCam(st, text) {
  const live = st === "live";
  view.classList.toggle("live", live);
  view.classList.remove("cooldown");
  view.classList.toggle("loading", st === "loading");
  $("q-scanner").classList.toggle("live", live);
  $("q-idle").hidden = live;
  $("q-flip").disabled = !live;
  $("q-stop").disabled = !live;
  $("q-status").textContent = live ? "Đang tìm tờ tiền" : st === "loading" ? "Đang chuẩn bị" : "Camera đang tắt";
  $("q-cam-msg").textContent = text || "";
  $("q-cam-msg").classList.toggle("err", st === "error");
  if (!live) { view.classList.remove("found"); setHold(0); }
}

/* =========================================================
   TIỆN ÍCH
   ========================================================= */
function mmss(ms) { const s = Math.ceil(ms / 1000 - 0.001); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.max(0, s) % 60).padStart(2, "0"); }
function fmtBest(mode, b) { return mode === "collect" ? mmss(b.ms) : `${b.n}/9 ô`; }
function safeJSON(s) { try { return JSON.parse(s); } catch (e) { return null; } }
function setHold(p) { $("q-hold").style.transform = `scaleX(${Math.min(1, p)})`; }

let audio = null;
function ensureAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
function tone(f, when, dur, vol) {
  if (!audio) return;
  const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .05);
}
function unlockSound(i) { [0, .09, .18].forEach((w, k) => tone(SCALE[Math.min(8, i + k * 2)], w, .5, .06)); }
