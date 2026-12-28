#!/usr/bin/env python3
"""Генератор узких SEO-посадочных под ниши для bots.flowteam24.ru + обновление sitemap.xml и index.html."""
import datetime
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
BASE_URL = "https://bots.flowteam24.ru"
TODAY = datetime.date.today().isoformat()

METRIKA_HTML = """    <!-- Yandex.Metrika counter -->
    <script type="text/javascript">
      (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
      })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=116094063', 'ym');

      ym(116094063, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
    </script>
    <noscript><div><img src="https://mc.yandex.ru/watch/116094063" style="position:absolute; left:-9999px;" alt="" /></div></noscript>
    <!-- /Yandex.Metrika counter -->"""

NICHES = [
    {
        "slug": "bot-dlya-zapisi",
        "eyebrow": "запись клиентов",
        "title": "Telegram-бот для записи клиентов: салоны красоты, барбершопы, клиники",
        "page_title": "Telegram-бот для записи клиентов под ключ — от 3 000 ₽ | FlowTeam",
        "meta_desc": "Разработка Telegram-бота для онлайн-записи клиентов: выбор услуги, мастера и свободных слотов, напоминания, отмена и интеграция с CRM. Запуск от 3 000 ₽.",
        "lead": "Клиенты записываются за 30 секунд прямо в Telegram: выбирают услугу, мастера, дату и получают автонапоминание перед визитом.",
        "price": "от 3 000 ₽",
        "timeline": "от 3 дней",
        "features": [
            ("Выбор услуги и мастера", "Удобное меню с ценами, длительностью и актуальным расписанием без переписки с администратором."),
            ("Напоминания о визите", "Автоматические сообщения за 24 часа и 2 часа — снижают число неявок и отмен в последний момент."),
            ("Связка с CRM и календарём", "Синхронизация записей с Google Calendar, YCLIENTS, Bitrix24, AmoCRM или Google Sheets."),
            ("Повторные продажи", "Мягкие напоминания вернуться через 3–4 недели, акции для постоянных клиентов и сбор отзывов."),
        ],
        "who": "Салоны красоты, барбершопы, стоматологии и клиники, фитнес-тренеры, автосервисы, фотостудии и частные мастера.",
        "faq": [
            ("Сколько стоит бот для записи клиентов?", "Базовый сценарий записи в Telegram с уведомлением администратору — от 3 000 ₽. С интеграцией календаря, CRM и напоминаниями рассчитываем после короткого брифа."),
            ("Можно ли подключить оплату предоплаты?", "Да, подключаем ЮKassa, CloudPayments или Робокассу для фиксации брони и снижения неявок."),
            ("Как клиент отменяет или переносит запись?", "Прямо в боте одной кнопкой — слот сразу освобождается в расписании, а администратор получает уведомление."),
        ],
    },
    {
        "slug": "bot-s-oplatoy-yookassa",
        "eyebrow": "онлайн-оплата",
        "title": "Разработка Telegram-бота с оплатой ЮKassa и чеками 54-ФЗ",
        "page_title": "Telegram-бот с оплатой ЮKassa и чеками 54-ФЗ — от 3 000 ₽ | FlowTeam",
        "meta_desc": "Создание Telegram-бота с приёмом оплаты через ЮKassa: карты, СБП, рекуррентные подписки, фискальные чеки 54-ФЗ и автовыдача доступа. От 3 000 ₽.",
        "lead": "Принимайте оплату картами и через СБП внутри Telegram без перевода клиента на сторонние сайты — с автоматической выдачей товара или доступа.",
        "price": "от 3 000 ₽",
        "timeline": "от 3 дней",
        "features": [
            ("ЮKassa, СБП и карты", "Платёжная ссылка или встроенная оплата в Telegram, обработка вебхуков и проверка статуса платежа."),
            ("Чеки 54-ФЗ", "Передача номенклатуры, цены и НДС в онлайн-кассу, чтобы платежи оставались полностью законными."),
            ("Автовыдача после оплаты", "Доступ в закрытый канал/чат, отправка файла, билета, промокода или создание заказа в CRM сразу после чека."),
            ("Подписки и продление", "Учёт срока доступа, напоминания об окончании и автоматическое исключение при неоплате."),
        ],
        "who": "Онлайн-школы, платные Telegram-каналы, цифровые продукты, клубы по подписке, локальные сервисы и доставка.",
        "faq": [
            ("Какие платёжные системы поддерживаете?", "Работаем с ЮKassa, CloudPayments, Т-Банк (Тинькофф), Робокассой и СБП — подберём под вашу юрисдикцию и чеки."),
            ("Сколько стоит бот с оплатой?", "Подключение базового сценария продажи и оплаты — от 3 000 ₽. Подписки, личные кабинеты и интеграция с CRM оцениваются отдельно."),
            ("Нужен ли отдельный сервер?", "Мы можем развернуть бота на вашем сервере или на нашей инфраструктуре с круглосуточным мониторингом 24/7."),
        ],
    },
    {
        "slug": "bot-dlya-dostavki",
        "eyebrow": "общепит и доставка",
        "title": "Telegram-бот для доставки еды, кафе и ресторанов",
        "page_title": "Telegram-бот для доставки еды и кафе под ключ — от 3 000 ₽ | FlowTeam",
        "meta_desc": "Разработка Telegram-бота для доставки еды и ресторанов: каталог блюд, корзина, выбор адреса, оплата и статусы заказа. Без комиссий агрегаторов. От 3 000 ₽.",
        "lead": "Запускайте собственный канал заказов в Telegram без 30% комиссий агрегаторов: меню с фото, корзина, оплата и статусы доставки.",
        "price": "от 3 000 ₽",
        "timeline": "от 5 дней",
        "features": [
            ("Каталог и корзина", "Категории, модификаторы (соус, размер, добавки), акции, промокоды и расчёт стоимости доставки."),
            ("Заказ в чат кухни или POS", "Мгновенная отправка заказа администратору, курьерам или интеграция с учётной системой / CRM."),
            ("Статусы заказа клиенту", "«Принят → Готовится → Передан курьеру → Доставлен» — клиент не дёргает поддержку вопросами."),
            ("Повторный заказ в 2 клика", "История заказов и рассылки по базе клиентов, которые уже покупали у вас."),
        ],
        "who": "Кафе, суши-бары, пиццерии, пекарни, кофейни, кондитерские и локальные магазины с доставкой.",
        "faq": [
            ("Зачем бот, если есть агрегаторы доставки?", "Своя база клиентов и повторные заказы без высокой комиссии с каждого чека."),
            ("Можно ли обновлять меню без программиста?", "Да, подключаем таблицу Google Sheets или простую веб-админку для цен, фото и стоп-листа."),
            ("Сколько стоит запуск бота для доставки?", "От 3 000 ₽ за базовый заказ в чат, сложные сценарии с корзиной, оплатой и Mini App рассчитываем после обсуждения меню."),
        ],
    },
    {
        "slug": "bot-dlya-bitrix24-amocrm",
        "eyebrow": "интеграция с crm",
        "title": "Интеграция Telegram-бота с Bitrix24 и AmoCRM",
        "page_title": "Интеграция Telegram-бота с Bitrix24 и AmoCRM — от 3 000 ₽ | FlowTeam",
        "meta_desc": "Свяжем Telegram-бота с Bitrix24 и AmoCRM: автоматическое создание сделок, квалификация заявок, уведомления менеджерам и передача контактов. От 3 000 ₽.",
        "lead": "Каждая заявка из Telegram автоматически попадает в нужную воронку Bitrix24 или AmoCRM с заполненными полями, тегами и ответственным менеджером.",
        "price": "от 3 000 ₽",
        "timeline": "от 3 дней",
        "features": [
            ("Создание сделок и контактов", "Проверка на дубли, заполнение пользовательских полей, источник UTM и прикрепление анкеты к карточке."),
            ("Квалификация до менеджера", "Бот задаёт 3–5 вопросов по бюджету, срокам и задаче, чтобы отдел продаж общался только с целевыми лидами."),
            ("Уведомления о статусах", "При смене этапа сделки в CRM клиент автоматически получает сообщение в Telegram."),
            ("Вебхуки и n8n", "Надёжная шина через API или n8n с логированием ошибок, чтобы ни одна заявка не потерялась."),
        ],
        "who": "B2B-компании, агентства, застройщики, клиники, онлайн-школы и любые отделы продаж на Bitrix24 или AmoCRM.",
        "faq": [
            ("Подходит ли для коробочного и облачного Bitrix24?", "Да, работаем с обоими вариантами, а также с AmoCRM и собственными CRM через REST API."),
            ("Сколько стоит связать бота с CRM?", "Простая передача заявок через вебхук — от 3 000 ₽. Двусторонняя синхронизация статусов и квалификация рассчитываются индивидуально."),
            ("Что если CRM временно недоступна?", "Закладываем очередь повторных попыток и резервное уведомление на почту или в служебный Telegram-чат."),
        ],
    },
    {
        "slug": "bot-bronirovaniya",
        "eyebrow": "бронирование и аренда",
        "title": "Telegram-бот для бронирования: отели, зоогостиницы, студии, аренда",
        "page_title": "Telegram-бот для бронирования (отели, аренда, студии) — от 3 000 ₽ | FlowTeam",
        "meta_desc": "Разработка Telegram-бота для бронирования номеров, студий, залов и услуг: календарь дат, расчёт цены, загрузка документов и подтверждение. От 3 000 ₽.",
        "lead": "Полный цикл бронирования в Telegram: даты, подбор свободных вариантов, автоматический расчёт цены, предоплата и подтверждение владельцем в один клик.",
        "price": "от 3 000 ₽",
        "timeline": "от 5 дней",
        "case_link": ("Реальный кейс: Telegram-бот бронирования зоогостиницы «Добролап»", "https://flowteam24.ru/cases/dobrolap-telegram-booking-bot/"),
        "features": [
            ("Календарь и свободные слоты", "Проверка занятости по датам и времени, исключение накладок и двойного бронирования."),
            ("Динамический расчёт цены", "Учёт тарифа, сезона, количества гостей/питомцев, скидок и дополнительных услуг по вашим правилам."),
            ("Документы и предоплата", "Приём фото документов, выставление реквизитов или ссылки на оплату и проверка чека."),
            ("Подтверждение владельцем", "Руководитель одобряет, уточняет или предлагает другой вариант прямо в Telegram — без отдельной админки."),
        ],
        "who": "Гостиницы, базы отдыха, зоогостиницы, фотостудии, переговорные, бани, прокат авто и оборудования.",
        "faq": [
            ("Есть ли у вас готовый пример такого бота?", "Да — посмотрите кейс зоогостиницы «Добролап» на flowteam24.ru/cases/dobrolap-telegram-booking-bot/: там анкета нескольких питомцев, календарь Google Sheets и подтверждение владельцем."),
            ("Можно ли считать цену по сложным правилам?", "Да, переносим прайс-лист и формулы скидок из ваших таблиц или БД прямо в логику бота."),
            ("Сколько стоит разработка бота бронирования?", "Базовый сценарий заявки на даты — от 3 000 ₽. Полный цикл с календарём, оплатой и админ-подтверждением оцениваем после изучения правил тарификации."),
        ],
    },
]


