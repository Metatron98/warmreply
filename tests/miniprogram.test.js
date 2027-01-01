const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

function read(rel) {
  return fs.readFileSync(path.join(MP, rel), "utf8");
}

function trackedFileContent(rel) {
  try {
    const { execFileSync } = require("node:child_process");
    return execFileSync("git", ["show", "HEAD:miniprogram/" + rel], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch (e) {
    return read(rel);
  }
}

let storage;
let clipboard;
let toasts;
let lastRequest;
let requestHandler;

function installWx() {
  storage = {};
  clipboard = "";
  toasts = [];
  lastRequest = null;
  requestHandler = null;
  global.wx = {
    getStorageSync(key) {
      return storage[key] === undefined ? "" : JSON.parse(JSON.stringify(storage[key]));
    },
    setStorageSync(key, value) {
      storage[key] = JSON.parse(JSON.stringify(value));
    },
    showToast(opts) {
      toasts.push(opts && opts.title);
    },
    setClipboardData(opts) {
      clipboard = opts.data;
      if (opts.success) opts.success();
    },
    getClipboardData(opts) {
      if (opts.success) opts.success({ data: clipboard });
    },
    navigateTo() {},
    request(opts) {
      lastRequest = opts;
      if (requestHandler) {
        requestHandler(opts);
        return;
      }
      opts.success({
        statusCode: 200,
        data: { choices: [{ message: { content: '[{"text":"模型回复：抱抱你","why":"先共情","technique":"先共情再回应"}]' } }] },
      });
    },
  };
}

function loadPage(rel) {
  const file = path.join(MP, rel);
  let def = null;
  global.Page = (obj) => {
    def = obj;
  };
  delete require.cache[require.resolve(file)];
  require(file);
  delete global.Page;
  assert.ok(def, `${rel} did not call Page()`);
  return def;
}

function setPath(target, keyPath, value) {
  const parts = keyPath.replace(/\[(\d+)\]/g, ".$1").split(".");
  let cur = target;
  for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
  cur[parts[parts.length - 1]] = value;
}

function instantiate(def) {
  const inst = Object.assign({}, def);
  inst.data = JSON.parse(JSON.stringify(def.data));
  inst.setData = function (patch, cb) {
    for (const key of Object.keys(patch)) setPath(this.data, key, patch[key]);
    if (typeof cb === "function") cb();
  };
  return inst;
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test("miniprogram project files are valid and complete", () => {
  const project = JSON.parse(read("project.config.json"));
  assert.equal(project.compileType, "miniprogram");
  assert.equal(typeof project.appid, "string");
  assert.ok(project.appid.length > 0);
  assert.equal(project.setting.es6, true);
  assert.equal(project.setting.enhance, true);
  const app = JSON.parse(read("app.json"));
  assert.ok(app.pages.includes("pages/index/index"));
  assert.ok(app.pages.includes("pages/settings/settings"));
  for (const page of app.pages) {
    for (const ext of [".js", ".json", ".wxml", ".wxss"]) {
      assert.ok(fs.existsSync(path.join(MP, page + ext)), `missing ${page}${ext}`);
    }
  }
  assert.ok(JSON.parse(read("sitemap.json")).rules.length >= 1);
  assert.ok(fs.existsSync(path.join(MP, "app.js")));
  assert.ok(fs.existsSync(path.join(MP, "app.wxss")));
});

test("public repository keeps a placeholder AppID, never the real one", () => {
  const committed = JSON.parse(trackedFileContent("project.config.json"));
  assert.equal(committed.appid, "touristappid", "committed miniprogram/project.config.json must keep the touristappid placeholder");
  // No real-looking WeChat AppID (wx + 16 hex chars) may be committed anywhere in tracked files.
  const { execFileSync } = require("node:child_process");
  let files = [];
  try {
    files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  } catch (e) {
    files = [];
  }
  const leaks = [];
  for (const file of files) {
    if (/\.(png|zip|jpg|jpeg|gif|ico)$/i.test(file)) continue;
    let content = "";
    try {
      content = execFileSync("git", ["show", "HEAD:" + file], { cwd: ROOT, encoding: "utf8", maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
    } catch (e) {
      continue;
    }
    if (/\bwx[0-9a-f]{16}\b/i.test(content)) leaks.push(file);
  }
  assert.deepEqual(leaks, []);
});

test("upload helper never stores secrets or AppIDs", () => {
  const script = read("../scripts/upload-miniprogram.js");
  assert.ok(script.includes("WX_UPLOAD_KEY"));
  assert.ok(!/wx[0-9a-f]{16}/i.test(script));
  assert.ok(!/PRIVATE KEY/.test(script));
  const ignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  assert.ok(/private\.\*\.key/.test(ignore));
});

test("miniprogram engine and playbook stay in sync with the extension", () => {
  for (const name of ["playbook.js", "engine.js"]) {
    const ext = fs.readFileSync(path.join(ROOT, "extension/lib", name), "utf8");
    const mp = read("lib/" + name);
    assert.equal(mp, ext, `miniprogram/lib/${name} differs from extension/lib/${name} — run scripts/sync-miniprogram-libs.sh`);
  }
});

test("miniprogram scripts avoid DOM APIs and WXML avoids HTML tags", () => {
  const jsFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js")) jsFiles.push(full);
    }
  }
  walk(MP);
  for (const file of jsFiles) {
    const rel = path.relative(MP, file);
    if (rel.startsWith("lib/")) continue;
    const text = fs.readFileSync(file, "utf8");
    assert.ok(!/\bdocument\.|\bwindow\.|localStorage|chrome\./.test(text), `${rel} uses browser-only APIs`);
  }
  for (const wxml of ["pages/index/index.wxml", "pages/settings/settings.wxml"]) {
    const text = read(wxml);
    assert.ok(!/<(div|span|script|style|img|a\s|ul|li\b)/i.test(text), wxml);
  }
});

test("miniprogram engine behaves the same as extension engine", () => {
  const mpEngine = require("../miniprogram/lib/engine.js");
  const extEngine = require("../extension/lib/engine.js");
  const input = {
    contextText: "对方：今天加班到好晚，好累啊\n我：怎么又加班\n对方：感觉整个人都被掏空了",
    persona: { nickname: "小林", relation: "friend", stage: "close", tone: "warm", emoji: "light", length: "medium" },
    count: 3,
    seed: 42,
  };
  const a = mpEngine.generateLocalReplies(input);
  const b = extEngine.generateLocalReplies(input);
  assert.deepEqual(a.replies.map((r) => r.text), b.replies.map((r) => r.text));
  assert.equal(a.need, b.need);
});

test("store utilities handle defaults, persona, llm and feedback", () => {
  installWx();
  const store = require("../miniprogram/utils/store.js");
  assert.equal(store.getPersona().relation, "friend");
  assert.equal(store.getPersona().stage, "close");
  const saved = store.savePersona({ nickname: " 小林 ", relation: "crush", stage: "flirty", tone: "gentle" });
  assert.equal(saved.nickname, "小林");
  assert.equal(store.getPersona().stage, "flirty");
  assert.deepEqual(store.getLlm(), { enabled: false, baseUrl: "https://api.openai.com/v1", model: "", apiKey: "" });
  assert.equal(store.isLlmReady(), false);
  store.saveLlm({ enabled: true, baseUrl: "https://example.com/v1", model: "m", apiKey: "k" });
  assert.equal(store.isLlmReady(), true);
  assert.deepEqual(store.getFeedback(), { like: 0, tooSweet: 0, tooCold: 0 });
  store.addFeedback("like");
  store.addFeedback("tooSweet");
  store.addFeedback("bogus");
  assert.deepEqual(store.getFeedback(), { like: 1, tooSweet: 1, tooCold: 0 });
  store.resetFeedback();
  assert.deepEqual(store.getFeedback(), { like: 0, tooSweet: 0, tooCold: 0 });
});

test("index page generates local replies, insight, checks and supports copy/feedback/paste", () => {
  installWx();
  const page = instantiate(loadPage("pages/index/index.js"));
  page.onLoad();
  assert.equal(page.data.modeText, "本地模式");
  assert.ok(page.data.personaSummary.includes("朋友"));

  page.setData({ contextText: "对方：今天好累啊，加班到现在" });
  page.generate();
  assert.equal(page.data.replies.length, 3);
  assert.ok(page.data.need.includes("被理解"));
  assert.ok(page.data.techniques.length >= 1);
  assert.ok(page.data.replies.every((r) => r.checkText.startsWith("自检")));
  assert.equal(page.data.replies[0].fbDone, "");

  page.copyReply({ currentTarget: { dataset: { text: page.data.replies[0].text } } });
  assert.equal(clipboard, page.data.replies[0].text);
  assert.ok(toasts.some((t) => String(t).includes("已复制")));

  page.onFeedback({ currentTarget: { dataset: { kind: "like", index: 0 } } });
  assert.equal(page.data.replies[0].fbDone, "like");
  assert.equal(storage.warmreply_feedback.like, 1);

  clipboard = "对方：我升职啦！\n我：恭喜！";
  page.pasteClipboard();
  assert.equal(page.data.contextText, "对方：我升职啦！\n我：恭喜！");

  page.useSample({ currentTarget: { dataset: { index: 3 } } });
  assert.ok(page.data.need.includes("回应"));

  page.selectTone({ currentTarget: { dataset: { tone: "playful" } } });
  assert.equal(page.data.tone, "playful");
  assert.ok(page.data.personaSummary.includes("俏皮"));

  page.clearAll();
  assert.equal(page.data.replies.length, 0);
  assert.equal(page.data.need, "");
});

test("index page uses the model when configured and falls back on failure", async () => {
  installWx();
  const store = require("../miniprogram/utils/store.js");
  store.saveLlm({ enabled: true, baseUrl: "https://api.example.com/v1/", model: "test-model", apiKey: "sk-test-123456" });
  const page = instantiate(loadPage("pages/index/index.js"));
  page.onLoad();
  assert.equal(page.data.modeText, "模型模式");
  page.setData({ contextText: "对方：今天好累啊" });
  page.generate();
  await flush();
  assert.equal(page.data.loading, false);
  assert.equal(page.data.replies.length, 1);
  assert.equal(page.data.replies[0].text, "模型回复：抱抱你");
  assert.equal(page.data.modeText, "模型回复");
  assert.equal(lastRequest.url, "https://api.example.com/v1/chat/completions");
  assert.equal(lastRequest.header.Authorization, "Bearer sk-test-123456");
  assert.equal(lastRequest.data.model, "test-model");
  assert.ok(lastRequest.data.messages[0].content.includes("暖语"));
  assert.ok(lastRequest.data.messages[1].content.includes("今天好累啊"));

  requestHandler = (opts) => opts.fail({ errMsg: "request:fail timeout" });
  page.generate();
  await flush();
  await flush();
  assert.equal(page.data.loading, false);
  assert.ok(page.data.notice.includes("已自动改用本地回复"));
  assert.equal(page.data.replies.length, 3);
  assert.equal(page.data.replies[0].text.includes("模型回复"), false);
});

test("settings page loads, previews, applies presets, saves and tests LLM", async () => {
  installWx();
  const store = require("../miniprogram/utils/store.js");
  const page = instantiate(loadPage("pages/settings/settings.js"));
  page.onLoad();
  assert.equal(page.data.previewReplies.length, 3);
  assert.ok(page.data.previewNeed.includes("被理解"));
  assert.equal(page.data.techniques.length, 15);
  assert.equal(page.data.stages.length, 5);

  page.onFormInput({ currentTarget: { dataset: { field: "nickname" } }, detail: { value: "小林" } });
  page.onFormInput({ currentTarget: { dataset: { field: "catchphrase" } }, detail: { value: "哈哈" } });
  page.onPreset({ currentTarget: { dataset: { key: "crush" } } });
  assert.equal(page.data.relations[page.data.relationIndex].id, "crush");
  assert.equal(page.data.stages[page.data.stageIndex].id, "flirty");
  assert.equal(page.data.tones[page.data.toneIndex].id, "gentle");
  assert.equal(page.data.form.nickname, "小林");
  assert.equal(page.data.form.catchphrase, "哈哈");
  assert.ok(page.data.previewReplies[0].text.startsWith("哈哈，"));

  page.onWarmthChange({ detail: { value: 4 } });
  page.onStageChange({ detail: { value: 4 } });
  assert.equal(page.data.form.warmth, 4);
  assert.equal(page.data.stages[page.data.stageIndex].id, "cold");

  page.onLlmSwitch({ detail: { value: true } });
  page.onLlmInput({ currentTarget: { dataset: { field: "baseUrl" } }, detail: { value: "https://api.example.com/v1" } });
  page.onLlmInput({ currentTarget: { dataset: { field: "model" } }, detail: { value: "m1" } });
  page.onLlmInput({ currentTarget: { dataset: { field: "apiKey" } }, detail: { value: "sk-test-123456" } });
  page.save();
  assert.equal(storage.warmreply_persona.nickname, "小林");
  assert.equal(storage.warmreply_persona.stage, "cold");
  assert.equal(storage.warmreply_persona.catchphrase, "哈哈");
  assert.equal(storage.warmreply_llm.enabled, true);
  assert.ok(toasts.includes("已保存"));

  page.testLlm();
  await flush();
  assert.ok(page.data.llmStatus.includes("连接成功"));
  assert.equal(page.data.testing, false);

  requestHandler = (opts) => opts.fail({ errMsg: "request:fail timeout" });
  page.testLlm();
  await flush();
  assert.ok(page.data.llmStatus.includes("连接失败"));
  assert.equal(page.data.llmStatusClass, "err");

  page.toggleTech();
  assert.equal(page.data.showTech, true);

  store.addFeedback("tooCold");
  page.onShow();
  assert.ok(page.data.feedbackText.includes("太冷 1 次"));
  page.resetFeedback();
  assert.ok(page.data.feedbackText.includes("太冷 0 次"));

  page.resetPersona();
  assert.equal(page.data.form.nickname, "");
  assert.equal(page.data.form.warmth, 5);
  assert.equal(page.data.relations[page.data.relationIndex].id, "friend");
});
