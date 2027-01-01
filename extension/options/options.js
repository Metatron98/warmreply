(function () {
  "use strict";

  const Engine = globalThis.WarmReplyEngine;
  const PLAYBOOK = globalThis.WarmReplyPlaybook;
  const DEFAULT_LLM = { enabled: false, baseUrl: "https://api.openai.com/v1", model: "", apiKey: "" };

  const $ = (id) => document.getElementById(id);

  function fillSelect(el, items, value) {
    el.textContent = "";
    for (const item of items) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      el.appendChild(opt);
    }
    if (value) el.value = value;
  }

  function buildStatic() {
    fillSelect($("relation"), Engine.RELATIONS, "friend");
    fillSelect($("stage"), Engine.STAGES, "close");
    fillSelect($("tone"), Engine.TONES, "warm");
    fillSelect($("emoji"), Engine.EMOJI_LEVELS, "light");
    fillSelect($("length"), Engine.LENGTHS, "medium");

    for (const [key, preset] of Object.entries(Engine.PERSONA_PRESETS)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset";
      btn.textContent = preset.label;
      btn.addEventListener("click", () => {
        applyPersona(Object.assign({}, preset.persona, {
          nickname: $("nickname").value,
          catchphrase: $("catchphrase").value,
        }));
        renderPreview();
      });
      $("presets").appendChild(btn);
    }

    const principles = $("principles");
    for (const p of PLAYBOOK.principles) {
      const li = document.createElement("li");
      li.textContent = p;
      principles.appendChild(li);
    }
    const references = $("references");
    for (const r of PLAYBOOK.references) {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.textContent = r.title;
      li.appendChild(b);
      li.appendChild(document.createTextNode(" — " + r.note));
      references.appendChild(li);
    }

    const wrap = $("techniques");
    const intentLabels = {};
    for (const i of PLAYBOOK.intents) intentLabels[i.id] = i.label;
    for (const t of PLAYBOOK.techniques) {
      const card = document.createElement("div");
      card.className = "tech";
      const h3 = document.createElement("h3");
      h3.textContent = t.name;
      const small = document.createElement("small");
      small.textContent = t.en;
      h3.appendChild(small);
      card.appendChild(h3);
      const summary = document.createElement("p");
      summary.textContent = t.summary;
      card.appendChild(summary);
      const when = document.createElement("div");
      when.className = "tech-meta";
      const labels = t.when.map((w) => (w === "*" ? "通用" : intentLabels[w] || w));
      when.textContent = "适用场景：" + labels.join("、") + " · 来源：" + t.source;
      card.appendChild(when);
      const details = document.createElement("details");
      const summaryEl = document.createElement("summary");
      summaryEl.textContent = "步骤与示例";
      summaryEl.style.fontSize = "12px";
      summaryEl.style.cursor = "pointer";
      details.appendChild(summaryEl);
      const ul = document.createElement("ul");
      for (const s of t.steps) {
        const li = document.createElement("li");
        li.textContent = s;
        ul.appendChild(li);
      }
      const ex = document.createElement("li");
      ex.textContent = "示例：" + t.example;
      ul.appendChild(ex);
      details.appendChild(ul);
      card.appendChild(details);
      wrap.appendChild(card);
    }
  }

  function readPersona() {
    return Engine.normalizePersona({
      nickname: $("nickname").value,
      relation: $("relation").value,
      stage: $("stage").value,
      tone: $("tone").value,
      warmth: Number($("warmth").value),
      emoji: $("emoji").value,
      length: $("length").value,
      catchphrase: $("catchphrase").value,
      custom: $("custom").value,
    });
  }

  function applyPersona(persona) {
    const p = Engine.normalizePersona(persona);
    $("nickname").value = p.nickname;
    $("relation").value = p.relation;
    $("stage").value = p.stage;
    $("tone").value = p.tone;
    $("warmth").value = String(p.warmth);
    $("warmthValue").textContent = String(p.warmth);
    $("emoji").value = p.emoji;
    $("length").value = p.length;
    $("catchphrase").value = p.catchphrase;
    $("custom").value = p.custom;
  }

  function readLlm() {
    return {
      enabled: $("llmEnabled").checked,
      baseUrl: $("llmBaseUrl").value.trim(),
      model: $("llmModel").value.trim(),
      apiKey: $("llmApiKey").value.trim(),
    };
  }

  function applyLlm(llm) {
    const l = Object.assign({}, DEFAULT_LLM, llm || {});
    $("llmEnabled").checked = !!l.enabled;
    $("llmBaseUrl").value = l.baseUrl || "";
    $("llmModel").value = l.model || "";
    $("llmApiKey").value = l.apiKey || "";
  }

  function renderPreview() {
    const persona = readPersona();
    const result = Engine.generateLocalReplies({
      contextText: "对方：今天好累啊，加班到现在",
      persona,
      tone: persona.tone,
      count: 3,
      seed: 20270101,
    });
    const body = $("previewBody");
    body.textContent = "";
    $("previewNeed").textContent = "对方可能想要的是：" + result.need;
    for (const reply of result.replies) {
      const div = document.createElement("div");
      div.className = "preview-item";
      div.appendChild(document.createTextNode(reply.text));
      const check = reply.check || Engine.checkReply(reply.text, persona);
      const span = document.createElement("span");
      span.className = "preview-check" + (check.ok ? "" : " warn");
      span.textContent = check.ok ? "✓" : "⚠ " + check.notes.join("；");
      div.appendChild(span);
      body.appendChild(div);
    }
    $("warmthValue").textContent = String(persona.warmth);
  }

  function showToast(text) {
    const toast = $("savedNotice");
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2200);
  }

  function save() {
    const persona = readPersona();
    const llm = readLlm();
    chrome.storage.local.set({ warmreply_persona: persona, warmreply_llm: llm }, () => {
      if (chrome.runtime.lastError) {
        showToast("保存失败：" + chrome.runtime.lastError.message);
      } else {
        showToast("已保存");
        renderPreview();
      }
    });
  }

  function load() {
    chrome.storage.local.get(["warmreply_persona", "warmreply_llm"], (data) => {
      if (chrome.runtime.lastError) return;
      applyPersona(data.warmreply_persona || Engine.DEFAULT_PERSONA);
      applyLlm(data.warmreply_llm || DEFAULT_LLM);
      renderPreview();
    });
  }

  function originPattern(rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (!/^https?:$/.test(u.protocol)) return null;
      return u.protocol + "//" + u.host + "/*";
    } catch (e) {
      return null;
    }
  }

  function setStatus(text, kind) {
    const el = $("llmStatus");
    el.textContent = text;
    el.className = "status" + (kind ? " " + kind : "");
  }

  $("grantBtn").addEventListener("click", () => {
    const pattern = originPattern($("llmBaseUrl").value.trim());
    if (!pattern) {
      setStatus("请先填写有效的接口地址（http:// 或 https://）", "err");
      return;
    }
    if (!chrome.permissions || !chrome.permissions.request) {
      setStatus("当前环境不支持权限申请", "err");
      return;
    }
    chrome.permissions.request({ origins: [pattern] }, (granted) => {
      if (chrome.runtime.lastError) {
        setStatus("授权失败：" + chrome.runtime.lastError.message, "err");
        return;
      }
      setStatus(granted ? "已授权访问 " + pattern : "未授权，模型模式将无法连接该地址", granted ? "ok" : "err");
    });
  });

  $("testBtn").addEventListener("click", () => {
    const llm = readLlm();
    if (!llm.baseUrl || !llm.model || !llm.apiKey) {
      setStatus("请先填写接口地址、模型名和 API Key", "err");
      return;
    }
    setStatus("正在测试连接…", "");
    chrome.runtime.sendMessage({ type: "warmreply.testLlm", payload: llm }, (response) => {
      if (chrome.runtime.lastError) {
        setStatus("测试失败：" + chrome.runtime.lastError.message, "err");
        return;
      }
      if (response && response.ok) {
        setStatus("连接成功，模型回复：" + (response.preview || "ok"), "ok");
      } else {
        setStatus("连接失败：" + ((response && response.error) || "未知错误"), "err");
      }
    });
  });

  $("saveBtn").addEventListener("click", save);
  $("resetBtn").addEventListener("click", () => {
    applyPersona(Engine.DEFAULT_PERSONA);
    applyLlm(DEFAULT_LLM);
    renderPreview();
    save();
  });

  for (const id of ["nickname", "relation", "tone", "emoji", "length", "warmth"]) {
    $(id).addEventListener("input", renderPreview);
    $(id).addEventListener("change", renderPreview);
  }

  function renderFeedback(fb) {
    const f = Object.assign({ like: 0, tooSweet: 0, tooCold: 0 }, fb || {});
    $("feedbackStats").textContent = "像我 " + f.like + " 次 · 太腻 " + f.tooSweet + " 次 · 太冷 " + f.tooCold + " 次";
  }

  function loadFeedback() {
    chrome.storage.local.get(["warmreply_feedback"], (data) => {
      if (chrome.runtime.lastError) return;
      renderFeedback(data.warmreply_feedback);
    });
  }

  $("resetFeedbackBtn").addEventListener("click", () => {
    const zero = { like: 0, tooSweet: 0, tooCold: 0 };
    chrome.storage.local.set({ warmreply_feedback: zero }, () => renderFeedback(zero));
  });

  for (const id of ["stage", "catchphrase"]) {
    $(id).addEventListener("input", renderPreview);
    $(id).addEventListener("change", renderPreview);
  }

  buildStatic();
  load();
  loadFeedback();
})();
