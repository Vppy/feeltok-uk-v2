const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "../..");
const styleFiles = ["styles.css", ...fs.readdirSync(path.join(root, "styles")).filter((file) => file.endsWith(".css")).map((file) => path.join("styles", file))];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function luminance(hex) {
  const channels = [0, 2, 4].map((offset) => parseInt(hex.slice(offset + 1, offset + 3), 16) / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("frontend styles have balanced rules and responsive/accessibility primitives", () => {
  for (const file of styleFiles) {
    const css = read(file);
    assert.equal(css.split("{").length, css.split("}").length, `${file} has unbalanced braces`);
  }
  const responsive = read("styles.css") + read("styles/assigned-pages.css") + read("styles/features.css") + read("styles/integration-pages.css");
  assert.match(responsive, /@media\s*\(/, "responsive media queries are required");
  assert.match(read("styles.css"), /img[^{]*\{[^}]*max-width:\s*100%/s, "images must remain fluid");
  assert.match(responsive, /:focus-visible/, "keyboard focus styles are required");
  assert.match(responsive, /prefers-reduced-motion/, "reduced motion support is required");
  assert.match(read("styles/features.css"), /\.notify-dropdown\s*\{[^}]*background:\s*#FFF9F2/s, "notification dropdown needs an opaque surface");
  assert.match(read("styles.css"), /overflow-x:\s*clip/, "the application shell must prevent horizontal overflow");
});

test("primary FeelTok text colours meet WCAG AA normal-text contrast", () => {
  const checks = [
    ["#2A1A1D", "#FFF9F2"],
    ["#5C474A", "#FFF9F2"],
    ["#6E585B", "#FFF9F2"],
    ["#8A4D54", "#FFF9F2"],
    ["#753D44", "#FFF9F2"],
    ["#FFF9F2", "#8A4D54"]
  ];
  for (const [foreground, background] of checks) assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background} is below 4.5:1`);
});

test("assigned UI exposes keyboard and screen-reader affordances", () => {
  const calendar = read("components/calendar.jsx");
  const chat = read("components/chat-system.jsx");
  const timeline = read("components/timeline.jsx");
  assert.match(calendar, /role: "gridcell"/);
  assert.match(calendar, /onKeyDown: keydown/);
  assert.match(chat, /message-actions-visible/);
  assert.match(chat, /Reply to message/);
  assert.match(timeline, /Choose a feeling/);
  assert.match(timeline, /type: "button"/);
});

test("all HTML entry points declare a responsive viewport and existing stylesheets", () => {
  const htmlFiles = [];
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (["node_modules", ".git", ".vscode"].includes(entry.name)) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.name.endsWith(".html")) htmlFiles.push(full);
    }
  }
  visit(root);
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    assert.match(html, /name=["']viewport["'][^>]*width=device-width/, path.relative(root, file));
    for (const href of [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)/g)].map((match) => match[1])) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), href)), `${path.relative(root, file)} references missing ${href}`);
    }
  }
});
