"""Static preview server for the precompiled FeelTok browser modules."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import sys
from urllib.parse import urlsplit


SPA_ROUTES = {"/auth", "/invite", "/profile", "/notifications", "/settings"}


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

    def do_GET(self) -> None:
        """Serve the app shell for client-side routes without a directory page."""
        if urlsplit(self.path).path in SPA_ROUTES:
            self.path = "/index.html"
        super().do_GET()

    def do_HEAD(self) -> None:
        """Keep route headers consistent with GET for client-side routes."""
        if urlsplit(self.path).path in SPA_ROUTES:
            self.path = "/index.html"
        super().do_HEAD()


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    server = ThreadingHTTPServer(("127.0.0.1", port), FeelTokHandler)
    print(f"FeelTok preview running at http://localhost:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping FeelTok preview")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
