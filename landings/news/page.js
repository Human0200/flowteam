(() => {
  const grid = document.getElementById("news-grid");
  const countEl = document.getElementById("news-count");

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function articleSlug(item) {
    return String(item.id || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function articleUrl(item) {
    return `/${articleSlug(item)}/`;
  }

  function createEyeIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z");
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "12");
    circle.setAttribute("r", "3");
    svg.append(path, circle);
    return svg;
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

  function renderCards(list, viewsMap) {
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
      const slug = articleSlug(item);
      const href = `/${slug}/`;
      const views = Number(viewsMap?.[slug] || 0);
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

      const metaRight = document.createElement("span");
      metaRight.className = "news-card__meta-right";

      const viewsBadge = document.createElement("span");
      viewsBadge.className = "news-views";
      viewsBadge.setAttribute("title", "Просмотров");
      viewsBadge.setAttribute("aria-label", `Просмотров: ${views}`);
      const viewsNum = document.createElement("span");
      viewsNum.textContent = String(views);
      viewsBadge.append(createEyeIcon(), viewsNum);

      const date = document.createElement("span");
      date.className = "news-date";
      date.textContent = formatDate(item.date);

      metaRight.append(viewsBadge, date);
      meta.append(tag, metaRight);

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

  const newsReq = fetch("news.json", { cache: "no-store" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
  const viewsReq = fetch("/api/news-views", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));

  Promise.all([newsReq, viewsReq])
    .then(([data, viewsMap]) => {
      const items = Array.isArray(data.items) ? data.items : [];
      if (countEl) countEl.textContent = `Материалов: ${items.length}`;
      renderCards(items, viewsMap);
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
