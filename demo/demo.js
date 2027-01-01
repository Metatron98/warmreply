(function () {
  "use strict";

  const Engine = globalThis.WarmReplyEngine;
  const $ = (id) => document.getElementById(id);

  const SAMPLES = [
    {
      label: "加班好累",
      text: "对方：今天加班到好晚，好累啊\n我：怎么又加班，吃饭了吗？\n对方：还没呢，感觉整个人都被掏空了",
    },
    {
      label: "道歉求和",
      text: "我：刚才语气有点重\n对方：对不起嘛，是我没提前跟你说",
    },
    {
      label: "分享好消息",
      text: "对方：我升职啦！！刚刚 HR 通知的",
    },
    {
      label: "约着见面",
      text: "对方：周末一起去看那个新电影吗？",
    },
    {
      label: "生病了",
      text: "对方：今天发烧了，头好晕",
    },
    {
      label: "晚安",
      text: "对方：好困先睡啦，晚安",
    },
  ];

  function fillSelect(el, items, value) {
    el.textContent = "";
    for (const item of items) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      el.appendChild(opt);
    }
    el.value = value;
  }

  fillSelect($("relation"), Engine.RELATIONS, "friend");
  fillSelect($("stage"), Engine.STAGES, "close");
  fillSelect($("tone"), Engine.TONES, "warm");
  fillSelect($("emoji"), Engine.EMOJI_LEVELS, "light");
  fillSelect($("length"), Engine.LENGTHS, "medium");

  for (const [key, preset] of Object.entries(Engine.PERSONA_PRESETS)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset";
    btn.dataset.preset = key;
    btn.textContent = preset.label;
    btn.addEventListener("click", () => {
      applyPersona(Object.assign({}, preset.persona, {
        nickname: $("nickname").value,
        catchphrase: $("catchphrase").value,
      }));
      markPreset(key);
    });
    $("presets").appendChild(btn);
  }

  for (const sample of SAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "example";
    btn.textContent = sample.label;
    btn.addEventListener("click", () => {
      $("context").value = sample.text;
      generate();
    });
    $("examples").appendChild(btn);
  }

  function markPreset(key) {
    document.querySelectorAll(".preset").forEach((b) => b.classList.toggle("active", b.dataset.preset === key));
  }

  function applyPersona(p) {
    const persona = Engine.normalizePersona(p);
    $("nickname").value = persona.nickname;
    $("relation").value = persona.relation;
    $("stage").value = persona.stage;
    $("tone").value = persona.tone;
    $("catchphrase").value = persona.catchphrase;
    $("emoji").value = persona.emoji;
    $("length").value = persona.length;
    $("warmth").value = String(persona.warmth);
    $("warmthValue").textContent = String(persona.warmth);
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
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Promise.resolve(ok);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function renderTips(techniques) {
    const body = $("tipsBody");
    body.textContent = "";
    const tips = $("tips");
    if (!techniques || !techniques.length) {
      tips.style.display = "none";
      return;
    }
    tips.style.display = "";
    for (const t of techniques) {
      const div = document.createElement("div");
      div.className = "tip";
      const b = document.createElement("b");
      b.textContent = t.name;
      div.appendChild(b);
      div.appendChild(document.createTextNode("：" + t.summary));
      body.appendChild(div);
    }
  }

  function generate() {
    const text = $("context").value.trim();
    if (!text) {
      $("context").focus();
      return;
    }
    const persona = readPersona();
    const result = Engine.generateLocalReplies({
      contextText: text,
      persona,
      tone: persona.tone,
      count: 3,
    });
    $("intentTag").textContent = "识别到：" + result.intent.label;
    const needEl = $("needEl");
    needEl.hidden = false;
    needEl.textContent = "对方可能想要的是：" + result.need;
    const results = $("results");
    results.textContent = "";
    for (const reply of result.replies) {
      const card = document.createElement("div");
      card.className = "card";
      const replyText = document.createElement("div");
      replyText.className = "reply";
      replyText.textContent = reply.text;
      card.appendChild(replyText);
      if (reply.why) {
        const why = document.createElement("div");
        why.className = "why";
        why.textContent = "为什么这样回：" + reply.why;
        card.appendChild(why);
      }
      const check = reply.check || Engine.checkReply(reply.text, persona);
      const checkEl = document.createElement("div");
      checkEl.className = "check" + (check.ok ? "" : " warn");
      checkEl.textContent = check.ok ? "自检：✓ 可以直接发" : "自检：⚠ " + check.notes.join("；");
      card.appendChild(checkEl);
      const actions = document.createElement("div");
      actions.className = "actions";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "action";
      btn.textContent = "复制";
      btn.addEventListener("click", () => {
        copyText(reply.text).then((ok) => {
          btn.textContent = ok ? "已复制" : "请手动复制";
          setTimeout(() => { btn.textContent = "复制"; }, 1500);
        });
      });
      actions.appendChild(btn);
      card.appendChild(actions);
      results.appendChild(card);
    }
    renderTips(result.techniques);
  }

  $("generateBtn").addEventListener("click", generate);
  $("againBtn").addEventListener("click", generate);
  $("warmth").addEventListener("input", () => {
    $("warmthValue").textContent = $("warmth").value;
  });
  $("context").addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") generate();
  });

  applyPersona(Engine.DEFAULT_PERSONA);
  markPreset("friend");
  $("context").value = SAMPLES[0].text;
  generate();
})();
