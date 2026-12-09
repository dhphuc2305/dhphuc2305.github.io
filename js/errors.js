/* =========================================================
   errors.js — trang "AI sai khi nào?"
   Mọi nội dung lấy từ config.js (AI_ERRORS, TEST_RESULTS, FIX_NOTE, SHEETS_URL).
   Chưa có số liệu thật thì hiện lời nhắc, KHÔNG vẽ số giả.
   ========================================================= */
import { applyTheme, getTheme, rosette } from "./theme.js";
import { CONFIG, AI_ERRORS, TEST_RESULTS, FIX_NOTE } from "./config.js";
import { initFx } from "./fx.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

applyTheme(getTheme(), { instant: true });
rosette($("guil-bg"), 16, 9);

/* ---------- Thẻ lật ---------- */
$("cards").innerHTML = AI_ERRORS.map((e, i) => `
  <li class="fcard">
    <button class="fbtn" aria-pressed="false" aria-describedby="why-${i}">
      <span class="fface front glass-strong">
        <span class="tag ${e.verified ? "real" : "todo"}">${e.verified ? "Đã thử thật" : "Cần xác nhận"}</span>
        <h3>${esc(e.title)}</h3>
        <span class="label">AI đoán gì</span>
        <span class="said">${esc(e.said)}</span>
        <span class="hint">Chạm để xem vì sao <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/></svg></span>
      </span>
      <span class="fface back">
        <span class="label">Vì sao sai</span>
        <span class="why" id="why-${i}">${esc(e.why)}</span>
        <span class="hint">Chạm để lật lại</span>
      </span>
    </button>
  </li>`).join("");

document.querySelectorAll(".fcard").forEach(card => {
  const btn = card.querySelector(".fbtn");
  btn.addEventListener("click", () => {
    const on = card.classList.toggle("flipped");
    btn.setAttribute("aria-pressed", String(on));
  });
});

const todo = AI_ERRORS.filter(e => !e.verified).length;
if (todo) {
  $("todo-banner").hidden = false;
  $("todo-text").textContent = `${todo}/${AI_ERRORS.length} trường hợp mới là dự đoán của nhóm, chưa thử thật. Nhóm sẽ cập nhật sau khi chạy bộ thử.`;
}

/* ---------- Biểu đồ V1 / V2 ---------- */
const groups = Object.keys(TEST_RESULTS.V1);
const hasData = groups.some(g => TEST_RESULTS.V1[g][1] || TEST_RESULTS.V2[g][1]);
const pct = ([ok, total]) => total ? Math.round(ok / total * 100) : 0;

if (!hasData) {
  $("chart").innerHTML = `
    <h3 style="margin-bottom:12px">Tỉ lệ đúng theo tình huống</h3>
    <div class="empty-chart">Chưa có số liệu. Sau khi chạy bộ thử trên web, nhóm điền <code>[số lần đúng, tổng số lần]</code>
    vào <code>TEST_RESULTS</code> trong <code>js/config.js</code>, biểu đồ sẽ tự vẽ.</div>`;
} else {
  const sum = ver => groups.reduce((a, g) => [a[0] + TEST_RESULTS[ver][g][0], a[1] + TEST_RESULTS[ver][g][1]], [0, 0]);
  const rows = groups.map(g => [g, TEST_RESULTS.V1[g], TEST_RESULTS.V2[g]]).concat([["Tổng cộng", sum("V1"), sum("V2")]]);
  const bar = (tag, cls, r) => `<div class="cb ${cls}"><span>${tag}</span><span class="tr"><i style="--w:${pct(r)}%"></i></span><span class="val">${r[1] ? pct(r) + "%" : "—"}</span></div>`;
  $("chart").innerHTML = `
    <h3 style="margin-bottom:12px">Tỉ lệ đúng theo tình huống</h3>
    <div class="legend"><span><i style="background:#9aa6bf"></i>Phiên bản 1</span><span><i style="background:linear-gradient(90deg,var(--c1),var(--c2))"></i>Phiên bản 2</span></div>
    ${rows.map(([g, a, b]) => `
      <div class="cg">
        <div class="cg-head">${esc(g)}<span>${a[0]}/${a[1]} → ${b[0]}/${b[1]}</span></div>
        ${bar("V1", "v1", a)}${bar("V2", "v2", b)}
      </div>`).join("")}`;
  // Thanh chạy dài ra khi cuộn tới biểu đồ
  new IntersectionObserver((es, obs) => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); obs.disconnect(); } });
  }, { threshold: 0.3 }).observe($("chart"));
}

$("fix-note").textContent = FIX_NOTE || "Nhóm sẽ ghi rõ sau khi làm phiên bản 2 (ví dụ: thêm lớp Vật lạ, thêm ảnh gấp mép và đèn vàng).";
if (CONFIG.SHEETS_URL) { $("sheets-btn").hidden = false; $("sheets-btn").href = CONFIG.SHEETS_URL; }

initFx();
