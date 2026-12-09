/* =========================================================
   nav.js — vẽ header + tab bar, đánh dấu trang hiện tại, chuyển trang
   LƯU Ý: đây là script THƯỜNG (không phải module), đặt ngay đầu <body>
   để header xuất hiện trước khi trình duyệt vẽ trang → không bị nháy.
   ========================================================= */
(function () {
  "use strict";

  /* Danh sách trang: thêm/bớt trang chỉ cần sửa mảng này */
  var PAGES = [
    { id: "home",   href: "index.html",  label: "Trang chủ",       tab: "Trang chủ", icon: "home" },
    { id: "scan",   href: "scan.html",   label: "Quét tiền",       tab: "Quét",      icon: "scan" },
    { id: "quest",  href: "quest.html",  label: "Monee Quest",     tab: "Quest",     icon: "quest" },
    { id: "guide",  href: "guide.html",  label: "Hướng dẫn",       tab: "Hướng dẫn", icon: "guide" },
    { id: "errors", href: "errors.html", label: "AI sai khi nào?", tab: "AI sai?",   icon: "errors" },
    { id: "team",   href: "team.html",   label: "Nhóm",            tab: "Nhóm",      icon: "team" }
  ];

  var ICONS = {
    home:   '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    scan:   '<path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2"/><rect x="7" y="8.5" width="10" height="7" rx="1.5"/>',
    quest:  '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><path d="M15 17.25h4.5M17.25 15v4.5"/>',
    guide:  '<circle cx="12" cy="12" r="9"/><path d="M12 16.5v-5M12 7.8v.01"/>',
    errors: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.01"/>',
    team:   '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  var LOGO =
    '<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">' +
    '<defs><linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe3ff"/><stop offset=".5" stop-color="#b79cff"/><stop offset="1" stop-color="#ffb3e1"/></linearGradient></defs>' +
    '<rect x="4" y="10" width="56" height="44" rx="14" fill="#16213A"/>' +
    '<circle cx="32" cy="32" r="12" fill="none" stroke="url(#logo-g)" stroke-width="4"/>' +
    '<circle cx="32" cy="32" r="4" fill="url(#logo-g)"/></svg>';

  var current = document.body.getAttribute("data-page") || "home";

  // Ghi nhớ thư mục gốc của web (vd "/monee/") để trang 404 biết đường quay về
  try { localStorage.setItem("monee_base", location.pathname.replace(/[^/]*$/, "")); } catch (e) {}

  /* ---------- Vẽ header (desktop) ---------- */
  var desk = PAGES.map(function (p) {
    var on = p.id === current;
    return '<a href="' + p.href + '"' + (on ? ' aria-current="page"' : "") + ">" +
      (on ? '<span class="nav-pill" aria-hidden="true"></span>' : "") + p.label + "</a>";
  }).join("");

  var header =
    '<header class="site-header"><div class="wrap header-bar glass-clear">' +
      '<a class="logo" href="index.html" aria-label="Monee, về trang chủ">' + LOGO + "monee</a>" +
      '<nav class="desk-nav" aria-label="Điều hướng chính">' + desk + "</nav>" +
      (current === "scan" ? "" : '<a class="btn btn-sm header-cta magnetic" href="scan.html">Quét tiền</a>') +
    "</div></header>";

  /* ---------- Vẽ tab bar (điện thoại) ---------- */
  var tabs = PAGES.map(function (p) {
    var on = p.id === current;
    return '<a href="' + p.href + '"' + (on ? ' aria-current="page"' : "") + ' aria-label="' + p.label + '">' +
      (on ? '<span class="tab-pill" aria-hidden="true"></span>' : "") + icon(p.icon) + "<span>" + p.tab + "</span></a>";
  }).join("");
  var tabbar = '<nav class="tabbar glass-clear" aria-label="Điều hướng nhanh">' + tabs + "</nav>";

  /* Bộ lọc SVG "thấu kính" cho Liquid Glass: nhiễu (feTurbulence) → làm mềm → dùng làm bản đồ
     dịch chuyển điểm ảnh (feDisplacementMap) để hình phía sau kính bị bẻ cong nhẹ */
  var lens =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
    '<filter id="lg-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.01 0.018" numOctaves="2" seed="11" result="noise"/>' +
    '<feGaussianBlur in="noise" stdDeviation="2.5" result="soft"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="soft" scale="42" xChannelSelector="R" yChannelSelector="G"/>' +
    "</filter></svg>";

  // Chỉ trình duyệt nhân Chromium (Chrome, Edge, Cốc Cốc…) vẽ được backdrop-filter: url(...)
  var brands = navigator.userAgentData && navigator.userAgentData.brands;
  if (brands && brands.some(function (b) { return /Chromium/.test(b.brand); })) {
    document.documentElement.classList.add("lens");
  }

  document.body.insertAdjacentHTML("afterbegin", lens + header);
  document.body.insertAdjacentHTML("beforeend", tabbar);

  /* =========================================================
     CHUYỂN TRANG
     - Trình duyệt hỗ trợ View Transitions (Chrome/Edge mới, Safari 18.2+):
       chỉ cần lưu vị trí bấm, phần còn lại CSS lo (xem effects.css).
     - Trình duyệt cũ: tự chạy 1 làn sóng che màn hình rồi mới chuyển trang.
     ========================================================= */
  var hasVT = "CSSViewTransitionRule" in window;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;                 // link ra ngoài: bỏ qua
    if (url.pathname === location.pathname) return;             // cùng trang (vd. #muc): bỏ qua

    // Vị trí bấm tính theo %; bấm bằng bàn phím (clientX = 0) thì lấy giữa phần tử
    var x = e.clientX, y = e.clientY;
    if (!x && !y) { var r = a.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    var px = Math.round(x / innerWidth * 100), py = Math.round(y / innerHeight * 100);
    try { sessionStorage.setItem("monee_vt", JSON.stringify({ x: px, y: py })); } catch (err) {}

    if (hasVT || reduced) return;                               // để trình duyệt tự chuyển

    e.preventDefault();
    var cover = document.createElement("div");
    cover.className = "wave-cover";
    cover.style.setProperty("--x", px + "%");
    cover.style.setProperty("--y", py + "%");
    document.body.appendChild(cover);
    var anim = cover.animate(
      [{ clipPath: "circle(0% at " + px + "% " + py + "%)" }, { clipPath: "circle(150% at " + px + "% " + py + "%)" }],
      { duration: 480, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }
    );
    try { sessionStorage.setItem("monee_fb", "1"); } catch (err) {}
    anim.onfinish = function () { location.href = url.href; };
  });

  /* Trang mới mở sau làn sóng dự phòng: vén lớp phủ ra */
  try {
    if (sessionStorage.getItem("monee_fb")) {
      sessionStorage.removeItem("monee_fb");
      var cover = document.createElement("div");
      cover.className = "wave-cover";
      document.body.appendChild(cover);
      cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" })
        .onfinish = function () { cover.remove(); };
    }
  } catch (err) {}

  /* Bấm nút "Back" quay về trang cũ (trang được giữ trong bộ nhớ): dọn lớp phủ còn sót */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) document.querySelectorAll(".wave-cover").forEach(function (c) { c.remove(); });
  });
})();
