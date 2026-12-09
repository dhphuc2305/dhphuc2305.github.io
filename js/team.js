/* =========================================================
   team.js — trang Nhóm: thành viên, phần dùng AI, mã QR
   ========================================================= */
import { NOTES, applyTheme, getTheme, rosette } from "./theme.js";
import { CONFIG, TEAM, AI_USAGE } from "./config.js";
import { initFx } from "./fx.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

applyTheme(getTheme(), { instant: true });
rosette($("guil-bg"), 16, 9);

/* Thành viên: avatar là 2 chữ cái cuối của tên, tô màu theo 1 tờ tiền */
$("members").innerHTML = TEAM.map((m, i) => {
  const n = NOTES[(i * 2 + 1) % NOTES.length];
  const initials = m.name.trim().split(/\s+/).slice(-2).map(w => w[0]).join("").toUpperCase();
  return `<li class="mem glass-strong">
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
if (document.readyState === "complete") drawQR(); else addEventListener("load", drawQR);

$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(siteUrl); $("copy").textContent = "Đã sao chép"; }
  catch (e) { $("copy").textContent = "Không sao chép được"; }
  $("live").textContent = $("copy").textContent;
  setTimeout(() => { $("copy").textContent = "Sao chép link"; }, 2000);
});

initFx();
