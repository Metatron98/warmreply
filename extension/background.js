importScripts("lib/playbook.js", "lib/engine.js");

const Engine = self.WarmReplyEngine;
const DEFAULT_LLM = { enabled: false, baseUrl: "https://api.openai.com/v1", model: "", apiKey: "" };

function getConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["warmreply_persona", "warmreply_llm"], (data) => {
      if (chrome.runtime.lastError) {
        resolve({ persona: Engine.DEFAULT_PERSONA, llm: Object.assign({}, DEFAULT_LLM) });
        return;
      }
      resolve({
        persona: Engine.normalizePersona(data.warmreply_persona || Engine.DEFAULT_PERSONA),
        llm: Object.assign({}, DEFAULT_LLM, data.warmreply_llm || {}),
      });
    });
  });
}

async function callChat(llm, messages, maxTokens) {
  const base = String(llm.baseUrl || "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) throw new Error("模型地址需要以 http:// 或 https:// 开头");
  const url = base + "/chat/completions";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + String(llm.apiKey || "").trim(),
      },
      body: JSON.stringify({
        model: String(llm.model || "").trim(),
        messages,
        temperature: 0.85,
        ...(maxTokens ? { max_tokens: maxTokens } : {}),
      }),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    const msg = String((e && e.message) || e);
    if (/abort/i.test(msg)) throw new Error("模型接口超时（30 秒）");
    if (/Failed to fetch/i.test(msg)) throw new Error("无法连接模型接口，请检查地址或在设置页授权访问该域名");
    throw new Error("请求模型接口失败：" + msg);
  }
  clearTimeout(timer);
  let bodyText = "";
  try {
    bodyText = await response.text();
  } catch (e) {
    bodyText = "";
  }
  if (!response.ok) {
    let detail = "";
    try {
      const parsed = JSON.parse(bodyText);
      detail = (parsed && parsed.error && (parsed.error.message || parsed.error)) || "";
    } catch (e) {
      detail = bodyText.slice(0, 160);
    }
    if (response.status === 401 || response.status === 403) throw new Error("模型密钥无效或没有权限（HTTP " + response.status + "）");
    if (response.status === 404) throw new Error("接口地址或模型名不正确（HTTP 404）");
    if (response.status === 429) throw new Error("模型接口限流或额度不足（HTTP 429）");
    throw new Error("模型接口返回 HTTP " + response.status + (detail ? "：" + detail : ""));
  }
  let data;
  try {
    data = JSON.parse(bodyText);
  } catch (e) {
    throw new Error("模型接口返回的不是 JSON");
  }
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("模型返回内容为空");
  return content;
}

async function handleGenerate(payload) {
  const cfg = await getConfig();
  const llm = cfg.llm;
  if (!llm.enabled) return { ok: false, error: "未启用模型模式" };
  if (!llm.baseUrl || !llm.model || !llm.apiKey) return { ok: false, error: "模型配置不完整" };
  const persona = Engine.normalizePersona(Object.assign({}, cfg.persona, payload && payload.persona ? payload.persona : {}));
  const tone = payload && payload.tone ? payload.tone : persona.tone;
  const count = Math.max(1, Math.min(6, Number(payload && payload.count) || 3));
  const prompt = Engine.buildPrompt({
    contextText: payload && payload.contextText ? payload.contextText : "",
    messages: payload && payload.messages ? payload.messages : undefined,
    persona,
    tone,
    count,
  });
  const content = await callChat(llm, [
    { role: "system", content: prompt.system },
    { role: "user", content: prompt.user },
  ]);
  const replies = Engine.parseLlmResponse(content, count);
  if (!replies) throw new Error("模型返回格式无法解析");
  return { ok: true, mode: "llm", replies, intent: prompt.intent };
}

async function handleTest(payload) {
  const cfg = await getConfig();
  const llm = Object.assign({}, cfg.llm, payload || {});
  if (!llm.baseUrl || !llm.model || !llm.apiKey) return { ok: false, error: "请先填写接口地址、模型和密钥" };
  try {
    const content = await callChat(llm, [{ role: "user", content: "请只回复：pong" }], 8);
    return { ok: true, preview: content.slice(0, 60) };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== "object") return undefined;
  if (sender && sender.id && sender.id !== chrome.runtime.id) return undefined;
  if (message.type === "warmreply.openOptions") {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return undefined;
  }
  if (message.type === "warmreply.generate") {
    handleGenerate(message.payload || {})
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
    return true;
  }
  if (message.type === "warmreply.testLlm") {
    handleTest(message.payload || {})
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
    return true;
  }
  return undefined;
});
