(() => {
  if (window.__ftChatWidgetInit) return;
  window.__ftChatWidgetInit = true;

  const STORAGE_KEYS = {
    sid: "ft_chat_sid",
    since: "ft_chat_since",
    name: "ft_chat_name",
    contact: "ft_chat_contact",
    started: "ft_chat_started",
  };

  const POLL_OPEN_MS = 3000;
  const POLL_CLOSED_MS = 12000;
  const MAX_TEXT = 1500;
  const MAX_NAME = 80;
  const MAX_CONTACT = 120;
  const SID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key) || "";
    } catch (_) {
      return "";
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (_) {
      // Ignore storage quota/privacy errors
    }
  }

  function generateSid() {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      let out = "ft_";
      for (let i = 0; i < bytes.length; i += 1) {
        out += bytes[i].toString(16).padStart(2, "0");
      }
      return out;
    }
    return (
      "ft_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 12)
    );
  }

  function getOrCreateSid() {
    const existing = storageGet(STORAGE_KEYS.sid).trim();
    if (SID_RE.test(existing)) return existing;
    const created = generateSid();
    storageSet(STORAGE_KEYS.sid, created);
    return created;
  }

  function formatTime(ts) {
    const date = ts ? new Date(ts * 1000) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function createChatIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "square");
    svg.setAttribute("stroke-linejoin", "miter");
    svg.setAttribute("aria-hidden", "true");

    const bubble = document.createElementNS(ns, "path");
    bubble.setAttribute("d", "M4 5h16v11H8l-4 4V5z");
    svg.appendChild(bubble);

    const prompt = document.createElementNS(ns, "path");
    prompt.setAttribute("d", "M8 9l2.5 2L8 13");
    svg.appendChild(prompt);

    const cursor = document.createElementNS(ns, "line");
    cursor.setAttribute("x1", "12.5");
    cursor.setAttribute("y1", "13");
    cursor.setAttribute("x2", "16");
    cursor.setAttribute("y2", "13");
    svg.appendChild(cursor);

    return svg;
  }

  function mount() {
    if (!document.body || document.querySelector(".ft-chat-launcher")) return;

    const sid = getOrCreateSid();
    let lastId = 0;
    let isOpen = false;
    let isSending = false;
    let isFetching = false;
    let pollTimer = 0;
    let hasStarted = storageGet(STORAGE_KEYS.started) === "1";
    const seenIds = new Set();

    // Launcher button
    const launcher = createEl("button", "ft-chat-launcher");
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Открыть чат с FlowTeam");
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "ft-chat-panel");
    launcher.appendChild(createChatIcon());

    const badge = createEl("span", "ft-chat-badge");
    badge.hidden = true;
    badge.setAttribute("aria-hidden", "true");
    launcher.appendChild(badge);

    // Panel
    const panel = createEl("section", "ft-chat-panel");
    panel.id = "ft-chat-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Чат с FlowTeam");

    // Top bar
    const bar = createEl("header", "ft-chat-bar");
    bar.appendChild(createEl("span", "ft-chat-title", "flowteam · чат"));
    bar.appendChild(createEl("span", "ft-chat-pill", "24/7"));

    const closeBtn = createEl("button", "ft-chat-close", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Закрыть чат");
    bar.appendChild(closeBtn);
    panel.appendChild(bar);

    // Log
    const log = createEl("div", "ft-chat-log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-live", "polite");

    const greet = createEl("div", "ft-chat-msg ft-chat-msg--system");
    greet.appendChild(
      createEl(
        "div",
        "ft-chat-text",
        "$ Привет! Напишите задачу — сообщение сразу уйдёт команде."
      )
    );
    log.appendChild(greet);
    panel.appendChild(log);

    // Required name & contact row
    const nameRow = createEl("div", "ft-chat-name-row");
    const nameInput = createEl("input", "ft-chat-name-input");
    nameInput.type = "text";
    nameInput.maxLength = MAX_NAME;
    nameInput.required = true;
    nameInput.placeholder = "Ваше имя *";
    nameInput.setAttribute("aria-label", "Ваше имя");
    nameInput.value = storageGet(STORAGE_KEYS.name);
    nameInput.addEventListener("input", () => {
      storageSet(STORAGE_KEYS.name, nameInput.value.slice(0, MAX_NAME));
      nameInput.classList.remove("is-missing");
      syncComposerLock();
    });

    const contactInput = createEl("input", "ft-chat-name-input");
    contactInput.type = "text";
    contactInput.maxLength = MAX_CONTACT;
    contactInput.required = true;
    contactInput.placeholder = "TG, тел. или email *";
    contactInput.setAttribute("aria-label", "Контактные данные");
    contactInput.value = storageGet(STORAGE_KEYS.contact);
    contactInput.addEventListener("input", () => {
      storageSet(STORAGE_KEYS.contact, contactInput.value.slice(0, MAX_CONTACT));
      contactInput.classList.remove("is-missing");
      syncComposerLock();
    });

    nameRow.appendChild(nameInput);
    nameRow.appendChild(contactInput);
    panel.appendChild(nameRow);

    // Status feedback
    const statusEl = createEl("div", "ft-chat-status");
    statusEl.hidden = true;
    statusEl.setAttribute("role", "alert");
    panel.appendChild(statusEl);

    // Composer form
    const form = createEl("form", "ft-chat-form");
    form.setAttribute("novalidate", "");
    form.appendChild(createEl("span", "ft-chat-prompt", "$"));

    const input = createEl("input", "ft-chat-input");
    input.type = "text";
    input.maxLength = MAX_TEXT;
    input.placeholder = "Опишите задачу...";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Сообщение");
    form.appendChild(input);

    const sendBtn = createEl("button", "ft-chat-send", "→");
    sendBtn.type = "submit";
    sendBtn.setAttribute("aria-label", "Отправить сообщение");
    form.appendChild(sendBtn);
    panel.appendChild(form);

    document.body.appendChild(panel);
    document.body.appendChild(launcher);

    function syncComposerLock() {
      const ready = nameInput.value.trim().length > 0 && contactInput.value.trim().length > 0;
      input.disabled = !ready;
      sendBtn.disabled = !ready || isSending;
      input.placeholder = ready
        ? "Опишите задачу..."
        : "Сначала укажите имя и контакт...";
      if (ready && statusEl.dataset.lockHint === "1") {
        setStatus("");
        delete statusEl.dataset.lockHint;
      }
    }

    syncComposerLock();

    function setStatus(text) {
      if (!text) {
        statusEl.textContent = "";
        statusEl.hidden = true;
      } else {
        statusEl.textContent = text;
        statusEl.hidden = false;
      }
    }

    function typeAdminText(textEl, fullText) {
      const reduceMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion || !fullText) {
        textEl.textContent = fullText;
        log.scrollTop = log.scrollHeight;
        return;
      }

      textEl.textContent = "";
      const node = document.createTextNode("");
      const cursor = createEl("span", "ft-chat-cursor");
      cursor.setAttribute("aria-hidden", "true");
      textEl.appendChild(node);
      textEl.appendChild(cursor);

      let i = 0;
      const step = fullText.length > 220 ? 3 : fullText.length > 80 ? 2 : 1;
      const delay = fullText.length > 220 ? 14 : 22;
      const timer = window.setInterval(() => {
        i = Math.min(i + step, fullText.length);
        node.data = fullText.slice(0, i);
        log.scrollTop = log.scrollHeight;
        if (i >= fullText.length) {
          window.clearInterval(timer);
          cursor.remove();
        }
      }, delay);
    }

    function appendMessage(msg, shouldType) {
      if (!msg || typeof msg !== "object") return false;
      const numericId = Number(msg.id);
      if (!Number.isFinite(numericId) || numericId <= 0) return false;
      if (seenIds.has(numericId)) return false;
      seenIds.add(numericId);

      if (numericId > lastId) {
        lastId = numericId;
        storageSet(STORAGE_KEYS.since, lastId);
      }

      const sender = msg.from === "admin" ? "admin" : "user";
      const row = createEl(
        "div",
        `ft-chat-msg ft-chat-msg--${sender}`
      );
      const head = createEl("div", "ft-chat-msg-head");
      head.appendChild(
        createEl("span", "ft-chat-sender", sender === "admin" ? "flowteam >" : "вы >")
      );
      const tsLabel = formatTime(msg.ts);
      if (tsLabel) {
        head.appendChild(createEl("span", "ft-chat-time", tsLabel));
      }
      row.appendChild(head);
      const fullText = String(msg.text || "");
      const textEl = createEl("div", "ft-chat-text", "");
      row.appendChild(textEl);

      log.appendChild(row);
      if (shouldType && sender === "admin") {
        typeAdminText(textEl, fullText);
      } else {
        textEl.textContent = fullText;
      }
      log.scrollTop = log.scrollHeight;
      return true;
    }

    function clearPollTimer() {
      if (pollTimer) {
        window.clearTimeout(pollTimer);
        pollTimer = 0;
      }
    }

    function schedulePoll() {
      clearPollTimer();
      if (document.hidden) return;
      if (!isOpen && !hasStarted) return;
      const delay = isOpen ? POLL_OPEN_MS : POLL_CLOSED_MS;
      pollTimer = window.setTimeout(() => {
        pollTimer = 0;
        fetchMessages(false);
      }, delay);
    }

    async function fetchMessages(isInitialOpen) {
      if (isFetching || document.hidden) return;
      if (!isOpen && !hasStarted) return;
      isFetching = true;
      try {
        const sinceParam = isInitialOpen ? 0 : lastId;
        const url = `/api/chat/messages?sid=${encodeURIComponent(sid)}&since=${encodeURIComponent(String(sinceParam))}`;
        const res = await fetch(url, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !data.ok || !Array.isArray(data.messages)) return;
        let gotAdminWhileClosed = false;
        for (let i = 0; i < data.messages.length; i += 1) {
          const m = data.messages[i];
          const added = appendMessage(m, !isInitialOpen && isOpen);
          if (added && !isOpen && m && m.from === "admin") {
            gotAdminWhileClosed = true;
          }
        }
        if (gotAdminWhileClosed) {
          badge.hidden = false;
        }
      } catch (_) {
        // Silent retry on next poll
      } finally {
        isFetching = false;
        schedulePoll();
      }
    }

    function openPanel() {
      if (isOpen) return;
      isOpen = true;
      panel.hidden = false;
      badge.hidden = true;
      launcher.setAttribute("aria-expanded", "true");
      setStatus("");
      syncComposerLock();
      if (!nameInput.value.trim()) nameInput.focus();
      else if (!contactInput.value.trim()) contactInput.focus();
      else input.focus();
      if (hasStarted || seenIds.size === 0) {
        fetchMessages(seenIds.size === 0);
      } else {
        schedulePoll();
      }
      log.scrollTop = log.scrollHeight;
    }

    function closePanel(restoreFocus) {
      if (!isOpen) return;
      isOpen = false;
      panel.hidden = true;
      launcher.setAttribute("aria-expanded", "false");
      if (restoreFocus) launcher.focus();
      schedulePoll();
    }

    launcher.addEventListener("click", () => {
      if (isOpen) closePanel(false);
      else openPanel();
    });

    closeBtn.addEventListener("click", () => closePanel(true));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen) {
        closePanel(true);
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        clearPollTimer();
      } else if (isOpen || hasStarted) {
        fetchMessages(false);
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (isSending) return;

      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }

      const name = nameInput.value.trim().slice(0, MAX_NAME);
      if (!name) {
        setStatus("Укажите ваше имя.");
        nameInput.focus();
        return;
      }
      storageSet(STORAGE_KEYS.name, name);

      const contact = contactInput.value.trim().slice(0, MAX_CONTACT);
      if (!contact) {
        setStatus("Укажите контакт: Telegram, телефон или email.");
        contactInput.focus();
        return;
      }
      storageSet(STORAGE_KEYS.contact, contact);

      isSending = true;
      sendBtn.disabled = true;
      setStatus("");

      try {
        const res = await fetch("/api/chat/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            sid,
            text,
            name,
            contact,
            page: window.location.pathname || "/",
            host: window.location.hostname || "",
          }),
        });

        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          data = null;
        }

        if (res.status === 429) {
          setStatus("Слишком много сообщений. Подождите минуту и попробуйте снова.");
          return;
        }

        if (!res.ok || !data || !data.ok) {
          setStatus("Не удалось отправить сообщение. Попробуйте ещё раз.");
          return;
        }

        hasStarted = true;
        storageSet(STORAGE_KEYS.started, "1");
        if (data.message) appendMessage(data.message);
        input.value = "";
        input.focus();
        schedulePoll();
      } catch (_) {
        setStatus("Ошибка сети. Проверьте соединение и попробуйте снова.");
      } finally {
        isSending = false;
        sendBtn.disabled = false;
      }
    });

    if (hasStarted) {
      schedulePoll();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
