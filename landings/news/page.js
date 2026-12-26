(() => {
  const grid = document.getElementById("news-grid");
  const countEl = document.getElementById("news-count");

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function articleUrl(item) {
    const slug = String(item.id || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    return `/${slug}/`;
  }

  function orderFromItem(item) {
    const form = document.getElementById("contact-form");
    const textarea = form?.querySelector('textarea[name="message"]');
    if (textarea && item) {
      textarea.value = `Интересует разработка решения по теме новости: «${item.title}». Хотим обсудить бота, мини-приложение или автоматизацию.`;
    }
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => textarea?.focus(), 420);
  }

  function renderCards(list) {
    if (!grid) return;
    grid.textContent = "";

    if (!list.length) {
      const p = document.createElement("p");
      p.className = "news-empty";
      p.textContent = "Пока нет опубликованных новостей.";
      grid.appendChild(p);
      return;
    }

    list.forEach((item) => {
      const href = articleUrl(item);
      const card = document.createElement("article");
      card.className = "news-card";

      const mediaLink = document.createElement("a");
      mediaLink.href = href;
      mediaLink.className = "news-card__media";
      mediaLink.setAttribute("aria-label", `Открыть новость: ${item.title}`);
      const img = document.createElement("img");
      img.src = item.image || "";
      img.alt = item.title || "";
      img.loading = "lazy";
      img.decoding = "async";
      mediaLink.appendChild(img);

      const body = document.createElement("div");
      body.className = "news-card__body";

      const meta = document.createElement("div");
      meta.className = "news-card__meta";
      const tag = document.createElement("span");
      tag.className = "news-tag";
      tag.textContent = item.tag || "новости it";
      const date = document.createElement("span");
      date.className = "news-date";
      date.textContent = formatDate(item.date);
      meta.append(tag, date);

      const title = document.createElement("h3");
      title.className = "news-card__title";
      const titleLink = document.createElement("a");
      titleLink.href = href;
      titleLink.textContent = item.title || "";
      title.appendChild(titleLink);

      const summary = document.createElement("p");
      summary.className = "news-card__summary";
      summary.textContent = item.summary || "";

      const cta = document.createElement("div");
      cta.className = "news-card__cta";
      const ctaText = document.createElement("p");
      ctaText.textContent =
        item.ctaText ||
        "Разработаем бота, мини-приложение или автоматизацию под эту задачу.";

      const actions = document.createElement("div");
      actions.className = "news-card__actions";

      const readLink = document.createElement("a");
      readLink.href = href;
      readLink.className = "btn btn-ghost";
      readLink.textContent = "Читать статью";

      const orderBtn = document.createElement("button");
      orderBtn.type = "button";
      orderBtn.className = "btn btn-primary";
      orderBtn.textContent = "Обсудить решение";
      orderBtn.addEventListener("click", () => orderFromItem(item));

      actions.append(readLink, orderBtn);
      cta.append(ctaText, actions);
      body.append(meta, title, summary, cta);
      card.append(mediaLink, body);
      grid.appendChild(card);
    });
  }

  fetch("news.json", { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      const items = Array.isArray(data.items) ? data.items : [];
      if (countEl) countEl.textContent = `Материалов: ${items.length}`;
      renderCards(items);
    })
    .catch(() => {
      if (!grid) return;
      grid.textContent = "";
      const p = document.createElement("p");
      p.className = "news-empty";
      p.textContent = "Не удалось загрузить новости — проверьте файл news.json.";
      grid.appendChild(p);
    });
})();
