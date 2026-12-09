/* =========================================================
   ui.js — các thành phần giao diện dùng chung
   - tabs(): tab trong một màn hình (segmented control)
   - accordions(): mở/đóng các khối thu gọn
   - openSheet()/closeSheet(): modal có hiệu ứng vào/ra
   - toast(): thông báo nhỏ
   ========================================================= */

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Accordion ----------
   <button class="acc-btn" aria-expanded="false" aria-controls="p1">…</button>
   <div class="acc-panel" id="p1" role="region"><div><div class="acc-body">…</div></div></div> */
export function accordions(root = document) {
  root.querySelectorAll(".acc-btn").forEach(btn => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel) return;
    const set = open => {
      btn.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("open", open);
      panel.inert = !open;
    };
    set(btn.getAttribute("aria-expanded") === "true");
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  });
}

/* ---------- Tab trong một màn (segmented control kiểu iOS) ----------
   <div class="seg" role="tablist"><span class="seg-pill"></span>
     <button role="tab" aria-controls="p1">…</button>…</div>
   <div class="tab-panel" id="p1" role="tabpanel">…</div>
   Viên kính trượt tới tab được chọn; panel mới hiện bằng fade + trượt nhẹ. */
export function tabs(root = document) {
  root.querySelectorAll(".seg").forEach(seg => {
    const btns = [...seg.querySelectorAll('[role="tab"]')];
    const pill = seg.querySelector(".seg-pill");
    const place = b => {
      if (!pill || !b.offsetWidth) return;
      pill.style.width = b.offsetWidth + "px";
      pill.style.transform = `translate3d(${b.offsetLeft}px,0,0)`;
      pill.classList.add("on");
    };
    const select = (b, focus) => {
      btns.forEach(x => {
        const on = x === b, panel = document.getElementById(x.getAttribute("aria-controls"));
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        if (panel) {
          const was = !panel.hidden;
          panel.hidden = !on;
          if (on && !was && !reduced()) { panel.classList.remove("tab-in"); void panel.offsetWidth; panel.classList.add("tab-in"); }
        }
      });
      place(b);
      if (focus) b.focus();
      seg.dispatchEvent(new CustomEvent("tabchange", { detail: { id: b.getAttribute("aria-controls") } }));
    };
    btns.forEach((b, i) => {
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", e => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); select(btns[(i + d + btns.length) % btns.length], true); }
      });
    });
    select(btns.find(b => b.getAttribute("aria-selected") === "true") || btns[0]);
    // Màn đang ẩn thì chưa đo được bề rộng → đo lại khi màn hiện ra / đổi cỡ cửa sổ
    const refresh = () => { const b = btns.find(x => x.getAttribute("aria-selected") === "true"); if (b) place(b); };
    document.addEventListener("monee:screen", () => requestAnimationFrame(refresh));
    addEventListener("resize", refresh);
    if (document.fonts) document.fonts.ready.then(refresh);
  });
}

/* ---------- Modal ----------
   Mở: showModal() rồi khung hình sau mới gắn .show → CSS chạy transition.
   Đóng: gỡ .show, đợi transition xong mới close(). */
export function openSheet(dlg, { lockScroll = false } = {}) {
  if (dlg.open) return;
  dlg.showModal();
  if (lockScroll) document.documentElement.classList.add("modal-open");
  requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.add("show")));
}
export function closeSheet(dlg) {
  if (!dlg.open || dlg.dataset.closing) return;
  dlg.dataset.closing = "1";
  dlg.classList.remove("show");
  const done = () => {
    delete dlg.dataset.closing;
    dlg.close();
    if (!document.querySelector("dialog.sheet[open]")) document.documentElement.classList.remove("modal-open");
  };
  if (reduced()) return done();
  const card = dlg.querySelector(".sheet-card");
  let finished = false;
  const finish = () => { if (!finished) { finished = true; done(); } };
  card?.addEventListener("transitionend", finish, { once: true });
  setTimeout(finish, 480);                 // phòng khi transitionend không tới
}
/* Bấm phím Esc: chặn đóng "cụt", chạy hiệu ứng đóng thay vào đó; bấm ra ngoài thẻ cũng đóng */
export function wireSheet(dlg, onClose) {
  dlg.addEventListener("cancel", e => { e.preventDefault(); closeSheet(dlg); });
  dlg.addEventListener("click", e => {
    if (e.target === dlg || e.target.closest("[data-close]")) closeSheet(dlg);
  });
  if (onClose) dlg.addEventListener("close", onClose);
}

/* ---------- Toast ---------- */
let toastEl = null, toastT = 0;
export function toast(text, kind = "") {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
  }
  // Nằm trong hộp thoại đang mở (nếu có) để không bị lớp nền của modal che
  const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
  if (toastEl.parentNode !== host) host.appendChild(toastEl);
  toastEl.className = "toast" + (kind ? " " + kind : "");
  toastEl.innerHTML = (kind ? `<i aria-hidden="true">${kind === "ok" ? "✓" : "!"}</i>` : "") + `<span></span>`;
  toastEl.lastChild.textContent = text;
  requestAnimationFrame(() => toastEl.classList.add("on"));
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove("on"), 2600);
}
