/* MAX LP — portfolio lightbox modal + "Хочу похожее" pre-fill */
(() => {
  const PROJECTS = [
    {
      slug: "floromania",
      title: "Цветомания Татьяны",
      tag: "каталог · бронь растений",
      summary:
        "Каталог и весенняя бронь черенков с контролем остатков и этапами заказов для владельца.",
      details:
        "Покупатель выбирает черенок, последняя бронь исчерпывает остаток. Владелец меняет этап и наличие — изменения сохраняются. Есть обработчик событий бота MAX (bot_started, message_created).",
      stack: "Vite, Lucide, localStorage, Vercel Functions для MAX",
      demo: "https://flora-tatiana-max.vercel.app",
      image: "assets/floromania.png",
    },
    {
      slug: "na-bludechke",
      title: "На блюдечке",
      tag: "доставка · обеды",
      summary:
        "Меню доставки обедов на дату: заказ клиента, сводка порций для кухни и маршрут курьера.",
      details:
        "Клиент собирает заказ на конкретную дату, видит сумму и окно приёма (закрывается по времени). Кухня получает сводку порций, курьер — готовый маршрут.",
      stack: "Vite, Shoelace, Lucide, localStorage",
      demo: "https://na-bludechke-lunch.vercel.app",
      image: "assets/na-bludechke.png",
    },
    {
      slug: "yarfresh",
      title: "ЯрФреш",
      tag: "продукты · общая бронь",
      summary:
        "Витрина с серверным резервированием на дату привоза и кабинетом продавца для разных устройств.",
      details:
        "Покупатели бронируют продукты на субботние привозы. В кабинете продавца (#seller) доступны привозы, каталог, категории, остатки, сводка и выдача.",
      stack: "Vite, Shoelace, Lucide, Vercel Functions, Vercel Blob, bcryptjs",
      demo: "https://yarfresh-krasnoyarsk.vercel.app",
      image: "assets/yarfresh.png",
    },
    {
      slug: "more-master",
      title: "Морская Мастерская",
      tag: "автолавка · морепродукты",
      summary:
        "Заказ морепродуктов с выбором остановки автолавки, автоматическим прайсом и сводкой маршрута.",
      details:
        "Покупатели выбирают позиции и точку маршрута (Большой Камень / Фокино). Цены подтягиваются из публичного прайса через /api/price с кэшем. Продавец видит сводку по остановкам и статусы выдачи.",
      stack: "Lit, Shoelace, Lucide, localStorage, Vercel Functions",
      demo: "https://more-master-primorye.vercel.app",
      image: "assets/more-master.png",
    },
    {
      slug: "moki",
      title: "Moki",
      tag: "мастерская · предзаказ",
      summary:
        "Каталог текстильных изделий и принтов с предзаказом, остатками и планом пошива для мастерской.",
      details:
        "Шесть категорий (мешочки, шопперы, сумки и др.). Режим мастерской позволяет добавлять товары с фото, менять остатки, скрывать позиции и видеть план пошива.",
      stack: "Vite, Canvas API для фото, Lucide, localStorage",
      demo: "https://moki-preorders-demo.vercel.app/",
      image: "assets/moki.png",
    },
    {
      slug: "vkusny-mir",
      title: "Вкусный мир",
      tag: "еженедельная поставка",
      summary:
        "Мобильный сбор корзины на еженедельную поставку продуктов с режимом «Сбор поставки» для организатора.",
      details:
        "Покупатель выбирает дату субботы, собирает корзину и отслеживает статус в «Мои заказы». Организатор в режиме «Сбор поставки» видит общее количество упаковок и подтверждает заявки.",
      stack: "JavaScript, Vite, Manrope, localStorage",
      demo: "https://vkusny-mir-krasnoyarsk.vercel.app/",
      image: "assets/vkusny-mir.png",
    },
    {
      slug: "mastergo",
      title: "CRM для мастера",
      tag: "онлайн-запись · crm",
      summary:
        "Онлайн-запись по свободным слотам за 30 секунд, журнал записей, управление услугами и расписанием.",
      details:
        "Пошаговая запись клиента: выбор одной или нескольких услуг с длительностью и ценой, подбор свободного окна и подтверждение. Встроенный «Кабинет мастера» позволяет вести журнал записей, редактировать прайс, управлять графиком и блокировать занятые слоты.",
      stack: "Web App для MAX, localStorage, адаптивный мобильный UI",
      demo: "https://max-mastergo-demo.vercel.app/",
      image: "assets/mastergo.png",
    },
    {
      slug: "services-showcase",
      title: "Витрина услуг",
      tag: "каталог · квиз · заявки",
      summary:
        "Каталог услуг с расчётом суммы заявки, интерактивным квизом подбора и кабинетом заявок для менеджера.",
      details:
        "Клиент просматривает карточки услуг (аудит, лендинг, бот MAX + CRM), открывает детали, добавляет позиции в заявку с мгновенным подсчётом итоговой суммы или проходит квиз-подбор. В отдельном разделе «Заявки» менеджер видит поступившие обращения и состав каждой заявки.",
      stack: "MAX Mini App, квиз-логика, корзина заявок, localStorage",
      demo: "https://max-services-showcase.vercel.app/",
      image: "assets/services-showcase.png",
    },
    {
      slug: "atelier",
      title: "Ателье",
      tag: "одежда · пошив · сметы",
      summary:
        "Каталог авторской одежды с размерами, корзина, заявки на индивидуальный пошив, сметы, статусы и остатки.",
      details:
        "Витрина авторской одежды с фильтрами по категориям («Джинсы», «Футболки»), выбором размеров, корзиной и отзывами. В разделе «Пошив» клиент описывает индивидуальный проект, а в «Управлении» владелец ведёт сметы, статусы заказов и остатки изделий.",
      stack: "MAX Mini App, каталог и корзина, кабинет управления, localStorage",
      demo: "https://max-atelier-shop-demo.vercel.app/",
      image: "assets/atelier.png",
    },
  ];

  const bySlug = new Map(PROJECTS.map((p, i) => [p.slug, i]));

  const modal = document.getElementById("shot-modal");
  if (!modal) return;

  const imgEl = document.getElementById("shot-modal-img");
  const tagEl = document.getElementById("shot-modal-tag");
  const counterEl = document.getElementById("shot-modal-counter");
  const titleEl = document.getElementById("shot-modal-title");
  const summaryEl = document.getElementById("shot-modal-summary");
  const detailsEl = document.getElementById("shot-modal-details");
  const stackEl = document.getElementById("shot-modal-stack");
  const demoEl = document.getElementById("shot-modal-demo");
  const similarBtn = document.getElementById("shot-modal-similar");
  const closeBtn = modal.querySelector(".shot-modal__close");
  const backdropEl = modal.querySelector(".shot-modal__backdrop");
  const prevBtn = modal.querySelector("[data-modal-prev]");
  const nextBtn = modal.querySelector("[data-modal-next]");

  let currentIndex = 0;
  let lastTrigger = null;

  function render(index) {
    const count = PROJECTS.length;
    currentIndex = (index + count) % count;
    const item = PROJECTS[currentIndex];
    if (imgEl) {
      imgEl.src = item.image;
      imgEl.alt = `Скриншот мини-приложения «${item.title}»`;
    }
    if (tagEl) tagEl.textContent = item.tag;
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${count}`;
    if (titleEl) titleEl.textContent = item.title;
    if (summaryEl) summaryEl.textContent = item.summary;
    if (detailsEl) detailsEl.textContent = item.details;
    if (stackEl) stackEl.textContent = item.stack;
    if (demoEl) demoEl.href = item.demo;
  }

  function openModal(slug, trigger) {
    const idx = bySlug.get(slug);
    if (idx === undefined) return;
    lastTrigger = trigger || document.activeElement;
    render(idx);
    modal.hidden = false;
    document.body.classList.add("modal-open");
    closeBtn?.focus();
  }

  function closeModal({ restoreFocus = true } = {}) {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (restoreFocus && lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  document.querySelectorAll("[data-open-project]").forEach((el) => {
    el.addEventListener("click", () => {
      openModal(el.getAttribute("data-open-project"), el);
    });
  });

  closeBtn?.addEventListener("click", () => closeModal());
  backdropEl?.addEventListener("click", () => closeModal());
  prevBtn?.addEventListener("click", () => render(currentIndex - 1));
  nextBtn?.addEventListener("click", () => render(currentIndex + 1));

  similarBtn?.addEventListener("click", () => {
    const item = PROJECTS[currentIndex];
    closeModal({ restoreFocus: false });
    const contactSection = document.getElementById("contact");
    const textarea = document.querySelector('#contact-form textarea[name="message"]');
    if (textarea) {
      textarea.value = `Хочу похожее мини-приложение для MAX, как «${item.title}» (${item.tag}). `;
      textarea.focus({ preventScroll: true });
    }
    contactSection?.scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      render(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      render(currentIndex + 1);
    }
  });

  /* Show-more pagination: always show first 6 cards */
  const VISIBLE_COUNT = 6;
  const gridCards = [...document.querySelectorAll(".portfolio-grid .project-card")];
  const moreWrap = document.getElementById("portfolio-more-wrap");
  const moreBtn = document.getElementById("portfolio-more-btn");

  if (moreWrap && moreBtn) {
    const hiddenCards = gridCards.slice(VISIBLE_COUNT);
    gridCards.forEach((card, i) => {
      card.classList.toggle("is-hidden-extra", i >= VISIBLE_COUNT);
    });
    if (hiddenCards.length === 0) {
      moreWrap.hidden = true;
    } else {
      moreBtn.textContent = "Показать ещё";
      moreBtn.addEventListener("click", () => {
        hiddenCards.forEach((card) => card.classList.remove("is-hidden-extra"));
        moreWrap.hidden = true;
        if (typeof window.ym === "function") {
          window.ym(116094063, "reachGoal", "max_portfolio_show_more");
        }
      });
    }
  }
})();
