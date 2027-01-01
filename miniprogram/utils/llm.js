const Engine = require("../lib/engine.js");
const store = require("./store.js");

function callChat(llm, messages, maxTokens) {
  return new Promise((resolve, reject) => {
    const base = String((llm && llm.baseUrl) || "").trim().replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(base)) {
      reject(new Error("模型地址需要以 http:// 或 https:// 开头"));
      return;
    }
    const body = {
      model: String((llm && llm.model) || "").trim(),
      messages,
      temperature: 0.85,
    };
    if (maxTokens) body.max_tokens = maxTokens;
    wx.request({
      url: base + "/chat/completions",
      method: "POST",
      timeout: 30000,
      header: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + String((llm && llm.apiKey) || "").trim(),
      },
      data: body,
      success(res) {
        const status = res.statusCode;
        if (status < 200 || status >= 300) {
          let detail = "";
          try {
            const data = res.data || {};
            detail = (data.error && (data.error.message || data.error)) || "";
          } catch (e) {
            detail = "";
          }
          if (status === 401 || status === 403) {
            reject(new Error("模型密钥无效或没有权限（HTTP " + status + "）"));
          } else if (status === 404) {
            reject(new Error("接口地址或模型名不正确（HTTP 404）"));
          } else if (status === 429) {
            reject(new Error("模型接口限流或额度不足（HTTP 429）"));
          } else {
            reject(new Error("模型接口返回 HTTP " + status + (detail ? "：" + detail : "")));
          }
          return;
        }
        const data = res.data || {};
        const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (typeof content !== "string" || !content.trim()) {
          reject(new Error("模型返回内容为空"));
          return;
        }
        resolve(content);
      },
      fail(err) {
        const msg = (err && err.errMsg) || "";
        if (/timeout/i.test(msg)) {
          reject(new Error("模型接口超时（30 秒）"));
        } else if (/url not in domain list|domain list|合法域名/i.test(msg)) {
          reject(new Error("接口域名未配置为小程序 request 合法域名（开发者工具中可先勾选“不校验合法域名”）"));
        } else {
          reject(new Error("请求模型接口失败：" + (msg || "网络错误")));
        }
      },
    });
  });
}

function generate(payload) {
  const llm = store.getLlm();
  if (!store.isLlmReady(llm)) {
    return Promise.reject(new Error("未启用模型模式或配置不完整"));
  }
  const persona = Engine.normalizePersona(Object.assign({}, store.getPersona(), (payload && payload.persona) || {}));
  const tone = (payload && payload.tone) || persona.tone;
  const count = Math.max(1, Math.min(6, Number(payload && payload.count) || 3));
  const prompt = Engine.buildPrompt({
    contextText: (payload && payload.contextText) || "",
    persona,
    tone,
    count,
  });
  return callChat(llm, [
    { role: "system", content: prompt.system },
    { role: "user", content: prompt.user },
  ]).then((content) => {
    const replies = Engine.parseLlmResponse(content, count);
    if (!replies) throw new Error("模型返回格式无法解析");
    return { replies, intent: prompt.intent };
  });
}

function testConnection(llm) {
  const cfg = Object.assign({}, store.getLlm(), llm || {});
  if (!cfg.baseUrl || !cfg.model || !cfg.apiKey) {
    return Promise.reject(new Error("请先填写接口地址、模型名和 API Key"));
  }
  return callChat(cfg, [{ role: "user", content: "请只回复：pong" }], 8).then((content) => ({
    ok: true,
    preview: content.slice(0, 60),
  }));
}

module.exports = {
  callChat,
  generate,
  testConnection,
};
