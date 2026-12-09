/* =========================================================
   scan.js — điều khiển trang Quét tiền (scan.html)
   Nhận sự kiện từ MoneeAI (ai.js) rồi cập nhật giao diện.
   ========================================================= */
import { NOTES, fmt, getTheme, applyTheme, rippleFrom, rosette, reduceMotion } from "./theme.js";
import { CONFIG } from "./config.js";
import { MoneeAI } from "./ai.js";
import { initFx } from "./fx.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

applyTheme(getTheme(), { instant: true });
rosette($("idle-rosette"), 12, 7);
rosette($("guil-bg"), 16, 9);
initFx();

const ai = new MoneeAI();
const view = $("view");

/* ---------- Link model: lấy từ config.js; nếu trống thì cho người dùng dán ---------- */
function modelUrl() {
  return CONFIG.MODEL_URL || $("model-url").value.trim() || localStorage.getItem("monee_model") || "";
}
if (!CONFIG.MODEL_URL) {
  $("model-box").hidden = false;
  $("model-url").value = localStorage.getItem("monee_model") || "";
}

/* ---------- Nút bấm ---------- */
document.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", start));
$("btn-flip").addEventListener("click", () => ai.flip());
$("btn-stop").addEventListener("click", () => ai.stop());
$("model-url").addEventListener("keydown", e => { if (e.key === "Enter") start(); });

async function start() {
  ensureAudio();
  const url = modelUrl();
  if (url && !CONFIG.MODEL_URL) localStorage.setItem("monee_model", url);
  await ai.start(url, view);
}

/* ---------- Ngưỡng chắc chắn ---------- */
const thresh = $("thresh");
thresh.value = Math.round(ai.threshold * 100);
$("thresh-val").textContent = thresh.value + "%";
thresh.addEventListener("input", () => {
  ai.threshold = thresh.value / 100;
  $("thresh-val").textContent = thresh.value + "%";
});

/* ---------- Đọc to (giọng tiếng Việt) ---------- */
let voiceOn = localStorage.getItem("monee_voice") === "1";
const voiceBtn = $("voice");
voiceBtn.setAttribute("aria-checked", String(voiceOn));
voiceBtn.addEventListener("click", () => {
  voiceOn = !voiceOn;
  localStorage.setItem("monee_voice", voiceOn ? "1" : "0");
  voiceBtn.setAttribute("aria-checked", String(voiceOn));
  if (voiceOn) speak("Đã bật đọc to mệnh giá"); else if ("speechSynthesis" in window) speechSynthesis.cancel();
});
function speak(text) {
  $("live").textContent = text;                   // trình đọc màn hình cũng đọc được
  if (!voiceOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "vi-VN"; u.rate = 1;
  speechSynthesis.speak(u);
}

/* ---------- Âm thanh: mỗi mệnh giá một nốt (thang ngũ cung) ---------- */
let audio = null;
function ensureAudio() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {}
}
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
function chime(i) {
  if (!audio) return;
  [[SCALE[i], 0, .08], [SCALE[i] * 1.5, .07, .04]].forEach(([f, w, vol]) => {
    const t = audio.currentTime + w, o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .75);
  });
}

/* ---------- Trạng thái camera ---------- */
ai.addEventListener("status", e => {
  const { state, text } = e.detail;
  const live = state === "live";
  $("scanner").classList.toggle("live", live);
  view.classList.toggle("live", live);
  document.body.classList.toggle("scanning", live);
  $("idle").hidden = live;
  view.classList.toggle("loading", state === "loading");
  $("btn-start").disabled = state === "loading" || live;
  $("btn-start").textContent = state === "loading" ? "Đang mở…" : live ? "Camera đang bật" : "Bật camera";
  $("btn-flip").disabled = !live;
  $("btn-stop").disabled = !live;
  $("status").textContent = live ? "Đang tìm tờ tiền" : state === "loading" ? "Đang chuẩn bị" : "Camera đang tắt";
  const msg = $("msg");
  msg.textContent = text || "";
  msg.classList.toggle("err", state === "error");
  if (state === "error" && e.detail.code === "NO_MODEL") { $("model-box").hidden = false; $("model-url").focus(); }
  if (state !== "live") { setRing(0); setHold(0); view.classList.remove("found"); $("pred-list").innerHTML = `<p class="empty">Bật camera để xem AI đoán từng mệnh giá bao nhiêu phần trăm.</p>`; }
});

