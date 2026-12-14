// MIME-aware static preview server for the precompiled FeelTok browser modules.
// The backend API and Socket.IO server remain provided by backend/server.js.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const root = path.resolve(__dirname);
const requestedPort = process.argv[2] || process.env.PORT || "3000";
const parsedPort = Number.parseInt(requestedPort, 10);
const port = Number.isNaN(parsedPort) ? 3000 : parsedPort;
const spaRoutes = new Map([
  ["/auth", "/index.html"],
  ["/invite", "/index.html"],
  ["/profile", "/index.html"],
  ["/notifications", "/index.html"],
  ["/settings", "/index.html"],
  ["/admin", "/admin/index.html"],
  ["/admin/activities", "/admin/index.html"],
  ["/admin/users", "/admin/index.html"]
]);
const noStoreExtensions = new Set([".html", ".jsx", ".ts", ".tsx", ".css"]);
const allowedRootFiles = new Set(["/index.html", "/app.jsx", "/styles.css"]);
const allowedDirectories = new Set(["/admin", "/calendar", "/chat", "/components", "/dashboard", "/lib", "/mindfulness", "/notifications", "/styles", "/timeline"]);
const protectedPrefixes = ["/.git", "/.env", "/.vscode", "/backend", "/models", "/node_modules", "/package.json", "/package-lock.json", "/server.py", "/server.js", "/tailwind.config.js", "/README.md"];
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

function normaliseRequestPath(requestPath) {
  if (!requestPath || requestPath.includes("\\") || requestPath.split("/").includes("..")) return null;
  const normalised = path.posix.normalize(requestPath);
  return normalised.startsWith("/") ? normalised : null;
}

function isStoriesRoute(requestPath) {
  return requestPath === "/stories" || requestPath.startsWith("/stories/");
}

function isAllowedPath(requestPath) {
  const normalised = normaliseRequestPath(requestPath);
  if (!normalised || protectedPrefixes.some((prefix) => normalised === prefix || normalised.startsWith(prefix + "/"))) return false;
  if (normalised === "/" || spaRoutes.has(normalised) || isStoriesRoute(normalised) || allowedRootFiles.has(normalised)) return true;
  return [...allowedDirectories].some((directory) => normalised === directory || normalised.startsWith(directory + "/"));
}

function fileForPath(requestPath) {
  const normalised = normaliseRequestPath(requestPath);
  if (!normalised || !isAllowedPath(normalised)) return null;
  const routePath = normalised.replace(/\/+$/, "") || "/";
  const candidatePath = spaRoutes.get(routePath) || (isStoriesRoute(routePath) ? "/index.html" : normalised);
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
  console.log(`FeelTok preview running at http://localhost:${server.address().port}`);
});
