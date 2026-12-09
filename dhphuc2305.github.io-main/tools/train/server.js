// Máy chủ nhỏ cho việc train: phục vụ trang train + ảnh, nhận model đã train và ghi vào D:\moneee\model
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = __dirname, DATA = path.join(ROOT, "data") // prep.ps1 ghi ảnh vào đây, OUT = process.argv[2] || "D:\\moneee\\model";
const PORT = Number(process.argv[3] || 5520);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".jpg": "image/jpeg", ".json": "application/json" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/list") {
    const out = {};
    for (const c of fs.readdirSync(DATA)) out[c] = fs.readdirSync(path.join(DATA, c)).map(f => `/data/${encodeURIComponent(c)}/${f}`);
    res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify(out));
  }
  if (req.method === "POST" && url.pathname === "/save") {
    const name = path.basename(url.searchParams.get("name") || "");
    if (!/^(model\.json|metadata\.json|weights\.bin|report\.json)$/.test(name)) { res.writeHead(400); return res.end("bad name"); }
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks));
      console.log("saved", name, Buffer.concat(chunks).length);
      res.writeHead(200); res.end("ok");
    });
    return;
  }
  let p = decodeURIComponent(url.pathname); if (p === "/") p = "/trainer.html";
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log("trainer on " + PORT + " → " + OUT));
