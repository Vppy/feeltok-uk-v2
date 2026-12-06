"""Static preview server for the precompiled FeelTok browser modules."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import posixpath
import sys
from urllib.parse import unquote, urlsplit


SPA_ROUTES = {"/auth", "/invite", "/profile", "/notifications", "/settings"}
ALLOWED_ROOT_FILES = {"/index.html", "/app.jsx", "/styles.css"}
ALLOWED_DIRECTORIES = {"/admin", "/calendar", "/chat", "/components", "/dashboard", "/lib", "/mindfulness", "/notifications", "/styles", "/timeline"}
PROTECTED_PREFIXES = {
    "/.git", "/.env", "/.vscode", "/backend", "/models", "/node_modules", "/package.json", "/package-lock.json",
    "/server.py", "/server.js", "/tailwind.config.js", "/README.md"
}


class FeelTokHandler(SimpleHTTPRequestHandler):
    """Serve the repository's JSX and TypeScript-named JS as browser modules."""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".jsx": "text/javascript; charset=utf-8",
        ".ts": "text/javascript; charset=utf-8",
        ".tsx": "text/javascript; charset=utf-8",
    }

    def end_headers(self) -> None:
        path = urlsplit(self.path).path
        if path.endswith((".html", ".jsx", ".ts", ".tsx", ".css")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _normalised_path(self) -> str:
        raw_path = unquote(urlsplit(self.path).path)
        if "\\" in raw_path:
            return ""
        normalised = posixpath.normpath(raw_path)
        if not normalised.startswith("/") or any(part == ".." for part in raw_path.split("/")):
            return ""
        return normalised if normalised != "/." else "/"

    def _is_allowed(self) -> bool:
        path = self._normalised_path()
        if not path or any(path == prefix or path.startswith(prefix + "/") for prefix in PROTECTED_PREFIXES):
            return False
        if path in SPA_ROUTES or path == "/":
            return True
        if path in ALLOWED_ROOT_FILES:
            return True
        return any(path == directory or path.startswith(directory + "/") for directory in ALLOWED_DIRECTORIES)

    def send_error(self, code, message=None, explain=None):
        # A static preview server should not disclose whether a protected file exists.
        if code == 403:
            code = 404
        super().send_error(code, message, explain)

    def do_GET(self) -> None:
        """Serve the app shell for client-side routes without a directory page."""
        if not self._is_allowed():
            self.send_error(404, "Not found")
            return
        if urlsplit(self.path).path in SPA_ROUTES:
            self.path = "/index.html"
        super().do_GET()

    def do_HEAD(self) -> None:
        """Keep route headers consistent with GET for client-side routes."""
        if not self._is_allowed():
            self.send_error(404, "Not found")
            return
        if urlsplit(self.path).path in SPA_ROUTES:
            self.path = "/index.html"
        super().do_HEAD()


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    server = ThreadingHTTPServer(("127.0.0.1", port), FeelTokHandler)
    actual_port = server.server_address[1]
    print(f"FeelTok preview running at http://localhost:{actual_port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping FeelTok preview")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