def render_niche_page(n: dict, all_niches: list[dict]) -> str:
    slug = n["slug"]
    url = f"{BASE_URL}/{slug}/"
    page_title = html.escape(n["page_title"])
    meta_desc = html.escape(n["meta_desc"])
    title = html.escape(n["title"])
    eyebrow = html.escape(n["eyebrow"])
    lead = html.escape(n["lead"])
    price = html.escape(n["price"])
    timeline = html.escape(n["timeline"])
    who = html.escape(n["who"])

    features_html = "\n".join(
        f"""          <div class="feature-card">
            <h3>{html.escape(ft)}</h3>
            <p>{html.escape(fd)}</p>
          </div>"""
        for ft, fd in n["features"]
    )
    faq_html = "\n".join(
        f"""          <details class="faq-item">
            <summary>{html.escape(q)}</summary>
            <div class="faq-answer"><p>{html.escape(a)}</p></div>
          </details>"""
        for q, a in n["faq"]
    )
    other_links = "\n".join(
        f"""          <a class="feature-card" href="/{o['slug']}/" style="text-decoration:none;color:inherit;">
            <h3>{html.escape(o['title'])}</h3>
            <p>{html.escape(o['price'])} · {html.escape(o['timeline'])} →</p>
          </a>"""
        for o in all_niches
        if o["slug"] != slug
    )
    case_html = ""
    if n.get("case_link"):
        cl_text, cl_url = n["case_link"]
        case_html = f"""        <p style="margin-top:20px;"><a href="{html.escape(cl_url, quote=True)}" style="color:#f0e14a;text-decoration:underline;">{html.escape(cl_text)} →</a></p>"""

    ld_service = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": n["title"],
        "description": n["meta_desc"],
        "provider": {"@type": "Organization", "name": "FlowTeam", "url": "https://flowteam24.ru/"},
        "areaServed": "RU",
        "offers": {
            "@type": "Offer",
            "priceCurrency": "RUB",
            "price": "3000",
            "description": f"{n['price']}, срок {n['timeline']}",
        },
        "url": url,
    }
    ld_faq = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in n["faq"]
        ],
    }
    ld_bc = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "FlowTeam", "item": "https://flowteam24.ru/"},
            {"@type": "ListItem", "position": 2, "name": "Разработка ботов", "item": f"{BASE_URL}/"},
            {"@type": "ListItem", "position": 3, "name": n["title"], "item": url},
        ],
    }

    return f"""<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{page_title}</title>
    <meta name="description" content="{meta_desc}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{url}" />
    <link rel="icon" href="https://flowteam24.ru/favicon.ico" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="ru_RU" />
    <meta property="og:site_name" content="FlowTeam" />
    <meta property="og:url" content="{url}" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{meta_desc}" />
    <meta property="og:image" content="https://flowteam24.ru/assets/og-image.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{title}" />
    <meta name="twitter:description" content="{meta_desc}" />
    <meta name="twitter:image" content="https://flowteam24.ru/assets/og-image.png" />
    <link rel="stylesheet" href="/theme.css?v=12" />
    <script type="application/ld+json">
{json.dumps(ld_service, ensure_ascii=False, indent=2)}
    </script>
    <script type="application/ld+json">
{json.dumps(ld_faq, ensure_ascii=False, indent=2)}
    </script>
    <script type="application/ld+json">
{json.dumps(ld_bc, ensure_ascii=False, indent=2)}
    </script>
{METRIKA_HTML}
  </head>
  <body>
    <div class="grid-bg" aria-hidden="true"></div>
    <header class="site-header">
      <a class="logo" href="https://flowteam24.ru/" aria-label="FlowTeam">
        <span class="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect width="28" height="28" fill="#fff" />
            <path fill="#0a0a0a" d="M7 6.5h14v3H10.5v3H19v3h-8.5v6H7v-15z" />
          </svg>
        </span>
        <span class="logo-text">FlowTeam</span>
      </a>
      <nav class="nav-desktop" aria-label="Навигация">
        <a href="/">Все боты</a>
        <a href="#features">Возможности</a>
        <a href="#faq">Вопросы</a>
        <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
        <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
        <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
        <a href="https://auto.flowteam24.ru/">Автоматизация бизнеса</a>
        <a href="https://news.flowteam24.ru/">Новости</a>
      </nav>
      <a class="header-cta" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
      <button class="nav-toggle" type="button" aria-label="Открыть меню" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </header>
    <div class="mobile-nav" id="mobile-nav" hidden>
      <a href="/">Все боты</a>
      <a href="#features">Возможности</a>
      <a href="#faq">Вопросы</a>
      <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
      <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
      <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
      <a href="https://auto.flowteam24.ru/">Автоматизация бизнеса</a>
      <a href="https://news.flowteam24.ru/">Новости</a>
      <a class="mobile-nav-cta" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
    </div>

    <main id="top">
      <section class="hero wrap">
        <p class="eyebrow"><a href="/" style="color:inherit;text-decoration:none;">Разработка ботов</a> · {eyebrow}</p>
        <h1 class="hero-title">{title}</h1>
        <p class="hero-lead">{lead}</p>
        <p class="hero-price">Стоимость: <strong>{price}</strong> · Срок запуска: <strong>{timeline}</strong></p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
          <a class="btn btn-ghost" href="/">Все решения по ботам</a>
        </div>
{case_html}
      </section>

      <section class="section wrap" id="features">
        <p class="eyebrow">возможности</p>
        <h2 class="section-title">Что входит в разработку</h2>
        <div class="feature-grid" style="margin-top:24px;">
{features_html}
        </div>
        <p style="margin-top:24px;color:rgba(255,255,255,0.72);font-size:15px;"><strong>Кому подходит:</strong> {who}</p>
      </section>

      <section class="section wrap faq-section" id="faq">
        <p class="eyebrow">faq</p>
        <h2 class="section-title">Частые вопросы</h2>
        <div class="faq-list">
{faq_html}
        </div>
      </section>

      <section class="section wrap">
        <p class="eyebrow">другие решения</p>
        <h2 class="section-title">Похожие сценарии ботов</h2>
        <div class="feature-grid" style="margin-top:24px;">
{other_links}
        </div>
      </section>
    </main>

    <footer class="site-footer" style="text-align:center;padding:32px 24px 48px;border-top:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.52);font-size:13px;">
      © 2026 FlowTeam · <a href="https://flowteam24.ru/" style="color:inherit;">Главная</a> · <a href="/" style="color:inherit;">Боты</a> · <a href="https://flowteam24.ru/cases/" style="color:inherit;">Кейсы</a> · <a href="https://terminal.flowteam24.ru/" style="color:#f0e14a;">Сформировать проект</a>
    </footer>
    <script src="/lp.js?v=13" defer></script>
  </body>
</html>
"""