/* ---------- Mỗi lần dự đoán: vẽ 3 lớp cao nhất + vòng độ tin cậy ---------- */
ai.addEventListener("predict", e => {
  const { preds, top } = e.detail;
  setRing(top.p);
  $("pred-list").innerHTML = preds.slice(0, 3).map((x, i) => {
    const pct = Math.round(x.p * 100);
    const name = x.info.kind === "note" ? `${fmt(x.info.note.v)} đồng`
               : x.info.kind === "other" ? "Không phải tiền"
               : `${x.label} (chưa khớp mệnh giá)`;
    return `<div class="prow${i === 0 ? " top" : ""}">
      <span class="pn">${esc(name)}</span><span class="pp num">${pct}%</span>
      <span class="pt"><i style="width:${pct}%"></i></span></div>`;
  }).join("");
});

ai.addEventListener("hint", e => {
  if (!ai.locked) $("status").textContent = e.detail.text;
  setHold(e.detail.progress);
});

/* ---------- CHỐT 1 mệnh giá: số đếm nhảy, chuông, đọc to, sóng nước ---------- */
ai.addEventListener("lock", e => {
  const { note, p, simulated } = e.detail;
  const idx = NOTES.indexOf(note);
  view.classList.add("found");
  setHold(0);
  $("status").textContent = simulated ? "Mô phỏng (không phải AI)" : "Đã nhận ra";
  $("rd-label").textContent = simulated ? "Mô phỏng giao diện" : "AI vừa nhận ra";
  $("rd-words").textContent = note.words + " đồng";
  countUp($("rd-amount"), note.v);
  setRing(p);
  chime(idx);
  if (navigator.vibrate) navigator.vibrate(40);
  speak(`${note.words} đồng`);
  if (getTheme().v !== note.v) rippleFrom(view, note);
  addRecent(note, simulated);
});

ai.addEventListener("release", () => {
  view.classList.remove("found");
  $("rd-label").textContent = "Lần chốt gần nhất";
});

/* ---------- Tiện ích giao diện ---------- */
const RING = 2 * Math.PI * 52;
function setRing(p) {
  $("ring-val").style.strokeDashoffset = String(RING * (1 - p));
  $("ring-txt").textContent = Math.round(p * 100) + "%";
}
function setHold(p) { $("hold").style.transform = `scaleX(${Math.min(1, p)})`; }

/* Số chạy từ 0 lên mệnh giá trong ~0,7 giây (easing "chậm dần về cuối") */
let countRaf = 0;
function countUp(el, to) {
  cancelAnimationFrame(countRaf);
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  if (reduceMotion()) { el.innerHTML = `${fmt(to)}<small>đ</small>`; return; }
  const t0 = performance.now(), D = 700;
  (function step(now) {
    const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(2, -10 * k);
    const v = k < 1 ? Math.round(to * e / (to >= 10000 ? 1000 : 100)) * (to >= 10000 ? 1000 : 100) : to;
    el.innerHTML = `${fmt(v)}<small>đ</small>`;
    if (k < 1) countRaf = requestAnimationFrame(step);
  })(t0);
}

/* "Vừa quét": các tờ chốt gần đây trong lượt này (không lưu lại) */
const recent = [];
function addRecent(note, simulated) {
  recent.unshift({ note, simulated, time: new Date() });
  recent.length = Math.min(recent.length, 8);
  $("recent").innerHTML = recent.map(r => `
    <li style="--n1:${r.note.c1};--n2:${r.note.c2}">
      <i aria-hidden="true"></i><b class="num">${fmt(r.note.v)}</b>
      <span>${r.simulated ? "mô phỏng" : r.time.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
    </li>`).join("");
}

/* Dành cho nhóm thử giao diện khi không có tiền thật: mở Console (F12), gõ  monee.simulate(500000)
   KHÔNG dùng khi chạy bộ thử. */
window.monee = { simulate: v => ai.simulate(v), ai };
