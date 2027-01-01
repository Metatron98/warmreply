const Engine = require("../../lib/engine.js");
const store = require("../../utils/store.js");
const llm = require("../../utils/llm.js");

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

function labelOf(list, id) {
  const found = list.filter((item) => item.id === id)[0];
  return found ? found.label : id;
}

Page({
  data: {
    contextText: "",
    placeholder: "每行一条，例如：\n对方：今天加班到好晚，好累啊\n我：怎么又加班，吃饭了吗？\n对方：还没呢，感觉整个人都被掏空了",
    samples: SAMPLES,
    persona: Engine.normalizePersona(Engine.DEFAULT_PERSONA),
    personaSummary: "",
    tone: "warm",
    tones: Engine.TONES,
    modeText: "本地模式",
    modeIsLlm: false,
    need: "",
    replies: [],
    techniques: [],
    showTips: false,
    loading: false,
    notice: "",
  },

  onLoad() {
    this.refreshSettings();
  },

  onShow() {
    this.refreshSettings();
  },

  refreshSettings() {
    const persona = store.getPersona();
    const cfg = store.getLlm();
    const ready = store.isLlmReady(cfg);
    this.setData({
      persona,
      tone: persona.tone,
      modeText: ready ? "模型模式" : "本地模式",
      modeIsLlm: ready,
      personaSummary: this.buildSummary(persona, persona.tone),
    });
  },

  buildSummary(persona, tone) {
    const parts = [];
    if (persona.nickname) parts.push("称呼：" + persona.nickname);
    parts.push(labelOf(Engine.RELATIONS, persona.relation));
    parts.push(labelOf(Engine.STAGES, persona.stage));
    parts.push(labelOf(Engine.TONES, tone) + "语气");
    return "当前人设：" + parts.join(" · ");
  },

  onInput(e) {
    this.setData({ contextText: e.detail.value });
  },

  selectTone(e) {
    const tone = e.currentTarget.dataset.tone;
    this.setData({
      tone,
      personaSummary: this.buildSummary(this.data.persona, tone),
    });
  },

  pasteClipboard() {
    wx.getClipboardData({
      success: (res) => {
        const text = String(res.data || "").trim().slice(0, 4000);
        if (!text) {
          wx.showToast({ title: "剪贴板是空的", icon: "none" });
          return;
        }
        this.setData({ contextText: text });
        wx.showToast({ title: "已粘贴，可自行删改", icon: "none" });
      },
      fail: () => {
        wx.showToast({ title: "读取剪贴板失败，请长按输入框粘贴", icon: "none" });
      },
    });
  },

  clearAll() {
    this.setData({
      contextText: "",
      need: "",
      replies: [],
      techniques: [],
      notice: "",
      showTips: false,
    });
  },

  useSample(e) {
    const index = Number(e.currentTarget.dataset.index);
    const sample = SAMPLES[index];
    if (!sample) return;
    this.setData({ contextText: sample.text }, () => {
      this.generate();
    });
  },

  goSettings() {
    wx.navigateTo({ url: "/pages/settings/settings" });
  },

  toggleTips() {
    this.setData({ showTips: !this.data.showTips });
  },

  generate() {
    if (this.data.loading) return;
    const text = String(this.data.contextText || "").trim();
    if (!text) {
      wx.showToast({ title: "先粘贴或输入一段对话", icon: "none" });
      return;
    }
    const tone = this.data.tone;
    const persona = Engine.normalizePersona(Object.assign({}, this.data.persona, { tone }));
    const localResult = Engine.generateLocalReplies({
      contextText: text,
      persona,
      tone,
      count: 3,
    });
    this.applyResult(localResult, "local", persona);

    const cfg = store.getLlm();
    if (!cfg.enabled) {
      this.setData({ notice: "" });
      return;
    }
    if (!store.isLlmReady(cfg)) {
      this.setData({ notice: "模型配置还不完整（地址/模型/密钥），已使用本地回复。可在设置页补全。" });
      return;
    }

    this.setData({ loading: true });
    const requestPersona = Engine.normalizePersona(Object.assign({}, persona, { tone }));
    llm
      .generate({ contextText: text, persona: requestPersona, tone, count: 3 })
      .then((res) => {
        const merged = Object.assign({}, localResult, { replies: res.replies, mode: "llm" });
        this.applyResult(merged, "llm", persona);
        this.setData({ notice: "" });
      })
      .catch((err) => {
        this.setData({
          notice: "模型接口暂不可用，已自动改用本地回复。（" + ((err && err.message) || err || "未知错误") + "）",
        });
      })
      .then(() => {
        this.setData({ loading: false });
      });
  },

  applyResult(result, mode, persona) {
    const replies = (result.replies || []).map((reply, index) => {
      const check = reply.check || Engine.checkReply(reply.text, persona);
      return {
        id: index,
        text: reply.text,
        why: reply.why || "",
        checkOk: !!check.ok,
        checkText: check.ok ? "自检：✓ 可以直接发" : "自检：⚠ " + check.notes.join("；"),
        fbDone: "",
      };
    });
    const techniques = (result.techniques || []).map((t) => ({
      id: t.id,
      name: t.name,
      summary: t.summary,
      example: t.example,
    }));
    const update = {
      need: result.need || "",
      replies,
      techniques,
      showTips: false,
      modeText: mode === "llm" ? "模型回复" : "本地回复",
    };
    if (mode === "llm") update.modeIsLlm = true;
    this.setData(update);
  },

  copyReply(e) {
    const text = e.currentTarget.dataset.text;
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: "已复制，去聊天窗口粘贴发送", icon: "none" });
      },
    });
  },

  onFeedback(e) {
    const kind = e.currentTarget.dataset.kind;
    const index = Number(e.currentTarget.dataset.index);
    store.addFeedback(kind);
    const labels = {
      like: "收到，会继续保持这种风格。",
      tooSweet: "收到，下次会更克制一点。",
      tooCold: "收到，下次会更暖一点。",
    };
    this.setData({ ["replies[" + index + "].fbDone"]: kind });
    wx.showToast({ title: labels[kind] || "已记录反馈", icon: "none" });
  },
});
