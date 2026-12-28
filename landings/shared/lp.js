const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

const toggle = document.querySelector(".nav-toggle");
const mobileNav = document.getElementById("mobile-nav");

if (toggle && mobileNav) {
  toggle.addEventListener("click", () => {
    const open = !mobileNav.hidden;
    mobileNav.hidden = open;
    toggle.setAttribute("aria-expanded", String(!open));
  });
  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

document.querySelectorAll("[data-tabs]").forEach((root) => {
  const buttons = root.querySelectorAll("[data-tab]");
  const panels = root.querySelectorAll("[data-panel]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.tab;
      buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
      panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === id));
    });
  });
});

const form = document.getElementById("contact-form");
const note = document.getElementById("form-note");
const captchaQ = document.getElementById("captcha-q");
const captchaInput = form?.querySelector('input[name="captcha"]');
const CRM_API = "/api/leads";

const UNITS = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
let formCaptcha = null;

function newFormCaptcha() {
  const op = Math.random() < 0.5 ? "+" : "−";
  const digit = 1 + Math.floor(Math.random() * 9);
  const wordNum = 1 + Math.floor(Math.random() * (op === "−" ? digit : 9));
  formCaptcha = {
    answer: op === "+" ? digit + wordNum : digit - wordNum,
    text: `${digit} ${op} ${UNITS[wordNum]}`,
  };
  if (captchaQ) captchaQ.textContent = `${formCaptcha.text} = ?`;
  if (captchaInput) captchaInput.value = "";
}

function parseContact(raw) {
  const c = { email: "", phone: "", telegram: "", max_id: "", whatsapp: "" };
  const s = raw.trim();
  const email = s.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
  if (email) c.email = email[0];
  const tg = s.match(/t\.me\/([\w]{4,})/i) || s.match(/@([\w]{4,})/);
  if (tg) c.telegram = tg[1];
  const digits = s.replace(/[^\d+]/g, "");
  if (digits.length >= 7) c.phone = digits;
  if (/whatsapp/i.test(s) && c.phone) c.whatsapp = c.phone;
  if (/\bmax\b/i.test(s)) c.max_id = c.phone || c.telegram;
  return c;
}

