const Engine = require("../lib/engine.js");

const KEYS = {
  persona: "warmreply_persona",
  llm: "warmreply_llm",
  feedback: "warmreply_feedback",
};

const DEFAULT_LLM = {
  enabled: false,
  baseUrl: "https://api.openai.com/v1",
  model: "",
  apiKey: "",
};

const EMPTY_FEEDBACK = { like: 0, tooSweet: 0, tooCold: 0 };

function getPersona() {
  try {
    const saved = wx.getStorageSync(KEYS.persona);
    return Engine.normalizePersona(saved || Engine.DEFAULT_PERSONA);
  } catch (e) {
    return Engine.normalizePersona(Engine.DEFAULT_PERSONA);
  }
}

function savePersona(persona) {
  const normalized = Engine.normalizePersona(persona);
  try {
    wx.setStorageSync(KEYS.persona, normalized);
  } catch (e) {
    /* storage full or unavailable */
  }
  return normalized;
}

function getLlm() {
  try {
    const saved = wx.getStorageSync(KEYS.llm);
    return Object.assign({}, DEFAULT_LLM, saved || {});
  } catch (e) {
    return Object.assign({}, DEFAULT_LLM);
  }
}

function saveLlm(llm) {
  const normalized = Object.assign({}, DEFAULT_LLM, {
    enabled: !!(llm && llm.enabled),
    baseUrl: String((llm && llm.baseUrl) || "").trim(),
    model: String((llm && llm.model) || "").trim(),
    apiKey: String((llm && llm.apiKey) || "").trim(),
  });
  try {
    wx.setStorageSync(KEYS.llm, normalized);
  } catch (e) {
    /* ignore */
  }
  return normalized;
}

function getFeedback() {
  try {
    const saved = wx.getStorageSync(KEYS.feedback);
    return Object.assign({}, EMPTY_FEEDBACK, saved || {});
  } catch (e) {
    return Object.assign({}, EMPTY_FEEDBACK);
  }
}

function addFeedback(kind) {
  const fb = getFeedback();
  if (Object.prototype.hasOwnProperty.call(EMPTY_FEEDBACK, kind)) {
    fb[kind] = (fb[kind] || 0) + 1;
    try {
      wx.setStorageSync(KEYS.feedback, fb);
    } catch (e) {
      /* ignore */
    }
  }
  return fb;
}

function resetFeedback() {
  const fb = Object.assign({}, EMPTY_FEEDBACK);
  try {
    wx.setStorageSync(KEYS.feedback, fb);
  } catch (e) {
    /* ignore */
  }
  return fb;
}

function isLlmReady(llm) {
  const cfg = llm || getLlm();
  return !!(cfg.enabled && cfg.baseUrl && cfg.model && cfg.apiKey);
}

module.exports = {
  KEYS,
  DEFAULT_LLM,
  EMPTY_FEEDBACK,
  getPersona,
  savePersona,
  getLlm,
  saveLlm,
  getFeedback,
  addFeedback,
  resetFeedback,
  isLlmReady,
};
