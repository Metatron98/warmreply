const Engine = require("../../lib/engine.js");
const PLAYBOOK = require("../../lib/playbook.js");
const store = require("../../utils/store.js");
const llm = require("../../utils/llm.js");

function indexOfId(list, id) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) return i;
  }
  return 0;
}

const PRESETS = Object.keys(Engine.PERSONA_PRESETS).map((key) => ({
  key,
  label: Engine.PERSONA_PRESETS[key].label,
}));

const TECHNIQUES = PLAYBOOK.techniques.map((t) => ({
  id: t.id,
  name: t.name,
  en: t.en,
  summary: t.summary,
  steps: t.steps,
  example: t.example,
  source: t.source,
}));

const INTENT_LABELS = {};
PLAYBOOK.intents.forEach((i) => {
  INTENT_LABELS[i.id] = i.label;
});

Page({
  data: {
    relations: Engine.RELATIONS,
    stages: Engine.STAGES,
    tones: Engine.TONES,
    emojis: Engine.EMOJI_LEVELS,
    lengths: Engine.LENGTHS,
    relationIndex: 0,
    stageIndex: 1,
    toneIndex: 0,
    emojiIndex: 1,
    lengthIndex: 1,
    form: {
      nickname: "",
      warmth: 5,
      catchphrase: "",
      custom: "",
    },
    presets: PRESETS,
    previewNeed: "",
    previewReplies: [],
    llm: {
      enabled: false,
      baseUrl: "https://api.openai.com/v1",
      model: "",
      apiKey: "",
    },
    llmStatus: "",
    llmStatusClass: "",
    testing: false,
    feedbackText: "",
    showTech: false,
    techniques: TECHNIQUES,
    principles: PLAYBOOK.principles,
    references: PLAYBOOK.references,
  },

  onLoad() {
    this.load();
  },

  onShow() {
    this.refreshFeedback();
  },

  load() {
    const persona = store.getPersona();
    const cfg = store.getLlm();
    this.setData(
      {
        relationIndex: indexOfId(Engine.RELATIONS, persona.relation),
        stageIndex: indexOfId(Engine.STAGES, persona.stage),
        toneIndex: indexOfId(Engine.TONES, persona.tone),
        emojiIndex: indexOfId(Engine.EMOJI_LEVELS, persona.emoji),
        lengthIndex: indexOfId(Engine.LENGTHS, persona.length),
        form: {
          nickname: persona.nickname,
          warmth: persona.warmth,
          catchphrase: persona.catchphrase,
          custom: persona.custom,
        },
        llm: {
          enabled: !!cfg.enabled,
          baseUrl: cfg.baseUrl || "",
          model: cfg.model || "",
          apiKey: cfg.apiKey || "",
        },
      },
      () => {
        this.updatePreview();
      }
    );
    this.refreshFeedback();
  },

  buildPersona() {
    const d = this.data;
    return Engine.normalizePersona({
      nickname: d.form.nickname,
      relation: d.relations[d.relationIndex].id,
      stage: d.stages[d.stageIndex].id,
      tone: d.tones[d.toneIndex].id,
      warmth: Number(d.form.warmth),
      emoji: d.emojis[d.emojiIndex].id,
      length: d.lengths[d.lengthIndex].id,
      catchphrase: d.form.catchphrase,
      custom: d.form.custom,
    });
  },

  updatePreview() {
    const persona = this.buildPersona();
    const result = Engine.generateLocalReplies({
      contextText: "对方：今天好累啊，加班到现在",
      persona,
      tone: persona.tone,
      count: 3,
      seed: 20270101,
    });
    const previewReplies = result.replies.map((reply, index) => {
      const check = reply.check || Engine.checkReply(reply.text, persona);
      return {
        id: index,
        text: reply.text,
        checkOk: !!check.ok,
        checkText: check.ok ? "✓" : "⚠ " + check.notes.join("；"),
      };
    });
    this.setData({
      previewNeed: result.need,
      previewReplies,
    });
  },

  refreshFeedback() {
    const fb = store.getFeedback();
    this.setData({
      feedbackText: "像我 " + fb.like + " 次 · 太腻 " + fb.tooSweet + " 次 · 太冷 " + fb.tooCold + " 次",
    });
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ["form." + field]: e.detail.value }, () => this.updatePreview());
  },

  onRelationChange(e) {
    this.setData({ relationIndex: Number(e.detail.value) }, () => this.updatePreview());
  },

  onStageChange(e) {
    this.setData({ stageIndex: Number(e.detail.value) }, () => this.updatePreview());
  },

  onToneChange(e) {
    this.setData({ toneIndex: Number(e.detail.value) }, () => this.updatePreview());
  },

  onEmojiChange(e) {
    this.setData({ emojiIndex: Number(e.detail.value) }, () => this.updatePreview());
  },

  onLengthChange(e) {
    this.setData({ lengthIndex: Number(e.detail.value) }, () => this.updatePreview());
  },

  onWarmthChange(e) {
    this.setData({ "form.warmth": Number(e.detail.value) }, () => this.updatePreview());
  },

  onPreset(e) {
    const key = e.currentTarget.dataset.key;
    const preset = Engine.PERSONA_PRESETS[key];
    if (!preset) return;
    const p = Engine.normalizePersona(preset.persona);
    this.setData(
      {
        relationIndex: indexOfId(Engine.RELATIONS, p.relation),
        stageIndex: indexOfId(Engine.STAGES, p.stage),
        toneIndex: indexOfId(Engine.TONES, p.tone),
        emojiIndex: indexOfId(Engine.EMOJI_LEVELS, p.emoji),
        lengthIndex: indexOfId(Engine.LENGTHS, p.length),
        "form.warmth": p.warmth,
        "form.custom": p.custom,
      },
      () => this.updatePreview()
    );
    wx.showToast({ title: "已套用「" + preset.label + "」预设", icon: "none" });
  },

  onLlmSwitch(e) {
    this.setData({ "llm.enabled": !!e.detail.value });
  },

  onLlmInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ["llm." + field]: e.detail.value });
  },

  testLlm() {
    if (this.data.testing) return;
    const cfg = Object.assign({}, this.data.llm);
    if (!cfg.baseUrl || !cfg.model || !cfg.apiKey) {
      this.setData({ llmStatus: "请先填写接口地址、模型名和 API Key", llmStatusClass: "err" });
      return;
    }
    this.setData({ testing: true, llmStatus: "正在测试连接…", llmStatusClass: "" });
    llm
      .testConnection(cfg)
      .then((res) => {
        this.setData({
          llmStatus: "连接成功，模型回复：" + (res.preview || "ok"),
          llmStatusClass: "ok",
        });
      })
      .catch((err) => {
        this.setData({
          llmStatus: "连接失败：" + ((err && err.message) || err || "未知错误"),
          llmStatusClass: "err",
        });
      })
      .then(() => {
        this.setData({ testing: false });
      });
  },

  toggleTech() {
    this.setData({ showTech: !this.data.showTech });
  },

  resetFeedback() {
    store.resetFeedback();
    this.refreshFeedback();
    wx.showToast({ title: "已清零", icon: "none" });
  },

  save() {
    const persona = this.buildPersona();
    store.savePersona(persona);
    store.saveLlm(this.data.llm);
    this.updatePreview();
    wx.showToast({ title: "已保存", icon: "success" });
  },

  resetPersona() {
    const p = Engine.normalizePersona(Engine.DEFAULT_PERSONA);
    this.setData(
      {
        relationIndex: indexOfId(Engine.RELATIONS, p.relation),
        stageIndex: indexOfId(Engine.STAGES, p.stage),
        toneIndex: indexOfId(Engine.TONES, p.tone),
        emojiIndex: indexOfId(Engine.EMOJI_LEVELS, p.emoji),
        lengthIndex: indexOfId(Engine.LENGTHS, p.length),
        form: {
          nickname: "",
          warmth: p.warmth,
          catchphrase: "",
          custom: "",
        },
      },
      () => this.updatePreview()
    );
    wx.showToast({ title: "已恢复默认，记得点保存", icon: "none" });
  },
});
