(function () {
  "use strict";

  if (window.top !== window) return;
  if (window.__warmreplyLoaded) return;
  window.__warmreplyLoaded = true;

  const Engine = globalThis.WarmReplyEngine;
  const Adapters = globalThis.WarmReplyAdapters;
  if (!Engine || !Adapters) return;

  const adapter = Adapters.getAdapter(location.hostname);
  const DEFAULT_LLM = { enabled: false, baseUrl: "https://api.openai.com/v1", model: "", apiKey: "" };

  const state = {
    persona: Engine.normalizePersona(Engine.DEFAULT_PERSONA),
    llm: Object.assign({}, DEFAULT_LLM),
    open: false,
    loading: false,
    tone: Engine.DEFAULT_PERSONA.tone,
    results: null,
    techniques: [],
    feedback: { like: 0, tooSweet: 0, tooCold: 0 },
  };

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .wr-fab {
      position: fixed; right: 20px; bottom: 88px; z-index: 2147483000;
      width: 58px; height: 58px; border-radius: 50%; border: none; cursor: pointer;
      background: linear-gradient(135deg, #ff8a9b 0%, #ffb38a 100%);
      color: #fff; font-size: 15px; font-weight: 700; letter-spacing: 1px;
      box-shadow: 0 8px 24px rgba(255, 122, 138, 0.45);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      transition: transform .15s ease, box-shadow .15s ease;
    }
    .wr-fab:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 12px 28px rgba(255, 122, 138, 0.55); }
    .wr-panel {
      position: fixed; right: 20px; bottom: 156px; z-index: 2147483000;
      width: min(380px, calc(100vw - 24px)); max-height: min(78vh, 720px);
      display: flex; flex-direction: column; overflow: hidden;
      background: #fffaf8; border: 1px solid #ffe1dc; border-radius: 18px;
      box-shadow: 0 18px 50px rgba(74, 44, 44, 0.22);
      color: #3d2c2c;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
      font-size: 13px; line-height: 1.55;
    }
    .wr-panel[hidden] { display: none; }
    .wr-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 14px; background: linear-gradient(135deg, #fff0ec 0%, #ffe9e0 100%);
      border-bottom: 1px solid #ffe1dc;
    }
    .wr-brand { display: flex; align-items: baseline; gap: 6px; }
    .wr-logo { font-size: 15px; font-weight: 700; color: #d65a6b; letter-spacing: .5px; }
    .wr-sub { font-size: 11px; color: #b88a8a; }
    .wr-icon-btn {
      border: none; background: transparent; cursor: pointer; color: #a37070;
      font-size: 15px; padding: 4px 7px; border-radius: 8px; line-height: 1;
    }
    .wr-icon-btn:hover { background: rgba(255, 255, 255, 0.75); color: #d65a6b; }
    .wr-body { padding: 12px 14px 10px; overflow-y: auto; display: flex; flex-direction: column; gap: 9px; }
    .wr-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11px; color: #9b7b7b; }
    .wr-badge { padding: 2px 8px; border-radius: 999px; background: #ffece7; color: #c15a68; font-weight: 600; }
    .wr-badge.llm { background: #e9f4ff; color: #3d7bb8; }
    .wr-label { font-size: 12px; font-weight: 600; color: #7a5a5a; display: flex; justify-content: space-between; align-items: center; }
    .wr-context {
      width: 100%; min-height: 96px; max-height: 170px; resize: vertical;
      border: 1px solid #f3d8d2; border-radius: 10px; padding: 8px 10px;
      background: #fff; color: #3d2c2c; font: inherit; line-height: 1.5;
      outline: none;
    }
    .wr-context:focus { border-color: #ff9fae; box-shadow: 0 0 0 3px rgba(255, 159, 174, 0.18); }
    .wr-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .wr-mini {
      border: 1px solid #f3d8d2; background: #fff; color: #8a6464; cursor: pointer;
      border-radius: 8px; padding: 4px 9px; font-size: 11.5px; font-family: inherit;
    }
    .wr-mini:hover { border-color: #ffb3be; color: #d65a6b; background: #fff7f5; }
    .wr-chip {
      border: 1px solid #f3d8d2; background: #fff; color: #8a6464; cursor: pointer;
      border-radius: 999px; padding: 3px 11px; font-size: 12px; font-family: inherit;
    }
    .wr-chip.active { background: #ff8a9b; border-color: #ff8a9b; color: #fff; font-weight: 600; }
    .wr-generate {
      border: none; cursor: pointer; width: 100%; padding: 10px 12px; border-radius: 11px;
      background: linear-gradient(135deg, #ff8a9b 0%, #ffa987 100%); color: #fff;
      font-size: 13.5px; font-weight: 700; font-family: inherit; letter-spacing: .5px;
      box-shadow: 0 6px 16px rgba(255, 138, 155, 0.35);
    }
    .wr-generate:hover { filter: brightness(1.03); }
    .wr-generate:disabled { opacity: .65; cursor: wait; }
    .wr-notice { font-size: 11.5px; color: #a66a54; background: #fff4e9; border-radius: 8px; padding: 6px 9px; }
    .wr-notice[hidden] { display: none; }
    .wr-need { font-size: 12px; color: #7a5a5a; background: #fff4ee; border-radius: 9px; padding: 6px 9px; }
    .wr-need b { color: #c15a68; }
    .wr-need[hidden] { display: none; }
    .wr-results-head { display: flex; align-items: center; justify-content: space-between; }
    .wr-results-head[hidden] { display: none; }
    .wr-results-title { font-size: 12px; font-weight: 600; color: #7a5a5a; }
    .wr-results { display: flex; flex-direction: column; gap: 8px; }
    .wr-card {
      background: #fff; border: 1px solid #f6e0db; border-radius: 12px; padding: 10px 11px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .wr-reply { font-size: 13.5px; color: #3d2c2c; word-break: break-word; white-space: pre-wrap; }
    .wr-why { font-size: 11.5px; color: #9b7b7b; }
    .wr-actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .wr-check { font-size: 11px; color: #8a9a7a; }
    .wr-check.warn { color: #b07a3a; }
    .wr-feedback { display: flex; gap: 5px; margin-left: auto; }
    .wr-feedback .wr-action { padding: 2px 7px; font-size: 10.5px; color: #a88b8b; }
    .wr-feedback .wr-action.done { background: #ffece7; border-color: #ff9fae; color: #c15a68; }
    .wr-action {
      border: 1px solid #f3d8d2; background: #fffaf8; color: #b05664; cursor: pointer;
      border-radius: 8px; padding: 4px 10px; font-size: 11.5px; font-family: inherit;
    }
    .wr-action:hover { background: #fff0ec; border-color: #ffb3be; }
    .wr-tips summary { cursor: pointer; font-size: 11.5px; color: #9b7b7b; outline: none; }
    .wr-tip { font-size: 11.5px; color: #7a5a5a; margin-top: 5px; }
    .wr-tip b { color: #b05664; }
    .wr-foot { font-size: 10.5px; color: #b99a9a; padding-top: 4px; border-top: 1px dashed #f3e2dd; }
  `;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildPanel() {
    const host = document.createElement("div");
    host.id = "warmreply-root";
    host.style.cssText = "position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;";
    const shadow = host.attachShadow({ mode: "open" });
    if (typeof CSSStyleSheet !== "undefined" && "adoptedStyleSheets" in shadow) {
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(CSS);
        shadow.adoptedStyleSheets = [sheet];
      } catch (e) {
        const style = document.createElement("style");
        style.textContent = CSS;
        shadow.appendChild(style);
      }
    } else {
      const style = document.createElement("style");
      style.textContent = CSS;
      shadow.appendChild(style);
    }

    const fab = make("button", "wr-fab", "暖语");
    fab.type = "button";
    fab.title = "暖语 WarmReply：生成温暖回复";
    fab.style.pointerEvents = "auto";

    const panel = make("div", "wr-panel");
    panel.hidden = true;
    panel.style.pointerEvents = "auto";

    const head = make("div", "wr-head");
    const brand = make("div", "wr-brand");
    brand.appendChild(make("span", "wr-logo", "暖语"));
    brand.appendChild(make("span", "wr-sub", "WarmReply"));
    const headBtns = make("div", "wr-row");
    const btnSettings = make("button", "wr-icon-btn", "⚙");
    btnSettings.type = "button";
    btnSettings.title = "设置";
    const btnClose = make("button", "wr-icon-btn", "×");
    btnClose.type = "button";
    btnClose.title = "收起";
    headBtns.appendChild(btnSettings);
    headBtns.appendChild(btnClose);
    head.appendChild(brand);
    head.appendChild(headBtns);

    const body = make("div", "wr-body");
    const meta = make("div", "wr-meta");
    const modeBadge = make("span", "wr-badge", "本地模式");
    const adapterLabel = make("span", "", adapter.name);
    meta.appendChild(modeBadge);
    meta.appendChild(adapterLabel);

    const labelRow = make("div", "wr-label");
    labelRow.appendChild(make("span", "", "对话上下文"));
    const hint = make("span", "", "对方：… / 我：…");
    hint.style.fontWeight = "400";
    hint.style.color = "#b99a9a";
    hint.style.fontSize = "10.5px";
    labelRow.appendChild(hint);

    const context = make("textarea", "wr-context");
    context.placeholder = "每行一条，例如：\n对方：今天加班到好晚，好累\n我：辛苦了，吃饭了吗？\n对方：还没呢";
    context.spellcheck = false;

    const btnRow = make("div", "wr-row");
    const btnRead = make("button", "wr-mini", "读取当前聊天");
    btnRead.type = "button";
    const btnClear = make("button", "wr-mini", "清空");
    btnClear.type = "button";
    btnRow.appendChild(btnRead);
    btnRow.appendChild(btnClear);

    const toneRow = make("div", "wr-row");
    toneRow.appendChild(make("span", "", "语气"));
    toneRow.firstChild.style.color = "#9b7b7b";
    toneRow.firstChild.style.fontSize = "12px";
    const chips = {};
    for (const tone of Engine.TONES) {
      const chip = make("button", "wr-chip", tone.label);
      chip.type = "button";
      chip.dataset.tone = tone.id;
      chip.addEventListener("click", () => {
        state.tone = tone.id;
        updateToneChips();
      });
      chips[tone.id] = chip;
      toneRow.appendChild(chip);
    }

    const btnGenerate = make("button", "wr-generate", "生成温暖回复");
    btnGenerate.type = "button";

    const notice = make("div", "wr-notice");
    notice.hidden = true;

    const needEl = make("div", "wr-need");
    needEl.hidden = true;

    const resultsHead = make("div", "wr-results-head");
    resultsHead.hidden = true;
    resultsHead.appendChild(make("span", "wr-results-title", "回复建议"));
    const btnAgain = make("button", "wr-mini", "换一批");
    btnAgain.type = "button";
    resultsHead.appendChild(btnAgain);

    const results = make("div", "wr-results");

    const tips = make("details", "wr-tips");
    const tipsSummary = make("summary", "", "这次参考的沟通技巧");
    const tipsBody = make("div", "");
    tips.appendChild(tipsSummary);
    tips.appendChild(tipsBody);

    const foot = make("div", "wr-foot", "建议只是草稿，不会自动发送。内容在本页处理；未配置模型时不离开浏览器。");

    body.appendChild(meta);
    body.appendChild(labelRow);
    body.appendChild(context);
    body.appendChild(btnRow);
    body.appendChild(toneRow);
    body.appendChild(btnGenerate);
    body.appendChild(notice);
    body.appendChild(needEl);
    body.appendChild(resultsHead);
    body.appendChild(results);
    body.appendChild(tips);
    body.appendChild(foot);
    panel.appendChild(head);
    panel.appendChild(body);
    shadow.appendChild(fab);
    shadow.appendChild(panel);
    document.documentElement.appendChild(host);

    fab.addEventListener("click", () => {
      state.open = !state.open;
      panel.hidden = !state.open;
      if (state.open) {
        if (!context.value.trim()) readCurrentChat(true);
        context.focus();
      }
    });
    btnClose.addEventListener("click", () => {
      state.open = false;
      panel.hidden = true;
    });
    btnSettings.addEventListener("click", openSettings);
    btnRead.addEventListener("click", () => readCurrentChat(false));
    btnClear.addEventListener("click", () => {
      context.value = "";
      notice.hidden = true;
      results.textContent = "";
      ui.resultsHead.hidden = true;
      ui.needEl.hidden = true;
      tipsBody.textContent = "";
      state.results = null;
    });
    btnGenerate.addEventListener("click", generate);
    btnAgain.addEventListener("click", generate);

    return {
      fab, panel, context, btnGenerate, notice, results, resultsHead, needEl, tips, tipsBody,
      modeBadge, adapterLabel, btnRead, btnAgain, chips,
    };
  }

  const ui = buildPanel();

  function showNotice(text) {
    if (!text) {
      ui.notice.hidden = true;
      ui.notice.textContent = "";
      return;
    }
    ui.notice.hidden = false;
    ui.notice.textContent = text;
  }

  function updateToneChips() {
    for (const [id, chip] of Object.entries(ui.chips)) {
      chip.classList.toggle("active", id === state.tone);
    }
  }

  function updateModeBadge() {
    const llm = state.llm;
    const ready = llm.enabled && llm.baseUrl && llm.model && llm.apiKey;
    if (ready) {
      ui.modeBadge.textContent = "模型模式";
      ui.modeBadge.classList.add("llm");
      ui.modeBadge.title = "由你在设置中配置的 OpenAI 兼容接口生成：" + llm.model;
    } else {
      ui.modeBadge.textContent = "本地模式";
      ui.modeBadge.classList.remove("llm");
      ui.modeBadge.title = "使用内置的沟通技巧与话术模板，完全离线";
    }
  }

  function openSettings() {
    try {
      chrome.runtime.sendMessage({ type: "warmreply.openOptions" });
    } catch (e) {
      window.open(chrome.runtime.getURL("options/options.html"), "_blank");
    }
  }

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

  async function readCurrentChat(silent) {
    let messages = [];
    try {
      messages = adapter.read ? adapter.read(12) : [];
    } catch (e) {
      messages = [];
    }
    messages = (messages || []).filter((m) => m && m.text && m.text.length <= 2000);
    if (!messages.length) {
      if (!silent) showNotice("当前页面没有识别到聊天消息。可以直接把聊天内容按「对方：… / 我：…」粘贴到上面。");
      return;
    }
    ui.context.value = Engine.formatConversation(messages);
    showNotice("已读取最近 " + messages.length + " 条消息，可自行删改。");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Promise.resolve(ok);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function renderTechniques(techniques) {
    ui.tipsBody.textContent = "";
    if (!techniques || !techniques.length) {
      ui.tips.style.display = "none";
      return;
    }
    ui.tips.style.display = "";
    for (const t of techniques) {
      const div = make("div", "wr-tip");
      const b = make("b", "", t.name);
      div.appendChild(b);
      div.appendChild(document.createTextNode("：" + t.summary));
      ui.tipsBody.appendChild(div);
    }
  }

  function recordFeedback(kind, button) {
    state.feedback[kind] = (state.feedback[kind] || 0) + 1;
    try {
      chrome.storage.local.set({ warmreply_feedback: state.feedback });
    } catch (e) {
      /* ignore */
    }
    button.classList.add("done");
    const labels = { like: "收到，会继续保持这种风格。", tooSweet: "收到，下次会更克制一点。", tooCold: "收到，下次会更暖一点。" };
    showNotice(labels[kind] || "已记录反馈。");
  }

  function renderResults(result) {
    ui.results.textContent = "";
    const techniques = result.techniques || [];
    renderTechniques(techniques);
    if (result.need) {
      ui.needEl.hidden = false;
      ui.needEl.textContent = "";
      ui.needEl.appendChild(document.createTextNode("对方可能想要的是："));
      ui.needEl.appendChild(make("b", "", result.need));
    } else {
      ui.needEl.hidden = true;
    }
    ui.resultsHead.hidden = !(result.replies && result.replies.length);
    const hasInput = (() => {
      try {
        return !!(adapter.getInput && adapter.getInput());
      } catch (e) {
        return false;
      }
    })();
    for (const reply of result.replies || []) {
      const card = make("div", "wr-card");
      const textEl = make("div", "wr-reply", reply.text);
      card.appendChild(textEl);
      if (reply.why) card.appendChild(make("div", "wr-why", "为什么这样回：" + reply.why));
      const check = reply.check || Engine.checkReply(reply.text, state.persona);
      const checkEl = make("div", "wr-check" + (check.ok ? "" : " warn"), check.ok ? "自检：✓ 可以直接发" : "自检：⚠ " + check.notes.join("；"));
      card.appendChild(checkEl);
      const actions = make("div", "wr-actions");
      if (hasInput) {
        const btnInsert = make("button", "wr-action", "填入输入框");
        btnInsert.type = "button";
        btnInsert.addEventListener("click", () => {
          const ok = Adapters.insertTextInto(adapter, reply.text);
          if (ok) showNotice("已填入输入框，确认后再发送。");
          else {
            copyText(reply.text).then(() => showNotice("没找到输入框，已帮你复制到剪贴板。"));
          }
        });
        actions.appendChild(btnInsert);
      }
      const btnCopy = make("button", "wr-action", "复制");
      btnCopy.type = "button";
      btnCopy.addEventListener("click", () => {
        copyText(reply.text).then((ok) => showNotice(ok ? "已复制到剪贴板。" : "复制失败，请手动选择文本复制。"));
      });
      actions.appendChild(btnCopy);
      const feedback = make("div", "wr-feedback");
      for (const [kind, label] of [["like", "像我"], ["tooSweet", "太腻"], ["tooCold", "太冷"]]) {
        const fb = make("button", "wr-action", label);
        fb.type = "button";
        fb.title = "本地反馈，只会统计次数，不会上传";
        fb.addEventListener("click", () => recordFeedback(kind, fb));
        feedback.appendChild(fb);
      }
      actions.appendChild(feedback);
      card.appendChild(actions);
      ui.results.appendChild(card);
    }
  }

  async function generate() {
    if (state.loading) return;
    const text = ui.context.value.trim();
    if (!text) {
      showNotice("先粘贴或读取一段对话吧，例如：对方：今天好累啊");
      return;
    }
    state.loading = true;
    ui.btnGenerate.disabled = true;
    ui.btnGenerate.textContent = "正在想温暖一点的回复…";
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
      state.results = finalResult;
      state.techniques = finalResult.techniques || [];
      renderResults(finalResult);
    } catch (e) {
      showNotice("生成失败：" + (e && e.message ? e.message : e));
    } finally {
      state.loading = false;
      ui.btnGenerate.disabled = false;
      ui.btnGenerate.textContent = "生成温暖回复";
    }
  }

  function loadSettings() {
    try {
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
      });
    } catch (e) {
      updateToneChips();
      updateModeBadge();
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.warmreply_persona) {
        state.persona = Engine.normalizePersona(changes.warmreply_persona.newValue);
        state.tone = state.persona.tone;
        updateToneChips();
      }
      if (changes.warmreply_llm) {
        state.llm = Object.assign({}, DEFAULT_LLM, changes.warmreply_llm.newValue);
        updateModeBadge();
      }
    });
  } catch (e) {
    /* storage events unavailable */
  }

  updateToneChips();
  loadSettings();
})();
