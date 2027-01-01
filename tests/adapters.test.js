const test = require("node:test");
const assert = require("node:assert/strict");

const Adapters = require("../extension/content/adapters.js");

test("getAdapter matches supported hosts and falls back to generic", () => {
  assert.equal(Adapters.getAdapter("web.telegram.org").id, "telegram");
  assert.equal(Adapters.getAdapter("web.whatsapp.com").id, "whatsapp");
  assert.equal(Adapters.getAdapter("wx.qq.com").id, "wechat-web");
  assert.equal(Adapters.getAdapter("wx2.qq.com").id, "wechat-web");
  assert.equal(Adapters.getAdapter("app.slack.com").id, "slack");
  assert.equal(Adapters.getAdapter("discord.com").id, "discord");
  assert.equal(Adapters.getAdapter("example.com").id, "generic");
  assert.equal(Adapters.getAdapter("").id, "generic");
  assert.equal(Adapters.getAdapter(undefined).id, "generic");
});

test("generic adapter reads nothing and has no input", () => {
  assert.deepEqual(Adapters.GenericAdapter.read(10), []);
  assert.equal(Adapters.GenericAdapter.getInput(), null);
});

test("insertTextInto returns false when there is no input", () => {
  assert.equal(Adapters.insertTextInto(Adapters.GenericAdapter, "hello"), false);
  assert.equal(Adapters.insertTextInto(null, "hello"), false);
});

test("adapter definitions have a name and read function", () => {
  assert.ok(Adapters.adapters.length >= 5);
  for (const a of Adapters.adapters) {
    assert.ok(a.id && a.name);
    assert.equal(typeof a.read, "function");
    assert.equal(typeof a.getInput, "function");
    assert.ok(Array.isArray(a.hosts));
  }
});
