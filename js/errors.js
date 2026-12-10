/* =========================================================
   errors.js — phần "AI sai khi nào?"
   Nội dung lấy từ config.js (AI_ERRORS).
   ========================================================= */
import { AI_ERRORS } from "./config.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function initErrors() {
  /* ---------- Thẻ lật ---------- */
  $("cards").innerHTML = AI_ERRORS.map((e, i) => `
    <li class="fcard">
      <button class="fbtn" aria-pressed="false" aria-describedby="why-${i}">
        <span class="fface front glass-strong">
          ${e.verified ? '<span class="tag real">Đã thử thật</span>' : ""}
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

}
