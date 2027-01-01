(function (root) {
  "use strict";

  function clean(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function readText(rootEl, selectors) {
    for (const sel of selectors) {
      const nodes = rootEl.querySelectorAll(sel);
      if (nodes.length) {
        const parts = [];
        nodes.forEach((n) => {
          const t = clean(n.innerText || n.textContent);
          if (t) parts.push(t);
        });
        if (parts.length) return clean(parts.join(" "));
      }
    }
    return clean(rootEl.innerText || rootEl.textContent);
  }

  function collect(list, limit, classify) {
    const out = [];
    list.forEach((el) => {
      try {
        const item = classify(el);
        if (item && item.text) out.push(item);
      } catch (e) {
        /* ignore a single broken node */
      }
    });
    return out.slice(-(limit || 12));
  }

  function setNativeValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value");
    if (setter && setter.set) setter.set.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  function insertIntoEditable(el, text) {
    el.focus();
    try {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      if (document.execCommand && document.execCommand("insertText", false, text)) return true;
    } catch (e) {
      /* fall through */
    }
    try {
      el.textContent = text;
      el.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true, inputType: "insertText", data: text }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 20 && rect.height > 10 && style.visibility !== "hidden" && style.display !== "none";
  }

  function findInput(selectors) {
    for (const sel of selectors) {
      const nodes = Array.from(document.querySelectorAll(sel));
      const visible = nodes.filter(isVisible);
      if (visible.length) return visible[visible.length - 1];
    }
    return null;
  }

  function insertText(input, text) {
    if (!input) return false;
    const tag = input.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT") {
      setNativeValue(input, text);
      input.focus();
      return true;
    }
    if (input.isContentEditable) return insertIntoEditable(input, text);
    return false;
  }

  const TelegramAdapter = {
    id: "telegram",
    name: "Telegram Web",
    hosts: ["web.telegram.org"],
    read(limit) {
      let nodes = Array.from(document.querySelectorAll(".bubble"));
      if (!nodes.length) nodes = Array.from(document.querySelectorAll(".Message"));
      if (!nodes.length) nodes = Array.from(document.querySelectorAll('[class*="Message"]'));
      return collect(nodes, limit, (el) => {
        const cls = typeof el.className === "string" ? el.className : "";
        const own = /is-out|\bown\b|is-self/i.test(cls) || el.closest(".is-out") !== null;
        const text = readText(el, [".message", ".text-content", ".translatable-message", '[class*="text"]']);
        return { sender: own ? "me" : "them", text };
      });
    },
    getInput() {
      return findInput([
        'div[contenteditable="true"][class*="input"]',
        '#editable-message-text',
        '.input-message-input[contenteditable="true"]',
        'div[contenteditable="true"]',
      ]);
    },
  };

  const WhatsAppAdapter = {
    id: "whatsapp",
    name: "WhatsApp Web",
    hosts: ["web.whatsapp.com"],
    read(limit) {
      const nodes = Array.from(document.querySelectorAll("div.message-in, div.message-out"));
      return collect(nodes, limit, (el) => {
        const own = el.classList.contains("message-out");
        const text = readText(el, ["span.selectable-text", ".copyable-text"]);
        return { sender: own ? "me" : "them", text };
      });
    },
    getInput() {
      return findInput([
        'footer div[contenteditable="true"]',
        'div[contenteditable="true"][data-tab="10"]',
        'div[contenteditable="true"]',
      ]);
    },
  };

  const WeChatWebAdapter = {
    id: "wechat-web",
    name: "微信网页版",
    hosts: ["wx.qq.com", "wx2.qq.com", "wx8.qq.com"],
    read(limit) {
      const nodes = Array.from(document.querySelectorAll(".chat_bd .message, .message"));
      return collect(nodes, limit, (el) => {
        const own = el.classList.contains("me") || el.querySelector(".me") !== null;
        const text = readText(el, [".js_message_plain", ".plain", ".content"]);
        return { sender: own ? "me" : "them", text };
      });
    },
    getInput() {
      const el = findInput([
        "#editArea",
        'div[contenteditable="true"][id="editArea"]',
        "textarea.chat_area",
        "textarea",
      ]);
      return el;
    },
  };

  const SlackAdapter = {
    id: "slack",
    name: "Slack Web",
    hosts: ["app.slack.com"],
    read(limit) {
      let nodes = Array.from(document.querySelectorAll('[data-qa="message_container"]'));
      if (!nodes.length) nodes = Array.from(document.querySelectorAll('[data-qa*="message"]'));
      return collect(nodes, limit, (el) => {
        const cls = typeof el.className === "string" ? el.className : "";
        const own = /out|self|own/i.test(cls) || el.querySelector('[data-qa="message_sender"]') && /\(you\)|^you$/i.test(clean(el.querySelector('[data-qa="message_sender"]').textContent));
        const text = readText(el, ['[data-qa="message-text"]', '[data-qa="mrkdwn"]', ".c-message_kit__text"]);
        return { sender: own ? "me" : "them", text };
      });
    },
    getInput() {
      return findInput([
        'div[contenteditable="true"][data-qa="message_input"]',
        'div[role="textbox"][contenteditable="true"]',
        'div[contenteditable="true"]',
      ]);
    },
  };

  const DiscordAdapter = {
    id: "discord",
    name: "Discord Web",
    hosts: ["discord.com"],
    read(limit) {
      const nodes = Array.from(document.querySelectorAll('li[class*="messageListItem"]'));
      return collect(nodes, limit, (el) => {
        const cls = typeof el.className === "string" ? el.className : "";
        const own = /isLocal|local/i.test(cls) || el.querySelector('[class*="isLocal"]') !== null || /local/i.test(clean(el.getAttribute("data-author-id") || ""));
        const text = readText(el, ['[class*="messageContent"]', '[class*="markup"]']);
        return { sender: own ? "me" : "them", text };
      });
    },
    getInput() {
      return findInput([
        'div[role="textbox"][contenteditable="true"][data-slate-editor="true"]',
        'div[role="textbox"][contenteditable="true"]',
        'div[contenteditable="true"]',
      ]);
    },
  };

  const GenericAdapter = {
    id: "generic",
    name: "通用（手动粘贴对话）",
    hosts: [],
    read() {
      return [];
    },
    getInput() {
      return null;
    },
  };

  const ALL = [TelegramAdapter, WhatsAppAdapter, WeChatWebAdapter, SlackAdapter, DiscordAdapter];

  function getAdapter(hostname) {
    const host = String(hostname || "").toLowerCase();
    for (const adapter of ALL) {
      if (adapter.hosts.some((h) => host === h || host.endsWith("." + h))) return adapter;
    }
    return GenericAdapter;
  }

  function insertTextInto(adapter, text) {
    try {
      const input = adapter && adapter.getInput ? adapter.getInput() : null;
      if (!input) return false;
      return insertText(input, text);
    } catch (e) {
      return false;
    }
  }

  const api = {
    getAdapter,
    insertTextInto,
    adapters: ALL,
    GenericAdapter,
    _clean: clean,
    _readText: readText,
    _collect: collect,
    _findInput: findInput,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.WarmReplyAdapters = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
