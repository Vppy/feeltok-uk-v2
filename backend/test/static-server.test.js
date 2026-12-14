const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");

function startPreview(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: require("node:path").join(__dirname, "../.."), stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    const timer = setTimeout(() => reject(new Error("Timed out starting preview server")), 4000);
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/localhost:(\d+)/);
      if (!match) return;
      clearTimeout(timer);
      resolve({ child, base: `http://127.0.0.1:${match[1]}` });
    });
    child.once("error", (error) => { clearTimeout(timer); reject(error); });
    child.once("exit", (code) => {
      if (code && !output.match(/localhost:(\d+)/)) { clearTimeout(timer); reject(new Error(`Preview server exited with ${code}`)); }
    });
  });
}

test("Node preview server allows frontend resources and denies sensitive files", async () => {
  const server = await startPreview(process.execPath, ["server.js", "0"]);
  try {
    for (const path of ["/", "/app.jsx", "/components/chat-system.jsx", "/styles/integration-pages.css", "/dashboard/index.html"]) {
      const response = await fetch(server.base + path);
      assert.equal(response.status, 200, `node ${path}`);
    }
    for (const path of ["/.env", "/.git/config", "/backend/app.js", "/models/User.js", "/node_modules/express/index.js", "/package.json", "/server.py", "/%2e%2e/backend/app.js"]) {
      const response = await fetch(server.base + path);
      assert.equal(response.status, 404, `node ${path}`);
    }
  } finally {
    server.child.kill("SIGTERM");
    await new Promise((resolve) => server.child.once("exit", resolve));
  }
});

test("admin and stories routes load the correct entry point on direct visits", async () => {
  const server = await startPreview(process.execPath, ["server.js", "0"]);
  try {
    for (const route of ["/admin", "/admin/", "/admin/activities", "/admin/activities/", "/admin/users", "/admin/users/"]) {
      const response = await fetch(server.base + route);
      assert.equal(response.status, 200, route);
      assert.match(await response.text(), /href="\.\.\/styles\.css"/, `${route} should use the admin entry point`);
    }
    for (const route of ["/stories", "/stories/featured-story", "/stories/featured-story/"]) {
      const response = await fetch(server.base + route);
      assert.equal(response.status, 200, route);
      assert.match(await response.text(), /src="app\.jsx"/, `${route} should use the app entry point`);
    }
    for (const resource of ["/styles.css", "/app.jsx", "/components/admin.jsx"]) {
      assert.equal((await fetch(server.base + resource)).status, 200, resource);
    }
  } finally {
    server.child.kill("SIGTERM");
    await new Promise((resolve) => server.child.once("exit", resolve));
  }
});
