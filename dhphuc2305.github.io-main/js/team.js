/* =========================================================
   team.js — phần Nhóm: thành viên, phần dùng AI, mã QR
   Thư viện vẽ mã QR chỉ được tải khi người dùng cuộn gần tới phần này.
   ========================================================= */
import { NOTES } from "./theme.js";
import { CONFIG, TEAM, AI_USAGE } from "./config.js";
import { toast } from "./ui.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const QR_LIB = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

export function initTeam() {
  /* Thành viên: avatar là 2 chữ cái cuối của tên, tô màu theo 1 tờ tiền */
  $("members").innerHTML = TEAM.map((m, i) => {
    const n = NOTES[(i * 2 + 1) % NOTES.length];
    const initials = m.name.trim().split(/\s+/).slice(-2).map(w => w[0]).join("").toUpperCase();
    return `<li class="mem glass-strong lift">
      <span class="ava" style="--a1:${n.c1};--a2:${n.c2}" aria-hidden="true"><i style="position:relative;z-index:1;font-style:normal">${esc(initials)}</i></span>
      <span><b>${esc(m.name)}</b>${m.role ? `<span>${esc(m.role)}</span>` : ""}</span>
    </li>`;
  }).join("");

  $("uses").innerHTML = AI_USAGE.map(u => `<li><b>${esc(u.tool)}</b><p>${esc(u.what)}</p></li>`).join("");

  /* Mã QR trỏ về trang chủ của web (thư mục chứa trang này) */
  const siteUrl = location.origin + location.pathname.replace(/[^/]*$/, "");
  $("qr-url").textContent = siteUrl;
  $("repo").href = CONFIG.REPO_URL;

  function drawQR() {
    const box = $("qr");
    if (typeof QRCode === "undefined") { box.textContent = siteUrl; box.style.fontSize = "12px"; return; }
    box.innerHTML = "";
    new QRCode(box, { text: siteUrl, width: 220, height: 220, colorDark: "#16213A", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
  }
  new IntersectionObserver((es, obs) => {
    if (!es[0].isIntersecting) return;
    obs.disconnect();
    const s = document.createElement("script");
    s.src = QR_LIB; s.onload = drawQR; s.onerror = drawQR;
    document.head.appendChild(s);
  }, { rootMargin: "600px 0px" }).observe($("qr"));

  $("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(siteUrl); toast("Đã sao chép link", "ok"); $("live").textContent = "Đã sao chép link"; }
    catch (e) { toast("Không sao chép được, hãy chép tay link bên trên", "err"); }
  });
}
