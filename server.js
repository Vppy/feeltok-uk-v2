// MIME-aware static preview server for the precompiled FeelTok browser modules.
// The backend API and Socket.IO server remain provided by backend/server.js.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const root = path.resolve(__dirname);
const requestedPort = process.argv[2] || process.env.PORT || "3000";
const port = Number.parseInt(requestedPort, 10) || 3000;
const spaRoutes = new Set(["/auth", "/invite", "/profile", "/notifications", "/settings"]);
const noStoreExtensions = new Set([".html", ".jsx", ".ts", ".tsx", ".css"]);
const mimeTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".jsx": "text/javascript; charset=utf-8",
  ".ts": "text/javascript; charset=utf-8",
  ".tsx": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

function pathFromRequest(requestUrl) {
  try {
    return decodeURIComponent(new URL(requestUrl || "/", "http://localhost").pathname);
  } catch {
    return null;
  }
}

function isInsideRoot(filePath) {
  const relative = path.relative(root, filePath);
  return relative === "" || (!relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

function fileForPath(requestPath) {
  const candidatePath = spaRoutes.has(requestPath) ? "/index.html" : requestPath;
  const filePath = path.resolve(root, "." + candidatePath);
  if (!isInsideRoot(filePath)) return null;

  let stats;
  try {
    stats = fs.statSync(filePath);
  } catch {
    return null;
  }

  if (stats.isDirectory()) {
    const directoryIndex = path.join(filePath, "index.html");
    try {
      if (!fs.statSync(directoryIndex).isFile()) return null;
    } catch {
      return null;
    }
    return directoryIndex;
  }

  return stats.isFile() ? filePath : null;
}

function sendError(response, status, message) {
  const body = `${status} ${message}\n`;
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  response.end(body);
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    return sendError(response, 405, "Method Not Allowed");
  }

  const requestPath = pathFromRequest(request.url);
  if (!requestPath) return sendError(response, 400, "Bad Request");

  const filePath = fileForPath(requestPath);
  if (!filePath) return sendError(response, 404, "Not Found");

  let stats;
  try {
    stats = fs.statSync(filePath);
  } catch {
    return sendError(response, 404, "Not Found");
  }

  const extension = path.extname(filePath).toLowerCase();
  const headers = {
    "Content-Type": mimeTypes[extension] || "application/octet-stream",
    "Content-Length": stats.size
  };
  if (noStoreExtensions.has(extension)) headers["Cache-Control"] = "no-store";
  response.writeHead(200, headers);
  if (request.method === "HEAD") return response.end();

  const stream = fs.createReadStream(filePath);
  stream.on("error", () => {
    if (!response.headersSent) sendError(response, 500, "Unable to read file");
    else response.destroy();
  });
  stream.pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`FeelTok preview running at http://localhost:${port}`);
});
