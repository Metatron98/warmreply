const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const EXT = path.join(ROOT, "extension");

function read(rel) {
  return fs.readFileSync(path.join(EXT, rel), "utf8");
}

function exists(rel) {
  return fs.existsSync(path.join(EXT, rel));
}

test("manifest is valid MV3 JSON with minimal permissions", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name.includes("暖语"), true);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.ok(!manifest.permissions.includes("tabs"));
  assert.ok(!manifest.permissions.includes("clipboardRead"));
  assert.ok(!manifest.permissions.includes("<all_urls>"));
  assert.ok(Array.isArray(manifest.host_permissions));
  assert.ok(Array.isArray(manifest.optional_host_permissions));
  assert.equal(manifest.background.service_worker, "background.js");
});

test("every file referenced by the manifest exists", () => {
  const manifest = JSON.parse(read("manifest.json"));
  const files = [manifest.background.service_worker, manifest.options_page, manifest.action.default_popup];
  for (const icon of Object.values(manifest.icons)) files.push(icon);
  for (const icon of Object.values(manifest.action.default_icon)) files.push(icon);
  for (const cs of manifest.content_scripts) {
    for (const f of cs.js) files.push(f);
    for (const f of cs.css || []) files.push(f);
  }
  for (const file of files) {
    assert.ok(exists(file), `missing ${file}`);
  }
});

test("content scripts load playbook and engine before adapters and content", () => {
  const manifest = JSON.parse(read("manifest.json"));
  const js = manifest.content_scripts[0].js;
  assert.ok(js.indexOf("lib/playbook.js") < js.indexOf("lib/engine.js"));
  assert.ok(js.indexOf("lib/engine.js") < js.indexOf("content/adapters.js"));
  assert.ok(js.indexOf("content/adapters.js") < js.indexOf("content/content.js"));
});

test("background importScripts paths exist", () => {
  const bg = read("background.js");
  const match = bg.match(/importScripts\(([^)]*)\)/);
  assert.ok(match, "importScripts not found");
  const files = match[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
  assert.ok(files.length >= 2);
  for (const f of files) assert.ok(exists(f), `missing ${f}`);
});

test("pages use no inline scripts and no remote code", () => {
  for (const page of ["popup/popup.html", "options/options.html"]) {
    const html = read(page);
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), `${page} has inline script`);
    assert.ok(!/<script[^>]*src=["']https?:/i.test(html), `${page} loads remote script`);
    assert.ok(!/<link[^>]*href=["']https?:/i.test(html), `${page} loads remote stylesheet`);
    assert.ok(!/\son\w+\s*=/i.test(html), `${page} uses inline event handlers`);
  }
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.content_security_policy, undefined);
});

test("icons exist and are PNGs", () => {
  for (const size of [16, 32, 48, 128]) {
    const file = path.join(EXT, "icons", `icon-${size}.png`);
    const buf = fs.readFileSync(file);
    assert.equal(buf.slice(1, 4).toString(), "PNG");
  }
});

test("demo page and options page only use local scripts", () => {
  for (const page of ["../demo/index.html", "options/options.html"]) {
    const html = fs.readFileSync(path.join(EXT, page), "utf8");
    assert.ok(!/<script[^>]*src=["']https?:/i.test(html), `${page} loads remote script`);
  }
});

test("no hardcoded API keys or tokens in repository files", () => {
  const suspicious = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "icons") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|json|html|md|css|yml)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/sk-[A-Za-z0-9]{20,}/.test(text)) suspicious.push(full);
      }
    }
  }
  walk(ROOT);
  assert.deepEqual(suspicious, []);
});