def update_bots_index() -> None:
    p = ROOT / "index.html"
    s = p.read_text(encoding="utf-8")
    cards = "\n".join(
        f"""          <a class="feature-card" href="/{n['slug']}/" style="text-decoration:none;color:inherit;">
            <h3>{html.escape(n['title'])}</h3>
            <p>{html.escape(n['price'])} · {html.escape(n['timeline'])} →</p>
          </a>"""
        for n in NICHES
    )
    section = f"""      <section class="section wrap" id="niches">
        <p class="eyebrow">готовые сценарии</p>
        <h2 class="section-title">Популярные боты под ниши</h2>
        <div class="feature-grid" style="margin-top:24px;">
{cards}
        </div>
      </section>

"""
    if 'id="niches"' in s:
        s = re.sub(r'      <section class="section wrap" id="niches">.*?</section>\n\n', section, s, count=1, flags=re.S)
    else:
        marker = '      <section class="section wrap faq-section" id="faq">'
        if marker not in s:
            raise RuntimeError("Could not find #faq marker in landings/bots/index.html")
        s = s.replace(marker, section + marker, 1)
    p.write_text(s, encoding="utf-8")


def update_sitemap() -> None:
    items = [
        f"""  <url>
    <loc>{BASE_URL}/</loc>
    <lastmod>{TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>"""
    ]
    for n in NICHES:
        items.append(
            f"""  <url>
    <loc>{BASE_URL}/{n['slug']}/</loc>
    <lastmod>{TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>"""
        )
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(items) + "\n</urlset>\n"
    (ROOT / "sitemap.xml").write_text(xml, encoding="utf-8")


def main() -> None:
    for n in NICHES:
        d = ROOT / n["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(render_niche_page(n, NICHES), encoding="utf-8")
        print("GENERATED", d / "index.html")
    update_bots_index()
    update_sitemap()
    print(f"Updated bots index.html (#niches) and sitemap.xml ({len(NICHES) + 1} URLs)")


if __name__ == "__main__":
    main()
