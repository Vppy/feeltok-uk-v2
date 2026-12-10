const js = require("@eslint/js");

const nodeGlobals = {
  Buffer: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  __dirname: "readonly",
  clearInterval: "readonly",
  clearTimeout: "readonly",
  console: "readonly",
  exports: "writable",
  fetch: "readonly",
  global: "readonly",
  module: "writable",
  process: "readonly",
  require: "readonly",
  setInterval: "readonly",
  setTimeout: "readonly",
  TextDecoder: "readonly",
  TextEncoder: "readonly"
};

module.exports = [
  {
    ignores: [
      "node_modules/**",
      "app.jsx",
      "components/**",
      "styles/**",
      "lib/**",
      "dashboard/**",
      "admin/**",
      "calendar/**",
      "chat/**",
      "mindfulness/**",
      "notifications/**",
      "timeline/**"
    ]
  },
  js.configs.recommended,
  {
    files: ["backend/**/*.js", "models/**/*.js", "server.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
      globals: nodeGlobals
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", caughtErrors: "none" }],
      "no-empty": ["error", { allowEmptyCatch: true }]
    }
  }
];
