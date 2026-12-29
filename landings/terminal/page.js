const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

const toggle = document.querySelector(".nav-toggle");
const mobileNav = document.getElementById("mobile-nav");

if (toggle && mobileNav) {
  toggle.addEventListener("click", () => {
    const open = mobileNav.hasAttribute("hidden") === false;
    if (open) {
      mobileNav.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Открыть меню");
    } else {
      mobileNav.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Закрыть меню");
    }
  });

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Открыть меню");
    });
  });
}

const CRM_API = "/api/leads";
const SOURCE = "lp-terminal";

const termBody = document.getElementById("terminal-body");
const termOptions = document.getElementById("terminal-options");
let termDirection = "";
let termPath = [];
let termBranchDone = false;
let termName = "";
let termChannel = "";
let termChannelLabel = "";
let termContact = "";
let termTask = "";
let termCaptcha = null;
let termSubmitting = false;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TERM_CHANNELS = [
  {
    label: "MAX",
    channel: "max",
    ask: "Напишите ник или ID в MAX.",
    placeholder: "max id / @ник",
  },
  {
    label: "Telegram",
    channel: "telegram",
    ask: "Напишите Telegram: @username или ссылку.",
    placeholder: "@username",
  },
  {
    label: "WhatsApp",
    channel: "whatsapp",
    ask: "Напишите номер WhatsApp.",
    placeholder: "+7…",
  },
  {
    label: "Почта",
    channel: "email",
    ask: "Напишите адрес почты.",
    placeholder: "имя@почта.ru",
  },
  {
    label: "Другое",
    channel: "other",
    ask: "Напишите удобный способ связи.",
    placeholder: "телефон / ссылка / мессенджер",
  },
];