async function attachTaskComment(leadId, text) {
  if (!leadId || !text) return;
  const leadRes = await fetch(`${CRM_API}/${leadId}`, {
    headers: { Accept: "application/json" },
  });
  if (!leadRes.ok) return;
  const lead = await leadRes.json();
  const taskId = lead?.tasks?.[0]?.id;
  if (!taskId) return;
  await fetch(`/api/tasks/${taskId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ text }),
  });
}

if (form && captchaQ) newFormCaptcha();

if (form && note) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const contactRaw = String(data.get("contact") || "").trim();
    const message = String(data.get("message") || "").trim();
    const captchaAnswer = Number.parseInt(String(data.get("captcha") || ""), 10);
    const source = form.dataset.source || "lp";
    const description = `Источник: ${source}\nИмя: ${name}\nКонтакт: ${contactRaw}\n\n${message}`;

    note.classList.remove("error");

    if (!formCaptcha || Number.isNaN(captchaAnswer) || captchaAnswer !== formCaptcha.answer) {
      note.classList.add("error");
      note.textContent = "Неверный ответ на проверку. Попробуйте ещё раз.";
      newFormCaptcha();
      return;
    }

    note.textContent = "Отправляем...";

    try {
      const r = await fetch(CRM_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          title: `${source}: ${name} — ${message.slice(0, 80)}`,
          description,
          contact: { ...parseContact(contactRaw), name },
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const created = await r.json();
      await attachTaskComment(created?.lead?.id, description);
      note.textContent = "Спасибо — заявка отправлена.";
      form.reset();
      newFormCaptcha();
    } catch (err) {
      note.classList.add("error");
      note.textContent = "Не удалось отправить. Напишите hello@flowteam.ru.";
      newFormCaptcha();
    }
  });
}

(() => {
  const sections = [...document.querySelectorAll("main > section")].filter((_, i) => i % 2 === 0);
  if (!sections.length) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const STEP = 24;
  const BASE_R = 1;
  const MAX_R = 2.6;
  const INFLUENCE = 160;
  const SMOOTH = 0.14;

  sections.forEach((section) => {
    section.classList.add("dot-section");
    const canvas = document.createElement("canvas");
    canvas.className = "dot-section__canvas";
    canvas.setAttribute("aria-hidden", "true");
    section.insertBefore(canvas, section.firstChild);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetX = -9999;
    let targetY = -9999;
    let curX = -9999;
    let curY = -9999;
    let targetStrength = 0;
    let strength = 0;
    let rafId = 0;

    function resize() {
      const rect = section.getBoundingClientRect();
      width = document.documentElement.clientWidth || window.innerWidth;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${width}px`;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const offset = STEP / 2;
      const infSq = INFLUENCE * INFLUENCE;

      for (let y = offset; y < height; y += STEP) {
        for (let x = offset; x < width; x += STEP) {
          let r = BASE_R;
          let red = 255;
          let green = 255;
          let blue = 255;
          let alpha = 0.085;

          if (!reduceMotion && strength > 0.005) {
            const dx = x - curX;
            const dy = y - curY;
            const distSq = dx * dx + dy * dy;
            if (distSq < infSq) {
              const t = 1 - Math.sqrt(distSq) / INFLUENCE;
              const wave = t * t * (3 - 2 * t) * strength;
              r = BASE_R + (MAX_R - BASE_R) * wave;
              red = Math.round(255 + (240 - 255) * wave);
              green = Math.round(255 + (225 - 255) * wave);
              blue = Math.round(255 + (74 - 255) * wave);
              alpha = 0.085 + 0.38 * wave;
            }
          }

          ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function tick() {
      rafId = 0;
      if (curX < -9000 && targetX > -9000) {
        curX = targetX;
        curY = targetY;
      } else {
        curX += (targetX - curX) * SMOOTH;
        curY += (targetY - curY) * SMOOTH;
      }
      strength += (targetStrength - strength) * SMOOTH;
      if (Math.abs(targetStrength - strength) < 0.003) strength = targetStrength;
      draw();

      const moving =
        strength > 0.005 &&
        (Math.abs(targetX - curX) > 0.3 || Math.abs(targetY - curY) > 0.3);
      const fading = Math.abs(targetStrength - strength) > 0.003;
      if (moving || fading) rafId = requestAnimationFrame(tick);
    }

    function wake() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    if (!reduceMotion) {
      window.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType === "touch") return;
          const rect = canvas.getBoundingClientRect();
          if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
            targetX = e.clientX - rect.left;
            targetY = e.clientY - rect.top;
            targetStrength = 1;
          } else {
            targetStrength = 0;
          }
          wake();
        },
        { passive: true }
      );
      document.addEventListener("pointerleave", () => {
        targetStrength = 0;
        wake();
      });
    }

    window.addEventListener("resize", resize, { passive: true });
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(section);
    }
    resize();
  });
})();

(() => {
  const host = window.location.hostname || "";
  const source = document.getElementById("contact-form")?.dataset.source || "";

  let theme = "sites";
  if (host.startsWith("max.") || source === "lp-max") theme = "max";
  else if (host.startsWith("bots.") || source === "lp-bots") theme = "bots";
  else if (host.startsWith("crmdev.") || source === "lp-crm") theme = "crm";
  else if (host.startsWith("auto.") || source === "lp-automations") theme = "auto";
  else if (host.startsWith("sites.") || source === "lp-websites") theme = "sites";
  else if (host.startsWith("support.") || source === "lp-support") theme = "support";

  document.body.dataset.revealTheme = theme;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const targets = [
    ...document.querySelectorAll(
      "main > section h2, main > section .lead, main > section article, main > section .faq-item, main > section .contact-grid, main > section .panel"
    ),
  ].filter((el) => !el.closest(".hero-stage"));

  // Skip duplicating reveal on nested targets
  const unique = targets.filter((el) => !targets.some((other) => other !== el && other.contains(el)));

  unique.forEach((el, idx) => {
    el.classList.add("lp-reveal");
    if (theme === "bots" && idx % 2 === 1) {
      el.dataset.revealSide = "right";
    }
    const siblings = el.parentElement ? [...el.parentElement.children] : [];
    const pos = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--lp-delay", `${Math.min(pos * 55, 280)}ms`);
  });

  if (!("IntersectionObserver" in window)) {
    unique.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
  );

  unique.forEach((el) => io.observe(el));

  // Immediately reveal elements already visible in the initial viewport
  requestAnimationFrame(() => {
    const vh = window.innerHeight || 900;
    unique.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add("is-in");
        io.unobserve(el);
      }
    });
  });
})();

(() => {
  if (!document.querySelector('link[href^="/chat-widget.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/chat-widget.css?v=5";
    document.head.appendChild(link);
  }
  if (!window.__ftChatWidgetInit && !document.querySelector('script[src^="/chat-widget.js"]')) {
    const script = document.createElement("script");
    script.src = "/chat-widget.js?v=5";
    script.defer = true;
    document.body.appendChild(script);
  }
})();
