/* =========================================================
   nav.js — vẽ header + tab bar, đánh dấu màn hình đang mở
   LƯU Ý: đây là script THƯỜNG (không phải module), đặt ngay đầu <body>
   để header xuất hiện trước khi trình duyệt vẽ trang → không bị nháy.

   Menu là các link "#/id". router.js bắt link này và chuyển màn hình
   (không cuộn, không tải lại trang), rồi phát sự kiện "monee:screen".
   ========================================================= */
(function () {
  "use strict";

  /* Danh sách màn hình trên menu: thêm/bớt mục chỉ cần sửa mảng này */
  var SCREENS = [
    { id: "home",   label: "Trang chủ",       tab: "Monee",     icon: "home" },
    { id: "scan",   label: "Quét tiền",       tab: "Quét",      icon: "scan" },
    { id: "guide",  label: "Hướng dẫn",       tab: "Hướng dẫn", icon: "guide" },
    { id: "errors", label: "AI sai khi nào?", tab: "AI sai?",   icon: "errors" },
    { id: "quest",  label: "Monee Quest",     tab: "Quest",     icon: "quest" },
    { id: "team",   label: "Nhóm",            tab: "Nhóm",      icon: "team" }
  ];
  /* Màn phụ không có mục riêng trên menu → sáng mục cha */
  var PARENT = { about: "home" };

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
  function href(id) { return id === "home" ? "#/" : "#/" + id; }

  var LOGO =
    '<svg width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">' +
    '<defs><linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe3ff"/><stop offset=".5" stop-color="#b79cff"/><stop offset="1" stop-color="#ffb3e1"/></linearGradient></defs>' +
    '<rect x="4" y="10" width="56" height="44" rx="14" fill="#16213A"/>' +
    '<circle cx="32" cy="32" r="12" fill="none" stroke="url(#logo-g)" stroke-width="4"/>' +
    '<circle cx="32" cy="32" r="4" fill="url(#logo-g)"/></svg>';

  // Ghi nhớ thư mục gốc của web (vd "/monee/") để trang 404 biết đường quay về
  try { localStorage.setItem("monee_base", location.pathname.replace(/[^/]*$/, "")); } catch (e) {}

  /* ---------- Header (desktop) ---------- */
  var desk = SCREENS.map(function (s) {
    return '<a href="' + href(s.id) + '" data-nav="' + s.id + '">' + s.label + "</a>";
  }).join("");

  var header =
    '<a class="skip" href="#main">Bỏ qua menu</a>' +
    '<header class="site-header" id="site-header"><div class="wrap header-bar glass-clear">' +
      '<a class="logo" href="#/" aria-label="Monee, về trang chủ">' + LOGO + "monee</a>" +
      '<nav class="desk-nav" aria-label="Điều hướng chính"><span class="nav-pill" aria-hidden="true"></span>' + desk + "</nav>" +
      '<a class="btn btn-sm header-cta" href="#/scan">Quét tiền</a>' +
    "</div></header>";

  /* ---------- Tab bar (điện thoại) ---------- */
  var tabs = SCREENS.map(function (s) {
    return '<a href="' + href(s.id) + '" data-nav="' + s.id + '" aria-label="' + s.label + '">' + icon(s.icon) + "<span>" + s.tab + "</span></a>";
  }).join("");
  var tabbar = '<nav class="tabbar glass-clear" aria-label="Điều hướng nhanh"><span class="tab-pill" aria-hidden="true"></span>' + tabs + "</nav>";

  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", tabbar);

  var headerEl = document.getElementById("site-header");
  var deskPill = headerEl.querySelector(".nav-pill");
  var tabPill = document.querySelector(".tab-pill");

  /* ---------- Header đặc hơn khi nội dung cuộn dưới nó ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      headerEl.classList.toggle("scrolled", window.scrollY > 12);
      ticking = false;
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Viên chỉ mục trượt tới mục đang mở ---------- */
  function placePill(pill, link) {
    if (!pill) return;
    if (!link || !link.offsetWidth) { pill.classList.remove("on"); return; }
    pill.style.width = link.offsetWidth + "px";
    pill.style.transform = "translate3d(" + link.offsetLeft + "px,0,0)";
    pill.classList.add("on");
  }

  var current = null;
  function setActive(id) {
    id = PARENT[id] || id;
    current = id;
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    placePill(deskPill, headerEl.querySelector('.desk-nav [data-nav="' + id + '"]'));
    placePill(tabPill, document.querySelector('.tabbar [data-nav="' + id + '"]'));
  }
  document.addEventListener("monee:screen", function (e) { setActive(e.detail.to); onScroll(); });

  // Đổi kích thước cửa sổ hoặc font tải xong → đặt lại viên chỉ mục
  function refresh() { if (current) setActive(current); }
  addEventListener("resize", refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