/** Диалоговые ветки: после направления — уточнения, потом заявка */
const BRANCHES = {
  "Разработка сайтов": {
    ask: "Сайты — наш конёк. Что ближе к задаче?",
    options: [
      {
        label: "Лендинг под заявки",
        reply: "Лендинг под лиды: оффер, структура, форма, аналитика и скорость. Что уже есть на руках?",
        next: {
          ask: "Выберите, с чего стартуем:",
          options: [
            {
              label: "Есть оффер и тексты",
              reply: "Отлично — соберём структуру и посадим на заявки без лишней воды.",
              next: "lead",
            },
            {
              label: "Нужна упаковка с нуля",
              reply: "Поможем с позиционированием, текстами и блоками — потом сверстаем и подключим заявки.",
              next: "lead",
            },
            {
              label: "Редизайн текущего",
              reply: "Разберём, что мешает конверсии, и пересоберём без потери SEO и форм.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Корпоративный сайт",
        reply: "Многостраничник с услугами, кейсами и понятной навигацией. Что важнее сейчас?",
        next: {
          ask: "Фокус первого этапа:",
          options: [
            {
              label: "Каталог услуг",
              reply: "Соберём витрину услуг так, чтобы менеджеру было что отправлять клиенту.",
              next: "lead",
            },
            {
              label: "Кейсы и доверие",
              reply: "Сделаем блок доказательств: кейсы, отзывы, цифры — без пустого маркетинга.",
              next: "lead",
            },
            {
              label: "Личный кабинет / сервис",
              reply: "Сервисный контур: кабинет, статусы, заявки — обсудим сущности и роли.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Интернет-магазин",
        reply: "Интернет-магазин под продажи: каталог, фильтры, корзина, оплата, доставка и CRM. На какой платформе делаем?",
        next: {
          ask: "Формат запуска интернет-магазина:",
          options: [
            {
              label: "С нуля под ключ",
              reply: "Соберём каталог, корзину, онлайн-оплату, доставку и передачу заказов в CRM.",
              next: "lead",
            },
            {
              label: "На 1С-Битрикс",
              reply: "Запустим или доработаем магазин на 1С-Битрикс с обменом с 1С и Битрикс24.",
              next: "lead",
            },
            {
              label: "Синхронизация с CRM / 1С",
              reply: "Подключим автоматическую передачу заказов, статусов и остатков без дублей.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Интеграция с CRM",
        reply: "Заявки с сайта сразу в CRM — без копипаста. Какая система?",
        next: {
          ask: "CRM для связки:",
          options: [
            {
              label: "Bitrix24",
              reply: "Подключим формы, вебхуки и поля сделки под вашу воронку Bitrix24.",
              next: "lead",
            },
            {
              label: "AmoCRM",
              reply: "Свяжем лендинг/сайт с AmoCRM: лиды, поля, ответственный и статусы.",
              next: "lead",
            },
            {
              label: "Своя / другая CRM",
              reply: "Сделаем через API или вебхуки — под ваш контур, без привязки к одной коробке.",
              next: "lead",
            },
            {
              label: "Пока не выбрали",
              reply: "Подскажем CRM под процесс и сразу заложим интеграцию в смету сайта.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Дизайн и UX",
        reply: "Визуал и сценарий пользователя — чтобы сайт продавал, а не просто «красиво стоял». Что нужно?",
        next: {
          ask: "Что делаем по дизайну:",
          options: [
            {
              label: "Дизайн с нуля",
              reply: "Соберём макеты ключевых экранов и состояние форм/ошибок до вёрстки.",
              next: "lead",
            },
            {
              label: "Аудит текущего UX",
              reply: "Пройдём путь клиента и покажем, где теряются заявки — с приоритетами правок.",
              next: "lead",
            },
            {
              label: "Редизайн блоков",
              reply: "Точечно усилим hero, оффер и форму — быстрый эффект без полного рефакторинга.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Доработка сайта",
        reply: "Чиним и наращиваем то, что уже есть. Что болит сильнее?",
        next: {
          ask: "Тип доработки:",
          options: [
            {
              label: "Скорость и SEO",
              reply: "Ускорим загрузку, поправим разметку и технические мелочи, которые едят позиции.",
              next: "lead",
            },
            {
              label: "Новые страницы / формы",
              reply: "Добавим посадочные и формы под кампании — с аналитикой и CRM.",
              next: "lead",
            },
            {
              label: "Баги и поддержка",
              reply: "Возьмём на сопровождение: фиксы, мелкие задачи, стабильность.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Не уверен — подскажите",
        reply: "Ок, разберём задачу вместе: цель, аудитория и ближайший быстрый результат. Оформим короткую заявку.",
        next: "lead",
      },
    ],
  },

  "Разработка ботов": {
    ask: "Боты отвечают вместо менеджера. В каком канале?",
    options: [
      {
        label: "Telegram",
        reply: "Telegram — быстро и удобно для продаж и сервиса. Какой сценарий?",
        next: {
          ask: "Сценарий бота:",
          options: [
            {
              label: "Продажи и квалификация",
              reply: "Бот спросит нужное, отсеет холодных и передаст тёплых в CRM.",
              next: "lead",
            },
            {
              label: "Запись / бронь",
              reply: "Слоты, подтверждения, напоминания — без ручного календаря.",
              next: "lead",
            },
            {
              label: "Поддержка FAQ",
              reply: "Ответы на частые вопросы + эскалация живому оператору.",
              next: "lead",
            },
            {
              label: "Оплата и чеки",
              reply: "Счёт, реквизиты, загрузка чека и статус — прямо в диалоге.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "WhatsApp",
        reply: "WhatsApp — канал, где клиенты уже сидят. Что автоматизируем?",
        next: {
          ask: "Задача в WhatsApp:",
          options: [
            {
              label: "Воронка продаж",
              reply: "Диалоги, квалификация и передача сделки менеджеру.",
              next: "lead",
            },
            {
              label: "Уведомления клиентам",
              reply: "Статусы заказа, напоминания и сервисные сообщения по сценарию.",
              next: "lead",
            },
            {
              label: "Поддержка",
              reply: "Первая линия в WhatsApp + маршрутизация сложных кейсов.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Мессенджер MAX",
        reply: "MAX подключаем наряду с привычными каналами. Что нужно в первую очередь?",
        next: {
          ask: "Старт в MAX:",
          options: [
            {
              label: "Базовый сценарий",
              reply: "Приветствие, меню, сбор контакта и заявка в CRM.",
              next: "lead",
            },
            {
              label: "Зеркало Telegram-бота",
              reply: "Перенесём логику из Telegram в MAX, чтобы каналы говорили одним языком.",
              next: "lead",
            },
            {
              label: "Уведомления",
              reply: "Сервисные пуши и статусы — без ручной рассылки.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Несколько каналов",
        reply: "Один сценарий — Telegram, WhatsApp и MAX. Что синхронизируем?",
        next: {
          ask: "Общий контур:",
          options: [
            {
              label: "Единая воронка в CRM",
              reply: "Все диалоги стекаются в одну воронку с едиными полями.",
              next: "lead",
            },
            {
              label: "Одинаковые сценарии",
              reply: "Одинаковые шаги в каждом мессенджере — проще поддерживать.",
              next: "lead",
            },
            {
              label: "Сначала один канал",
              reply: "Запустим пилот в одном канале, затем масштабируем.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Интеграция бота с CRM",
        reply: "Бот пишет в CRM сам. Куда складывать сделки?",
        next: {
          ask: "Куда писать лиды:",
          options: [
            { label: "Bitrix24", reply: "Карточка сделки/лида из диалога — в Bitrix24.", next: "lead" },
            { label: "AmoCRM", reply: "Лиды и поля из бота — сразу в AmoCRM.", next: "lead" },
            { label: "Google Sheets / другое", reply: "Сложим в таблицу или ваш API — как удобнее команде.", next: "lead" },
          ],
        },
      },
      {
        label: "Не уверен — подскажите",
        reply: "Опишем сценарий под ваш процесс и подберём канал. Оформим заявку.",
        next: "lead",
      },
    ],
  },

  "Разработка CRM": {
    ask: "CRM — порядок в продажах. С чего начнём?",
    options: [
      {
        label: "Внедрение Bitrix24",
        reply: "Bitrix24 под вашу воронку, а не «как из коробки». Что настроить первым?",
        next: {
          ask: "Приоритет Bitrix24:",
          options: [
            {
              label: "Воронки и стадии",
              reply: "Соберём стадии, обязательные поля и ответственность по этапам.",
              next: "lead",
            },
            {
              label: "Права и роли",
              reply: "Кто что видит и меняет — без хаоса в карточке.",
              next: "lead",
            },
            {
              label: "Интеграции",
              reply: "Сайт, телефония, мессенджеры — в одном контуре.",
              next: "lead",
            },
            {
              label: "Обучение команды",
              reply: "Регламент + короткое обучение, чтобы CRM реально жили.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Внедрение AmoCRM",
        reply: "AmoCRM — быстрый старт продаж. Что важнее?",
        next: {
          ask: "Фокус AmoCRM:",
          options: [
            {
              label: "Воронка и поля",
              reply: "Настроим воронку, поля и триггеры под ваш цикл сделки.",
              next: "lead",
            },
            {
              label: "Интеграции",
              reply: "Сайт, боты, почта — лиды без ручного ввода.",
              next: "lead",
            },
            {
              label: "Миграция данных",
              reply: "Перенесём контакты и сделки аккуратно, без дублей.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Своя CRM",
        reply: "Собственная CRM — когда коробок мало. Что в ядре?",
        next: {
          ask: "Ядро своей CRM:",
          options: [
            {
              label: "Сделки и воронка",
              reply: "Сущности, стадии, роли и интерфейс под ваш процесс.",
              next: "lead",
            },
            {
              label: "Задачи команды",
              reply: "Доска задач рядом со сделками — следующий шаг всегда виден.",
              next: "lead",
            },
            {
              label: "API и интеграции",
              reply: "Открытый API: сайт, боты, 1С, таблицы — без вендорлока.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Доработка текущей CRM",
        reply: "Уже есть CRM — усилим. Что бесит сильнее всего?",
        next: {
          ask: "Что чиним:",
          options: [
            {
              label: "Воронка не живёт",
              reply: "Упростим стадии и поля, чтобы менеджеры реально заполняли.",
              next: "lead",
            },
            {
              label: "Нет интеграций",
              reply: "Подключим сайт и мессенджеры — лиды перестанут теряться.",
              next: "lead",
            },
            {
              label: "Отчёты и контроль",
              reply: "Соберём понятные метрики: конверсия, скорость, загрузка.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Не уверен — подскажите",
        reply: "Сравним Bitrix24, AmoCRM и свой контур под ваш процесс. Оформим заявку.",
        next: "lead",
      },
    ],
  },

  "Автоматизация бизнеса": {
    ask: "Автоматизации убирают рутину. Какой процесс болит?",
    options: [
      {
        label: "Заявки с сайта в CRM",
        reply: "Классика: форма → квалификация → сделка. Куда класть?",
        next: {
          ask: "Куда отправлять заявки:",
          options: [
            { label: "Bitrix24", reply: "Вебхук/API в Bitrix24 с нужными полями.", next: "lead" },
            { label: "AmoCRM", reply: "Лиды в AmoCRM без ручного копирования.", next: "lead" },
            { label: "Таблица / почта", reply: "В Sheets, почту или ваш endpoint — как привычнее.", next: "lead" },
          ],
        },
      },
      {
        label: "n8n-сценарии",
        reply: "n8n — гибкий оркестратор. Что собрать первым?",
        next: {
          ask: "Тип сценария n8n:",
          options: [
            {
              label: "Синхронизации",
              reply: "Данные между сервисами без ручных выгрузок.",
              next: "lead",
            },
            {
              label: "Напоминания и алерты",
              reply: "Пинги менеджерам и клиентам по событиям и дедлайнам.",
              next: "lead",
            },
            {
              label: "Отчёты",
              reply: "Ежедневные/недельные сводки в чат или почту.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Salebot / чат-воронки",
        reply: "Salebot и чат-воронки для прогрева и продаж. Цель?",
        next: {
          ask: "Цель воронки:",
          options: [
            {
              label: "Прогрев лидов",
              reply: "Цепочки сообщений, которые доводят до ответа менеджера.",
              next: "lead",
            },
            {
              label: "Квалификация",
              reply: "Отсекаем нецелевых до звонка — экономия времени отдела.",
              next: "lead",
            },
            {
              label: "Сервисные сценарии",
              reply: "Статусы, опросы, повторные продажи — на автопилоте.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Связка мессенджеров",
        reply: "Telegram, WhatsApp, MAX и CRM в одном потоке. Что связать?",
        next: {
          ask: "Связка:",
          options: [
            {
              label: "Мессенджер → CRM",
              reply: "Диалог становится сделкой с историей переписки.",
              next: "lead",
            },
            {
              label: "CRM → уведомления",
              reply: "Смена стадии шлёт клиенту и менеджеру нужное сообщение.",
              next: "lead",
            },
            {
              label: "Полный контур",
              reply: "Вход, квалификация, сделка, напоминания — без ручных дыр.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Не уверен — подскажите",
        reply: "Нарисуем карту процессов и выберем, что автоматизировать первым. Оформим заявку.",
        next: "lead",
      },
    ],
  },

  "Поддержка 24/7": {
    ask: "После запуска процессы нужно держать живыми. Что взять на сопровождение?",
    options: [
      {
        label: "Мониторинг ботов",
        reply: "Следим за сбоями сценариев и вебхуков. Какой канал критичен?",
        next: {
          ask: "Критичный канал:",
          options: [
            { label: "Telegram", reply: "Алерты и быстрые фиксы по Telegram-боту.", next: "lead" },
            { label: "WhatsApp", reply: "Контроль WhatsApp-сценариев и доставки.", next: "lead" },
            { label: "Несколько каналов", reply: "Единый мониторинг по всем ботам.", next: "lead" },
          ],
        },
      },
      {
        label: "Фиксы и доработки",
        reply: "Мелкие задачи без нового проекта с нуля. Что чаще нужно?",
        next: {
          ask: "Формат работ:",
          options: [
            {
              label: "Срочные фиксы",
              reply: "Приоритет инцидентам — чиним, когда ломается в бою.",
              next: "lead",
            },
            {
              label: "Пакет часов / месяц",
              reply: "Резерв часов на доработки: поля, тексты, мелкие сценарии.",
              next: "lead",
            },
            {
              label: "Разовый аудит",
              reply: "Проверим контур, найдём слабые места и дадим план.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Сопровождение CRM",
        reply: "CRM живёт, только если её ведут. Что поддержать?",
        next: {
          ask: "По CRM:",
          options: [
            {
              label: "Воронки и поля",
              reply: "Подстроим стадии под изменения продаж.",
              next: "lead",
            },
            {
              label: "Интеграции",
              reply: "Следим, чтобы сайт и боты стабильно писали в CRM.",
              next: "lead",
            },
            {
              label: "Обучение новых",
              reply: "Короткий онбординг для новых менеджеров.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Автоматизации n8n",
        reply: "Сценарии n8n тоже падают в самый неудобный момент. Что нужно?",
        next: {
          ask: "По автоматизациям:",
          options: [
            {
              label: "Мониторинг и алерты",
              reply: "Уведомим, если сценарий упал — и поднимем.",
              next: "lead",
            },
            {
              label: "Доработка сценариев",
              reply: "Новые ветки, поля, сервисы — без простоя.",
              next: "lead",
            },
            {
              label: "Документация",
              reply: "Опишем, как устроен контур — чтобы команда не гадала.",
              next: "lead",
            },
          ],
        },
      },
      {
        label: "Не уверен — подскажите",
        reply: "Разберём, что уже в проде, и предложим пакет сопровождения. Оформим заявку.",
        next: "lead",
      },
    ],
  },
};

const termGreeting = document.getElementById("terminal-greeting");
if (termGreeting && termOptions) {
  const full = termGreeting.textContent;
  if (reduceMotion) {
    termOptions.hidden = false;
  } else {
    termGreeting.textContent = "";
    let i = 0;
    const step = 4;
    const typer = window.setInterval(() => {
      i = Math.min(i + step, full.length);
      termGreeting.textContent = full.slice(0, i);
      if (i >= full.length) {
        window.clearInterval(typer);
        termOptions.hidden = false;
      }
    }, 10);
  }
}

const UNITS = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];

function termNewCaptcha() {
  const op = Math.random() < 0.5 ? "+" : "−";
  const digit = 1 + Math.floor(Math.random() * 9);
  const wordNum = 1 + Math.floor(Math.random() * (op === "−" ? digit : 9));
  termCaptcha = {
    answer: op === "+" ? digit + wordNum : digit - wordNum,
    text: `${digit} ${op} ${UNITS[wordNum]}`,
  };
}

function termCaptchaPrompt() {
  termPrompt(
    `<span class="prompt">$</span> <span class="captcha-q">${termCaptcha.text} = ?</span> <input class="terminal-input" type="number" min="0" placeholder="ответ" autocomplete="off" />`
  );
}

function termMsg(cls, meta, text) {
  const div = document.createElement("div");
  div.className = `msg ${cls}`;
  if (meta) {
    const m = document.createElement("span");
    m.className = "msg-meta";
    m.textContent = meta;
    div.appendChild(m);
  }
  div.appendChild(document.createTextNode(text));
  termBody.appendChild(div);
  div.scrollIntoView({ block: "nearest" });
  return div;
}

function termTypeMsg(cls, meta, text, done) {
  const div = document.createElement("div");
  div.className = `msg ${cls}`;
  if (meta) {
    const m = document.createElement("span");
    m.className = "msg-meta";
    m.textContent = meta;
    div.appendChild(m);
  }
  const t = document.createElement("span");
  div.appendChild(t);
  termBody.appendChild(div);
  div.scrollIntoView({ block: "nearest" });

  if (reduceMotion) {
    t.textContent = text;
    if (done) done();
    return div;
  }

  let i = 0;
  const step = 3;
  const typer = setInterval(() => {
    i = Math.min(i + step, text.length);
    t.textContent = text.slice(0, i);
    if (i % 12 === 0 || i >= text.length) div.scrollIntoView({ block: "nearest" });
    if (i >= text.length) {
      clearInterval(typer);
      if (done) done();
    }
  }, 12);
  return div;
}

function termPrompt(html) {
  const old = document.getElementById("terminal-line");
  if (old) old.remove();
  const el = document.createElement("div");
  el.id = "terminal-line";
  el.className = "terminal-line";
  el.innerHTML = html;
  const input = el.querySelector("input");
  if (input && input.classList.contains("terminal-input")) {
    const sendBtn = document.createElement("button");
    sendBtn.type = "button";
    sendBtn.className = "terminal-send-btn";
    sendBtn.textContent = "Отправить";
    sendBtn.addEventListener("click", () => {
      if (typeof window.__ftHandleTermSubmit === "function") {
        window.__ftHandleTermSubmit(input);
      }
    });
    el.appendChild(sendBtn);
  }
  termBody.appendChild(el);
  if (input) input.focus();
  el.scrollIntoView({ block: "nearest" });
}

function termClearLine() {
  document.getElementById("terminal-line")?.remove();
}

function removeBranchOptions() {
  document.getElementById("terminal-branch-options")?.remove();
}

function pathSummary() {
  return [termDirection, ...termPath].filter(Boolean).join(" → ");
}

function askForName() {
  termBranchDone = true;
  termTypeMsg(
    "msg-out",
    "flowteam",
    `Зафиксировали: ${pathSummary()}. Как вас зовут?`,
    () =>
      termPrompt(
        '<span class="prompt">$</span> <input class="terminal-input" type="text" placeholder="имя" autocomplete="off" />'
      )
  );
}

function showBranchNode(node) {
  removeBranchOptions();
  termClearLine();
  const wrap = document.createElement("div");
  wrap.className = "terminal-options";
  wrap.id = "terminal-branch-options";

  node.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "terminal-option";
    btn.textContent = opt.label;
    btn.addEventListener("click", () => {
      wrap.remove();
      termPath.push(opt.label);
      termMsg("msg-in", "вы", opt.label);
      termTypeMsg("msg-out", "flowteam", opt.reply, () => {
        if (opt.next === "lead") {
          askForName();
        } else if (opt.next && opt.next.options) {
          termTypeMsg("msg-out", "flowteam", opt.next.ask, () => showBranchNode(opt.next));
        } else {
          askForName();
        }
      });
    });
    wrap.appendChild(btn);
  });

  termBody.appendChild(wrap);
  wrap.scrollIntoView({ block: "nearest" });
}

function startDirectionBranch(choice) {
  const branch = BRANCHES[choice];
  if (!branch) {
    termBranchDone = true;
    termTypeMsg(
      "msg-out",
      "flowteam",
      `Отлично — ${choice}. Как вас зовут?`,
      () =>
        termPrompt(
          '<span class="prompt">$</span> <input class="terminal-input" type="text" placeholder="имя" autocomplete="off" />'
        )
    );
    return;
  }
  termTypeMsg("msg-out", "flowteam", branch.ask, () => showBranchNode(branch));
}

function parseContact(raw) {
  const c = { email: "", phone: "", telegram: "", max_id: "", whatsapp: "" };
  const s = raw.trim();
  const email = s.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
  if (email) c.email = email[0];
  const tg = s.match(/(?:t\.me\/|@)([\w]{4,})/i);
  if (tg) c.telegram = tg[1];
  const phone = s.match(/\+?\d[\d\s\-()]{6,}\d/);
  if (phone) c.phone = phone[0].replace(/[^\d+]/g, "");
  if (/\bmax\b/i.test(s)) c.max_id = c.phone || c.telegram || s;
  if (/\bwa\b|whatsapp/i.test(s)) c.whatsapp = c.phone || s;
  return c;
}

function termShowChannelOptions() {
  document.getElementById("terminal-channel-options")?.remove();
  termClearLine();
  const wrap = document.createElement("div");
  wrap.className = "terminal-options";
  wrap.id = "terminal-channel-options";
  TERM_CHANNELS.forEach((ch) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "terminal-option";
    btn.dataset.channel = ch.channel;
    btn.textContent = ch.label;
    btn.addEventListener("click", () => {
      wrap.remove();
      termChannel = ch.channel;
      termChannelLabel = ch.label;
      termMsg("msg-in", "вы", ch.label);
      termTypeMsg("msg-out", "flowteam", ch.ask, () =>
        termPrompt(
          `<span class="prompt">$</span> <input class="terminal-input" type="text" placeholder="${ch.placeholder}" autocomplete="off" />`
        )
      );
    });
    wrap.appendChild(btn);
  });
  termBody.appendChild(wrap);
  wrap.scrollIntoView({ block: "nearest" });
}

function buildTermContactFields() {
  const c = {
    name: termName,
    email: "",
    phone: "",
    telegram: "",
    max_id: "",
    whatsapp: "",
  };
  const v = termContact.trim();
  switch (termChannel) {
    case "telegram": {
      const tg = v.match(/t\.me\/([\w]{4,})/i) || v.match(/@?([\w]{4,})/);
      c.telegram = tg ? tg[1] : v.replace(/^@/, "");
      break;
    }
    case "whatsapp": {
      const digits = v.replace(/[^\d+]/g, "");
      c.whatsapp = digits.length >= 7 ? digits : v;
      c.phone = c.whatsapp;
      break;
    }
    case "max":
      c.max_id = v.replace(/^@/, "");
      break;
    case "email":
      c.email = v;
      break;
    default: {
      const parsed = parseContact(v);
      Object.assign(c, parsed, { name: termName });
      break;
    }
  }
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

async function submitTermLead() {
  const contact = buildTermContactFields();
  const channelNote = termChannelLabel || termChannel || "не указан";
  const path = pathSummary();
  const description = `Источник: ${SOURCE}\nПуть: ${path}\nИмя: ${termName}\nКанал: ${channelNote}\nКонтакт: ${termContact}\n\n${termTask}`;
  const payload = {
    title: `Терминал: ${termName} — ${termDirection}`,
    description,
    contact,
  };
  const r = await fetch(CRM_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const created = await r.json();
  await attachTaskComment(created?.lead?.id, description);
}

if (termBody && termOptions) {
  termOptions.querySelectorAll(".terminal-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.choice;
      termOptions.remove();
      termDirection = choice;
      termPath = [];
      termBranchDone = false;
      termMsg("msg-in", "вы", choice);
      startDirectionBranch(choice);
    });
  });

  const handleTermSubmit = (inputEl) => {
    const value = (inputEl?.value || "").trim();
    if (!value || termSubmitting) return;
    if (!termBranchDone) return;

    if (!termName) {
      termName = value;
      termMsg("msg-in", "вы", value);
      termTypeMsg(
        "msg-out",
        "flowteam",
        `Приятно познакомиться, ${termName}. Куда ответить? Выберите канал ниже — затем напишите контакт.`,
        () => termShowChannelOptions()
      );
    } else if (!termChannel) {
      return;
    } else if (!termContact) {
      termContact = value;
      termMsg("msg-in", "вы", value);
      const hint = pathSummary();
      termTypeMsg(
        "msg-out",
        "flowteam",
        `Коротко уточните задачу${hint ? ` (уже выбрали: ${hint})` : ""} — детали или пожелания.`,
        () =>
          termPrompt(
            '<span class="prompt">$</span> <input class="terminal-input" type="text" placeholder="задача в паре слов" autocomplete="off" />'
          )
      );
    } else if (!termTask) {
      termTask = value;
      termMsg("msg-in", "вы", value);
      termTypeMsg(
        "msg-out",
        "flowteam",
        "Мне нужно удостовериться, что вы не бот. Решите простой пример:",
        () => {
          termNewCaptcha();
          termCaptchaPrompt();
        }
      );
    } else {
      const answer = Number.parseInt(value, 10);
      if (!Number.isNaN(answer) && termCaptcha && answer === termCaptcha.answer) {
        termMsg("msg-in", "вы", value);
        termSubmitting = true;
        termClearLine();
        termTypeMsg("msg-out", "flowteam", "Отправляем заявку…", async () => {
          try {
            await submitTermLead();
            termTypeMsg(
              "msg-out",
              "flowteam",
              `Готово, ${termName}! Ответим в ${termChannelLabel || "указанный канал"} (${termContact}) в течение дня.`,
              () =>
                termPrompt(
                  '<span class="cursor-line"><span class="prompt">$</span> заявка принята · ждите ответа</span>'
                )
            );
          } catch (err) {
            termSubmitting = false;
            termTypeMsg(
              "msg-error",
              null,
              "Не удалось отправить. Попробуйте ещё раз или напишите hello@flowteam.ru.",
              () => {
                termNewCaptcha();
                termCaptchaPrompt();
              }
            );
          }
        });
      } else {
        termTypeMsg("msg-error", null, "Неверный ответ. Ещё раз:", () => {
          termNewCaptcha();
          termCaptchaPrompt();
        });
      }
    }
  };
  window.__ftHandleTermSubmit = handleTermSubmit;

  termBody.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.classList.contains("terminal-input")) return;
    e.preventDefault();
    handleTermSubmit(e.target);
  });
}

(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.body.classList.add("is-term-booting");

  const loader = document.createElement("div");
  loader.className = "term-loader";
  loader.setAttribute("aria-hidden", "true");
  loader.innerHTML =
    '<div class="term-loader__box">' +
    '<div class="term-loader__head"><span>flowteam · terminal</span><span>v2.4</span></div>' +
    '<div class="term-loader__cmd"><span class="prompt">$</span>boot flowteam-terminal</div>' +
    '<div class="term-loader__bar"><div class="term-loader__fill"></div></div>' +
    '<div class="term-loader__ascii"><span class="term-loader__status">loading modules…</span><span class="term-loader__pct">0%</span></div>' +
    "</div>";
  document.body.appendChild(loader);

  const fill = loader.querySelector(".term-loader__fill");
  const pct = loader.querySelector(".term-loader__pct");
  const status = loader.querySelector(".term-loader__status");
  const duration = 900;
  const start = performance.now();

  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = Math.round(eased * 100);
    if (fill) fill.style.width = `${value}%`;
    if (pct) pct.textContent = `${value}%`;
    if (status) {
      if (value < 35) status.textContent = "loading modules…";
      else if (value < 75) status.textContent = "connecting channels…";
      else if (value < 100) status.textContent = "initializing dialog…";
      else status.textContent = "ready";
    }
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      setTimeout(() => {
        loader.classList.add("is-done");
        document.body.classList.remove("is-term-booting");
        setTimeout(() => loader.remove(), 460);
      }, 120);
    }
  }

  requestAnimationFrame(frame);
})();
