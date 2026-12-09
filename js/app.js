/* =========================================================
   app.js — điểm khởi động duy nhất của web
   Gọi phần khởi tạo của từng màn hình. Một phần lỗi không làm hỏng
   các phần còn lại (mỗi phần bọc trong try/catch). Cuối cùng bật router
   để hiện đúng màn theo địa chỉ (#/scan, #/quest…).
   ========================================================= */
import { getTheme, applyTheme, rosette } from "./theme.js";
import { CONFIG } from "./config.js";
import { accordions, tabs } from "./ui.js";
import { initRouter, currentScreen } from "./router.js";
import { initHome } from "./home.js";
import { initScan } from "./scan.js";
import { initGuide } from "./guide.js";
import { initErrors } from "./errors.js";
import { initQuest } from "./quest.js";
import { initTeam } from "./team.js";

const $ = id => document.getElementById(id);

applyTheme(getTheme(), { instant: true });   // đồng bộ màu đã lưu
rosette($("guil-bg"), 16, 9);
$("repo-link").href = CONFIG.REPO_URL;

function safe(name, fn) {
  try { return fn(); } catch (err) { console.error(`[monee] Lỗi khi khởi tạo phần ${name}:`, err); return null; }
}

safe("Trang chủ", initHome);
const scanAI = safe("Quét tiền", initScan);
safe("Hướng dẫn", initGuide);
safe("AI sai khi nào", initErrors);
const quest = safe("Quest", () => initQuest({ getScanAI: () => scanAI }));
safe("Nhóm", initTeam);

accordions();
tabs();

/* Rời màn Quét tiền → tắt camera (không để camera chạy ngầm khi không nhìn thấy).
   Kết quả vừa quét, ngưỡng, danh sách "Vừa quét" vẫn được giữ nguyên. */
document.addEventListener("monee:screen", e => {
  if (e.detail.from === "scan" && scanAI && scanAI.running) scanAI.stop();
});

initRouter();

/* Dành cho nhóm thử giao diện khi không có tiền thật: mở Console (F12), gõ  monee.simulate(500000)
   Đang ở màn Quest thì lệnh đi vào Quest (cần thêm ?test=1 vào link), không thì vào AI của màn Quét tiền.
   KHÔNG dùng khi chạy bộ thử. */
window.monee = {
  /* monee.simulate(500000) · monee.simulate(100, "USD") · monee.simulate(50, "EUR") · monee.simulate(20, "CNY") */
  simulate(v, cur) {
    const target = currentScreen() === "quest" && quest ? quest.ai : scanAI;
    return target && target.simulate(v, cur);
  },
  get ai() { return scanAI; },
  get questAI() { return quest && quest.ai; }
};
