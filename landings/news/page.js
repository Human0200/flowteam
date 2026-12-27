(() => {
  function prefillOrder(title) {
    const form = document.getElementById("contact-form");
    const textarea = form?.querySelector('textarea[name="message"]');
    if (textarea && title) {
      textarea.value = `Интересует разработка решения по теме новости: «${title}». Хотим обсудить бота, мини-приложение или автоматизацию.`;
    }
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => textarea?.focus(), 420);
  }

  document.querySelectorAll("[data-order-title]").forEach((btn) => {
    btn.addEventListener("click", () => {
      prefillOrder(btn.getAttribute("data-order-title") || "");
    });
  });

  fetch("/api/news-views", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((viewsMap) => {
      document.querySelectorAll("[data-views-for]").forEach((el) => {
        const slug = el.getAttribute("data-views-for");
        const count = Number(viewsMap?.[slug] || 0);
        el.setAttribute("aria-label", `Просмотров: ${count}`);
        const num = el.querySelector("span");
        if (num) num.textContent = String(count);
      });
    })
    .catch(() => {});
})();
