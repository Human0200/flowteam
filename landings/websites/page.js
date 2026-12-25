(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function typeNode(el, { speed = 18 } = {}) {
    const full = el.dataset.typeFull || el.textContent.trim();
    el.dataset.typeFull = full;
    // Keep layout height so the page doesn't collapse while typing.
    const h = el.getBoundingClientRect().height;
    if (h > 0) el.style.minHeight = `${Math.ceil(h)}px`;

    el.textContent = "";
    el.classList.add("is-typing");

    const cursor = document.createElement("span");
    cursor.className = "type-cursor";
    cursor.setAttribute("aria-hidden", "true");
    el.appendChild(cursor);

    for (let i = 0; i < full.length; i += 1) {
      cursor.insertAdjacentText("beforebegin", full[i]);
      if (i % 4 === 0) await sleep(speed);
    }

    cursor.remove();
    el.classList.remove("is-typing");
    el.classList.add("is-typed");
    el.style.minHeight = "";
  }

  async function runHeroTyping() {
    const nodes = [...document.querySelectorAll(".hero-stage [data-type]")];
    const actions = document.getElementById("hero-actions");
    const started = performance.now();
    for (const el of nodes) {
      const target = Number(el.dataset.typeDelay || 0) * 0.35;
      const wait = Math.max(0, target - (performance.now() - started));
      if (wait) await sleep(wait);
      const isTitle = el.classList.contains("hero-title__line");
      await typeNode(el, { speed: isTitle ? 8 : 4 });
    }
    if (actions) actions.classList.add("is-in");
  }

  function setupReveals() {
    const items = [...document.querySelectorAll("[data-reveal]")];
    items.forEach((el) => {
      const stagger = Number(el.dataset.revealStagger || 0);
      const base = Number(el.dataset.revealDelay || 0);
      el.style.setProperty("--reveal-delay", String(base + stagger * 120));
    });

    if (reduce) {
      items.forEach((el) => el.classList.add("is-in"));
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
      { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach((el) => {
      if (el.id === "hero-actions") return; // shown after hero typing
      io.observe(el);
    });
  }

  function setupScrollTyping() {
    const nodes = [...document.querySelectorAll("main [data-type]")].filter(
      (el) => !el.closest(".hero-stage")
    );

    if (reduce) {
      nodes.forEach((el) => el.classList.add("is-typed"));
      return;
    }

    const queue = new Map();
    let busy = false;

    async function pump() {
      if (busy) return;
      busy = true;
      while (true) {
        const next = [...queue.entries()].sort((a, b) => a[1] - b[1])[0];
        if (!next) break;
        const [el] = next;
        queue.delete(el);
        await typeNode(el, { speed: 4 });
        await sleep(12);
      }
      busy = false;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          io.unobserve(el);
          if (el.classList.contains("is-typed") || el.classList.contains("is-typing")) return;
          queue.set(el, performance.now());
          pump();
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );

    nodes.forEach((el) => io.observe(el));
  }

  setupReveals();

  if (reduce) {
    document.querySelectorAll("[data-type]").forEach((el) => el.classList.add("is-typed"));
  } else {
    runHeroTyping().then(setupScrollTyping);
  }
})();
