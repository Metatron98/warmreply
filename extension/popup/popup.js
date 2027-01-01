(function () {
  "use strict";

  const Engine = globalThis.WarmReplyEngine;
  const DEFAULT_LLM = { enabled: false, baseUrl: "https://api.openai.com/v1", model: "", apiKey: "" };

  const state = {
    persona: Engine.normalizePersona(Engine.DEFAULT_PERSONA),
    llm: Object.assign({}, DEFAULT_LLM),
    tone: Engine.DEFAULT_PERSONA.tone,
    loading: false,
    feedback: { like: 0, tooSweet: 0, tooCold: 0 },
  };

  const els = {
    context: document.getElementById("context"),
    generateBtn: document.getElementById("generateBtn"),
    clearBtn: document.getElementById("clearBtn"),
    settingsBtn: document.getElementById("settingsBtn"),
    notice: document.getElementById("notice"),
    results: document.getElementById("results"),
    tips: document.getElementById("tips"),
    tipsBody: document.getElementById("tipsBody"),
    toneChips: document.getElementById("toneChips"),
    modeBadge: document.getElementById("modeBadge"),
    personaSummary: document.getElementById("personaSummary"),
    personaBtn: document.getElementById("personaBtn"),
    needEl: document.getElementById("needEl"),
    resultsHead: document.getElementById("resultsHead"),
    againBtn: document.getElementById("againBtn"),
  };

  const chipNodes = {};
  for (const tone of Engine.TONES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = tone.label;
    btn.dataset.tone = tone.id;
    btn.addEventListener("click", () => {
      state.tone = tone.id;
      updateToneChips();
    });
    chipNodes[tone.id] = btn;
    els.toneChips.appendChild(btn);
  }

  function updateToneChips() {
    for (const [id, btn] of Object.entries(chipNodes)) btn.classList.toggle("active", id === state.tone);
    updatePersonaSummary();
  }

  function showNotice(text) {
    if (!text) {
      els.notice.hidden = true;
      els.notice.textContent = "";
      return;
    }
    els.notice.hidden = false;
    els.notice.textContent = text;
  }

  function updatePersonaSummary() {
    const p = state.persona;
    const relation = (Engine.RELATIONS.find((r) => r.id === p.relation) || { label: p.relation }).label;
    const stage = (Engine.STAGES.find((s) => s.id === p.stage) || { label: "" }).label;
    const tone = (Engine.TONES.find((t) => t.id === state.tone) || { label: state.tone }).label;
    const name = p.nickname ? "称呼：" + p.nickname + " · " : "";
    els.personaSummary.textContent = "当前人设：" + name + relation + (stage ? " · " + stage : "") + " · " + tone + "语气";
  }

  function updateModeBadge() {
    const llm = state.llm;
    const ready = llm.enabled && llm.baseUrl && llm.model && llm.apiKey;
    els.modeBadge.textContent = ready ? "模型模式" : "本地模式";
    els.modeBadge.classList.toggle("llm", ready);
    els.modeBadge.title = ready ? "由你配置的 OpenAI 兼容接口生成：" + llm.model : "使用内置沟通技巧与话术模板，完全离线";
  }

  function loadSettings() {
    chrome.storage.local.get(["warmreply_persona", "warmreply_llm", "warmreply_feedback"], (data) => {
      if (chrome.runtime.lastError) return;
      if (data.warmreply_feedback) state.feedback = Object.assign({ like: 0, tooSweet: 0, tooCold: 0 }, data.warmreply_feedback);
      if (data.warmreply_persona) {
        state.persona = Engine.normalizePersona(data.warmreply_persona);
        state.tone = state.persona.tone;
      }
      if (data.warmreply_llm) state.llm = Object.assign({}, DEFAULT_LLM, data.warmreply_llm);
      updateToneChips();
      updateModeBadge();
      updatePersonaSummary();
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.warmreply_persona) {
      state.persona = Engine.normalizePersona(changes.warmreply_persona.newValue);
      state.tone = state.persona.tone;
      updateToneChips();
      updatePersonaSummary();
    }
    if (changes.warmreply_llm) {
      state.llm = Object.assign({}, DEFAULT_LLM, changes.warmreply_llm.newValue);
      updateModeBadge();
    }
  });

  function sendMessage(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
          else resolve(response || { ok: false, error: "没有收到响应" });
        });
      } catch (e) {
        resolve({ ok: false, error: String(e && e.message ? e.message : e) });
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    return Promise.resolve(false);
  }

  function renderTechniques(techniques) {
    els.tipsBody.textContent = "";
    if (!techniques || !techniques.length) {
      els.tips.style.display = "none";
      return;
    }
    els.tips.style.display = "";
    for (const t of techniques) {
      const div = document.createElement("div");
      div.className = "tip";
      const b = document.createElement("b");
      b.textContent = t.name;
      div.appendChild(b);
      div.appendChild(document.createTextNode("：" + t.summary));
      els.tipsBody.appendChild(div);
    }
  }

  function recordFeedback(kind, button) {
    state.feedback[kind] = (state.feedback[kind] || 0) + 1;
    chrome.storage.local.set({ warmreply_feedback: state.feedback });
    button.classList.add("done");
    const labels = { like: "收到，会继续保持这种风格。", tooSweet: "收到，下次会更克制一点。", tooCold: "收到，下次会更暖一点。" };
    showNotice(labels[kind] || "已记录反馈。");
  }

  function renderResults(result) {
    els.results.textContent = "";
    renderTechniques(result.techniques || []);
    if (result.need) {
      els.needEl.hidden = false;
      els.needEl.textContent = "";
      els.needEl.appendChild(document.createTextNode("对方可能想要的是："));
      const b = document.createElement("b");
      b.textContent = result.need;
      els.needEl.appendChild(b);
    } else {
      els.needEl.hidden = true;
    }
    els.resultsHead.hidden = !(result.replies && result.replies.length);
    for (const reply of result.replies || []) {
      const card = document.createElement("div");
      card.className = "card";
      const text = document.createElement("div");
      text.className = "reply";
      text.textContent = reply.text;
      card.appendChild(text);
      if (reply.why) {
        const why = document.createElement("div");
        why.className = "why";
        why.textContent = "为什么这样回：" + reply.why;
        card.appendChild(why);
      }
      const check = reply.check || Engine.checkReply(reply.text, state.persona);
      const checkEl = document.createElement("div");
      checkEl.className = "check" + (check.ok ? "" : " warn");
      checkEl.textContent = check.ok ? "自检：✓ 可以直接发" : "自检：⚠ " + check.notes.join("；");
      card.appendChild(checkEl);
      const actions = document.createElement("div");
      actions.className = "actions";
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "action";
      copy.textContent = "复制";
      copy.addEventListener("click", () => {
        copyText(reply.text).then((ok) => showNotice(ok ? "已复制，去聊天窗口粘贴发送吧。" : "复制失败，请手动选中文本复制。"));
      });
      actions.appendChild(copy);
      const feedback = document.createElement("div");
      feedback.className = "feedback";
      for (const [kind, label] of [["like", "像我"], ["tooSweet", "太腻"], ["tooCold", "太冷"]]) {
        const fb = document.createElement("button");
        fb.type = "button";
        fb.className = "action";
        fb.textContent = label;
        fb.title = "本地反馈，只会统计次数，不会上传";
        fb.addEventListener("click", () => recordFeedback(kind, fb));
        feedback.appendChild(fb);
      }
      actions.appendChild(feedback);
      card.appendChild(actions);
      els.results.appendChild(card);
    }
  }

  async function generate() {
    if (state.loading) return;
    const text = els.context.value.trim();
    if (!text) {
      showNotice("先把聊天记录粘贴到上面，每行一条，例如：对方：今天好累啊");
      els.context.focus();
      return;
    }
    state.loading = true;
    els.generateBtn.disabled = true;
    els.generateBtn.textContent = "正在想温暖一点的回复…";
    showNotice("");
    try {
      const persona = Engine.normalizePersona(Object.assign({}, state.persona, { tone: state.tone }));
      const localResult = Engine.generateLocalReplies({
        contextText: text, persona, tone: state.tone, count: 3,
      });
      let finalResult = localResult;
      const llm = state.llm;
      const llmReady = llm.enabled && llm.baseUrl && llm.model && llm.apiKey;
      if (llmReady) {
        const response = await sendMessage({
          type: "warmreply.generate",
          payload: { contextText: text, persona, tone: state.tone, count: 3 },
        });
        if (response && response.ok && Array.isArray(response.replies) && response.replies.length) {
          finalResult = Object.assign({}, localResult, { replies: response.replies, mode: "llm" });
        } else {
          showNotice("模型接口暂不可用，已自动改用本地回复。" + (response && response.error ? "（" + response.error + "）" : ""));
        }
      } else if (llm.enabled) {
        showNotice("模型配置还不完整（地址/模型/密钥），已使用本地回复。");
      }
      renderResults(finalResult);
    } catch (e) {
      showNotice("生成失败：" + (e && e.message ? e.message : e));
    } finally {
      state.loading = false;
      els.generateBtn.disabled = false;
      els.generateBtn.textContent = "生成温暖回复";
    }
  }

  els.generateBtn.addEventListener("click", generate);
  els.clearBtn.addEventListener("click", () => {
    els.context.value = "";
    els.results.textContent = "";
    els.needEl.hidden = true;
    els.resultsHead.hidden = true;
    els.tipsBody.textContent = "";
    showNotice("");
    els.context.focus();
  });
  els.settingsBtn.addEventListener("click", () => chrome.runtime.openOptionsPage());
  els.personaBtn.addEventListener("click", () => chrome.runtime.openOptionsPage());
  els.againBtn.addEventListener("click", generate);
  els.context.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") generate();
  });

  updateToneChips();
  loadSettings();
  els.context.focus();
})();
