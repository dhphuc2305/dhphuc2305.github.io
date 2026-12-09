/* =========================================================
   scan.js — phần Quét tiền (#scan)
   Nhận sự kiện từ MoneeAI (ai.js) rồi cập nhật giao diện.
   ========================================================= */
import { ALL_NOTES, CURRENCIES, fmt, money, spoken, getTheme, rippleFrom, rosette, reduceMotion } from "./theme.js";
import { CONFIG } from "./config.js";
import { MoneeAI, preloadLibs } from "./ai.js";
import { toast } from "./ui.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const EMPTY = `<p class="empty">Bật camera để xem AI đoán từng mệnh giá bao nhiêu phần trăm.</p>`;

export function initScan() {
  rosette($("idle-rosette"), 12, 7);

  const ai = new MoneeAI();
  const view = $("view");

  /* ---------- Link model: lấy từ config.js; nếu trống thì cho người dùng dán ---------- */
  const urlField = $("model-url");
  function modelUrl() {
    return CONFIG.MODEL_URL || urlField.value.trim() || localStorage.getItem("monee_model") || "";
  }
  if (!CONFIG.MODEL_URL) {
    $("model-box").hidden = false;
    urlField.value = localStorage.getItem("monee_model") || "";
  }
  urlField.addEventListener("input", () => urlField.classList.remove("invalid"));

  /* ---------- Nút bấm ---------- */
  document.querySelectorAll("[data-start]").forEach(b => {
    b.addEventListener("click", start);
    // Có ý định bấm (rê chuột / chạm vào nút) → tải trước thư viện AI cho nhanh
    b.addEventListener("pointerenter", preloadLibs, { once: true });
    b.addEventListener("focus", preloadLibs, { once: true });
  });
  $("btn-flip").addEventListener("click", () => ai.flip());
  $("btn-stop").addEventListener("click", () => ai.stop());
  urlField.addEventListener("keydown", e => { if (e.key === "Enter") start(); });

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
    if (voiceOn) { speak("Đã bật đọc to mệnh giá"); toast("Đã bật đọc to mệnh giá", "ok"); }
    else { if ("speechSynthesis" in window) speechSynthesis.cancel(); toast("Đã tắt đọc to"); }
  });
  function speak(text) {
    $("live").textContent = text;                   // trình đọc màn hình cũng đọc được
    if (!voiceOn || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "vi-VN"; u.rate = 1;
    speechSynthesis.speak(u);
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
    const startBtn = $("btn-start");
    startBtn.disabled = state === "loading" || live;
    startBtn.classList.toggle("is-busy", state === "loading");
    startBtn.textContent = state === "loading" ? "Đang mở" : live ? "Camera đang bật" : "Bật camera";
    $("btn-flip").disabled = !live;
    $("btn-stop").disabled = !live;
    $("status").textContent = live ? "Đang tìm tờ tiền" : state === "loading" ? "Đang chuẩn bị" : "Camera đang tắt";
    const msg = $("msg");
    msg.textContent = text || "";
    msg.classList.toggle("err", state === "error");
    if (state === "error") toast("Chưa bật được camera. Xem hướng dẫn ngay dưới khung.", "err");
    if (state === "error" && e.detail.code === "NO_MODEL") { $("model-box").hidden = false; urlField.classList.add("invalid"); urlField.focus(); }
    if (state !== "live") {
      setRing(0); setHold(0);
      view.classList.remove("found", "cooldown");
      $("pred-list").innerHTML = EMPTY;
    }
  });

  /* ---------- Mỗi lần dự đoán: vẽ 3 lớp cao nhất + vòng độ tin cậy ---------- */
  ai.addEventListener("predict", e => {
    const { preds, top } = e.detail;
    setRing(top.p);
    $("pred-list").innerHTML = preds.slice(0, 3).map((x, i) => {
      const pct = Math.round(x.p * 100);
      const name = x.info.kind === "note" ? `${money(x.info.note)} · ${CURRENCIES[x.info.note.cur].name}`
                 : x.info.kind === "other" ? "Không phải tiền"
                 : `${x.label} (chưa khớp mệnh giá)`;
      return `<div class="prow${i === 0 ? " top" : ""}">
        <span class="pn">${esc(name)}</span><span class="pp num">${pct}%</span>
        <span class="pt"><i style="transform:scaleX(${(x.p).toFixed(3)})"></i></span></div>`;
    }).join("");
  });

  ai.addEventListener("hint", e => {
    if (!ai.locked) $("status").textContent = e.detail.text;
    setHold(e.detail.progress);
  });

  ai.addEventListener("cooldown", e => {
    const active = e.detail.state === "active";
    view.classList.toggle("cooldown", active);
    $("status").textContent = active ? "Hiệu ứng đang chạy · chờ quét tiếp" : "Đang tìm tờ tiền";
  });

  /* ---------- CHỐT 1 mệnh giá: số đếm nhảy, chuông, đọc to, sóng nước ---------- */
  ai.addEventListener("lock", e => {
    const { note, p, simulated } = e.detail;
    // Nốt chuông theo thứ tự mệnh giá trong loại tiền đó (tờ nhỏ = nốt thấp)
    const idx = ALL_NOTES.filter(n => n.cur === note.cur).indexOf(note);
    const cur = CURRENCIES[note.cur];
    view.classList.add("found");
    setHold(0);
    $("status").textContent = simulated ? "Mô phỏng (không phải AI)" : "Đã nhận ra";
    $("rd-label").textContent = (simulated ? "Mô phỏng giao diện" : "AI vừa nhận ra") + (note.cur !== "VND" ? ` · ${cur.name}` : "");
    $("rd-words").textContent = spoken(note);
    countUp($("rd-amount"), note);
    setRing(p);
    chime(Math.max(0, idx));
    if (navigator.vibrate) try { navigator.vibrate(40); } catch (err) {}
    speak(spoken(note));
    if (getTheme() !== note) rippleFrom(view, note);
    addRecent(note, simulated);
  });

  ai.addEventListener("release", () => {
    view.classList.remove("found");
    $("rd-label").textContent = "Lần chốt gần nhất";
  });

  return ai;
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

/* ---------- Tiện ích giao diện ---------- */
const RING = 2 * Math.PI * 52;
function setRing(p) {
  $("ring-val").style.strokeDashoffset = String(RING * (1 - p));
  $("ring-txt").textContent = Math.round(p * 100) + "%";
}
function setHold(p) { $("hold").style.transform = `scaleX(${Math.min(1, p)})`; }

/* Số chạy từ 0 lên mệnh giá trong ~0,7 giây (easing "chậm dần về cuối").
   Tiền Việt: "500.000đ" · ngoại tệ: "$100", "€50", "¥20" (ký hiệu nhỏ đặt trước số) */
let countRaf = 0;
function countUp(el, note) {
  const to = note.v, c = CURRENCIES[note.cur];
  const html = v => c.pre ? `<small class="pre">${c.sym}</small>${fmt(v)}<small>${c.code}</small>` : `${fmt(v)}<small>${c.sym}</small>`;
  const step10 = to >= 10000 ? 1000 : to >= 100 ? 10 : 1;
  cancelAnimationFrame(countRaf);
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  if (reduceMotion()) { el.innerHTML = html(to); return; }
  const t0 = performance.now(), D = 700;
  (function step(now) {
    const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(2, -10 * k);
    const v = k < 1 ? Math.round(to * e / step10) * step10 : to;
    el.innerHTML = html(v);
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
      <i aria-hidden="true"></i><b class="num">${esc(money(r.note))}</b>
      <span>${r.simulated ? "mô phỏng" : r.time.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
    </li>`).join("");
}
