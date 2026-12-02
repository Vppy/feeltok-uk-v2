// Tiny static server: serves .jsx/.ts as JavaScript, falls back to index.html for routes like /auth, /invite, /profile
const http = require("http"), fs = require("fs"), path = require("path");
const root = __dirname, port = process.env.PORT || 3000;
const types = { ".html":"text/html", ".css":"text/css", ".js":"text/javascript", ".jsx":"text/javascript", ".ts":"text/javascript", ".json":"application/json", ".svg":"image/svg+xml", ".png":"image/png", ".jpg":"image/jpeg", ".ico":"image/x-icon" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) f = path.join(root, "index.html");
  res.writeHead(200, { "Content-Type": (types[path.extname(f)] || "application/octet-stream") + "; charset=utf-8" });
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log("FeelTok running at http://localhost:" + port));