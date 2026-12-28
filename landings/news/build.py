#!/usr/bin/env python3
"""Генератор SEO-страниц новостей, SSR-ленты index.html, sitemap.xml, news-sitemap.xml и rss.xml."""
import datetime
import email.utils
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
BASE_URL = "https://news.flowteam24.ru"
INDEXNOW_KEY = "flowteamnewsindexnow20261227"
MONTHS_RU = [
    "", "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря",
]


def format_date_ru(iso: str) -> str:
    try:
        d = datetime.date.fromisoformat(iso)
        return f"{d.day} {MONTHS_RU[d.month]} {d.year}"
    except Exception:
        return iso


def rfc822_date(iso: str) -> str:
    try:
        d = datetime.date.fromisoformat(iso)
        dt = datetime.datetime(d.year, d.month, d.day, 12, 0, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=3)))
        return email.utils.format_datetime(dt)
    except Exception:
        return email.utils.format_datetime(datetime.datetime.now(datetime.timezone.utc))


def safe_slug(raw: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-")
    return slug or "article"


def trim_meta(text: str, max_len: int = 158) -> str:
    clean = re.sub(r"\s+", " ", text or "").strip()
    if len(clean) <= max_len:
        return clean
    cut = clean[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,.;:–—")
    return cut + "…"


def make_page_title(raw_title: str, max_len: int = 70) -> str:
    suffix = " | FlowTeam"
    full = f"{raw_title}{suffix}"
    if len(full) <= max_len:
        return full
    if len(raw_title) <= max_len:
        return raw_title
    cut = raw_title[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,.;:–—")
    return cut + "…"


def render_feed_card(item: dict) -> str:
    slug = safe_slug(item["id"])
    href = f"/{slug}/"
    title = html.escape(item.get("title", ""))
    summary = html.escape(item.get("summary", ""))
    tag = html.escape(item.get("tag", "новости it"))
    date_iso = html.escape(item.get("date", ""))
    date_ru = html.escape(format_date_ru(item.get("date", "")))
    img_rel = item.get("image", "").lstrip("/")
    img_src = f"/{img_rel}" if img_rel and not img_rel.startswith("http") else img_rel
    cta = html.escape(
        item.get("ctaText") or "Разработаем бота, мини-приложение или автоматизацию под эту задачу."
    )
    order_title = html.escape(item.get("title", ""), quote=True)

    return f"""          <article class="news-card" data-slug="{slug}">
            <a href="{href}" class="news-card__media" aria-label="Открыть новость: {order_title}">
              <img src="{html.escape(img_src, quote=True)}" alt="{order_title}" loading="lazy" decoding="async" />
            </a>
            <div class="news-card__body">
              <div class="news-card__meta">
                <span class="news-tag">{tag}</span>
                <span class="news-card__meta-right">
                  <span class="news-views" data-views-for="{slug}" title="Просмотров" aria-label="Просмотров: 0">
                    <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span>0</span>
                  </span>
                  <time class="news-date" datetime="{date_iso}">{date_ru}</time>
                </span>
              </div>
              <h3 class="news-card__title"><a href="{href}">{title}</a></h3>
              <p class="news-card__summary">{summary}</p>
              <div class="news-card__cta">
                <p>{cta}</p>
                <div class="news-card__actions">
                  <a href="{href}" class="btn btn-ghost">Читать статью</a>
                  <button type="button" class="btn btn-primary" data-order-title="{order_title}">Обсудить решение</button>
                </div>
              </div>
            </div>
          </article>"""


def pick_related_service(item: dict) -> tuple[str, str]:
    haystack = " ".join([
        item.get("tag", ""),
        item.get("title", ""),
        item.get("summary", ""),
    ]).lower()
    if "max" in haystack:
        return ("Разработка для MAX — мини-приложения и боты", "https://max.flowteam24.ru/")
    if any(k in haystack for k in ("сайт", "поиск", "seo", "магазин")):
        return ("Разработка сайтов, лендингов и интернет-магазинов", "https://sites.flowteam24.ru/")
    if any(k in haystack for k in ("crm", "bitrix", "amocrm", "безопасн")):
        return ("Внедрение и разработка CRM", "https://crmdev.flowteam24.ru/")
    if any(k in haystack for k in ("бот", "мессенджер", "telegram", "чат-бот")):
        return ("Разработка ботов Telegram, WhatsApp и MAX", "https://bots.flowteam24.ru/")
    if any(k in haystack for k in ("автоматиз", "агент", "n8n", "процесс")):
        return ("Автоматизация бизнеса на n8n и Salebot", "https://auto.flowteam24.ru/")
    return ("Сформировать проект в FlowTeam", "https://terminal.flowteam24.ru/")


def render_article(item: dict, others: list) -> str:
    slug = safe_slug(item["id"])
    url = f"{BASE_URL}/{slug}/"
    svc_label, svc_url = pick_related_service(item)
    raw_title = item.get("title", "Новость IT")
    title = html.escape(raw_title)
    page_title = html.escape(make_page_title(raw_title, 70))
    raw_summary = item.get("summary", "")
    summary = html.escape(raw_summary)
    meta_desc = html.escape(trim_meta(raw_summary, 158))
    tag_raw = item.get("tag", "новости it")
    tag = html.escape(tag_raw)
    date_iso = html.escape(item.get("date", ""))
    date_ru = html.escape(format_date_ru(item.get("date", "")))
    iso_dt = f"{item.get('date', '')}T12:00:00+03:00" if item.get("date") else ""
    keywords = html.escape(", ".join([t.strip() for t in re.split(r"[·,]+", tag_raw) if t.strip()] + ["новости it", "flowteam"]))
    image_rel = item.get("image", "").lstrip("/")
    image_abs = f"{BASE_URL}/{image_rel}" if image_rel and not image_rel.startswith("http") else image_rel
    image_page = f"/{image_rel}" if image_rel and not image_rel.startswith("http") else image_rel
    cta_text = html.escape(
        item.get(
            "ctaText",
            "Хотите похожее решение? Разработаем бота, мини-приложение MAX, сайт, CRM или автоматизацию под ключ.",
        )
    )
    source_url = item.get("sourceUrl", "").strip()
    source_name = html.escape(item.get("sourceName", "") or "Источник")

    paragraphs = item.get("body") or ([item["summary"]] if item.get("summary") else [])
    body_html = "\n".join(f"            <p>{html.escape(p)}</p>" for p in paragraphs)

    source_html = ""
    if source_url:
        source_html = (
            f'\n          <p class="article-source">Источник: '
            f'<a href="{html.escape(source_url, quote=True)}" target="_blank" rel="noopener noreferrer nofollow">'
            f'{source_name} ↗</a></p>'
        )

    related_html = ""
    if others:
        cards = []
        for o in others[:3]:
            o_slug = safe_slug(o["id"])
            o_title = html.escape(o.get("title", ""))
            o_tag = html.escape(o.get("tag", "новости it"))
            o_date = html.escape(format_date_ru(o.get("date", "")))
            cards.append(
                f'          <a class="related-card" href="/{o_slug}/">\n'
                f'            <span class="news-tag">{o_tag}</span>\n'
                f'            <h3>{o_title}</h3>\n'
                f'            <span class="news-date">{o_date}</span>\n'
                f'          </a>'
            )
        related_html = (
            '\n      <section class="section wrap" id="more">\n'
            '        <p class="eyebrow">ещё по теме</p>\n'
            '        <h2 class="section-title">Другие новости</h2>\n'
            '        <div class="related-grid">\n'
            + "\n".join(cards)
            + "\n        </div>\n      </section>\n"
        )

    ld_article = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        "headline": raw_title,
        "description": trim_meta(raw_summary, 158),
        "inLanguage": "ru",
        "articleSection": tag_raw,
        "image": [image_abs] if image_abs else [],
        "datePublished": iso_dt,
        "dateModified": iso_dt,
        "mainEntityOfPage": {"@type": "WebPage", "@id": url},
        "author": {"@type": "Organization", "name": "FlowTeam", "url": "https://flowteam24.ru/"},
        "publisher": {
            "@type": "Organization",
            "name": "FlowTeam",
            "url": "https://flowteam24.ru/",
            "logo": {"@type": "ImageObject", "url": "https://flowteam24.ru/favicon-192.png"},
        },
    }
    ld_breadcrumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "FlowTeam", "item": "https://flowteam24.ru/"},
            {"@type": "ListItem", "position": 2, "name": "Новости", "item": f"{BASE_URL}/"},
            {"@type": "ListItem", "position": 3, "name": raw_title, "item": url},
        ],
    }
    prefill = html.escape(
        f"Интересует разработка решения по теме новости: «{raw_title}». Хотим обсудить бота, мини-приложение или автоматизацию.",
        quote=True,
    )

    return f"""<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{page_title}</title>
    <meta name="description" content="{meta_desc}" />
    <meta name="keywords" content="{keywords}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{url}" />
    <link rel="alternate" type="application/rss+xml" title="Новости FlowTeam" href="{BASE_URL}/rss.xml" />
    <link rel="icon" href="https://flowteam24.ru/favicon.ico" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="ru_RU" />
    <meta property="og:site_name" content="FlowTeam Новости" />
    <meta property="og:url" content="{url}" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{meta_desc}" />
    <meta property="og:image" content="{html.escape(image_abs, quote=True)}" />
    <meta property="article:published_time" content="{html.escape(iso_dt, quote=True)}" />
    <meta property="article:modified_time" content="{html.escape(iso_dt, quote=True)}" />
    <meta property="article:section" content="{tag}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{title}" />
    <meta name="twitter:description" content="{meta_desc}" />
    <meta name="twitter:image" content="{html.escape(image_abs, quote=True)}" />
    <link rel="stylesheet" href="/theme.css?v=12" />
    <link rel="stylesheet" href="/page.css?v=3" />
    <script type="application/ld+json">
{json.dumps(ld_article, ensure_ascii=False, indent=2)}
    </script>
    <script type="application/ld+json">
{json.dumps(ld_breadcrumbs, ensure_ascii=False, indent=2)}
    </script>
    <!-- Yandex.Metrika counter -->
    <script type="text/javascript">
      (function(m,e,t,r,i,k,a){{
        m[i]=m[i]||function(){{(m[i].a=m[i].a||[]).push(arguments)}};
        m[i].l=1*new Date();
        for (var j = 0; j < document.scripts.length; j++) {{if (document.scripts[j].src === r) {{ return; }}}}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
      }})(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=116094063', 'ym');

      ym(116094063, 'init', {{ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true}});
    </script>
    <noscript><div><img src="https://mc.yandex.ru/watch/116094063" style="position:absolute; left:-9999px;" alt="" /></div></noscript>
    <!-- /Yandex.Metrika counter -->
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
        <a href="/">Все новости</a>
        <a href="#contact">Контакт</a>
        <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
        <a href="https://bots.flowteam24.ru/">Разработка ботов</a>
        <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
        <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
        <a href="https://auto.flowteam24.ru/">Автоматизация бизнеса</a>
        <a href="https://support.flowteam24.ru/">Поддержка 24/7</a>
      </nav>
      <a class="header-cta" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
      <button class="nav-toggle" type="button" aria-label="Открыть меню" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </header>

    <div class="mobile-nav" id="mobile-nav" hidden>
      <a href="/">Все новости</a>
      <a href="#contact">Контакт</a>
      <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
      <a href="https://bots.flowteam24.ru/">Разработка ботов</a>
      <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
      <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
      <a href="https://auto.flowteam24.ru/">Автоматизация бизнеса</a>
      <a href="https://support.flowteam24.ru/">Поддержка 24/7</a>
      <a class="mobile-nav-cta" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
    </div>

    <main id="top">
      <article class="article-page wrap">
        <a class="article-back" href="/">← Все новости</a>
        <div class="article-meta">
          <span class="news-tag">{tag}</span>
          <time class="news-date" datetime="{date_iso}">{date_ru}</time>
          <span class="news-views" title="Просмотров" aria-label="Просмотров">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span id="article-views-count">–</span>
          </span>
        </div>
        <h1 class="article-title">{title}</h1>
        <p class="article-lead">{summary}</p>
        <div class="article-cover">
          <img src="{html.escape(image_page, quote=True)}" alt="{title}" decoding="async" fetchpriority="high" />
        </div>
        <div class="article-content">
{body_html}{source_html}
        </div>
        <div class="news-cta-box article-cta">
          <p>{cta_text}</p>
          <p style="margin-top:8px;font-size:14px;opacity:0.85;">По теме: <a href="{html.escape(svc_url, quote=True)}" style="color:#f0e14a;text-decoration:underline;">{html.escape(svc_label)}</a></p>
          <a class="btn btn-primary" href="#contact">Обсудить разработку →</a>
        </div>
      </article>
{related_html}
      <section class="section" id="contact">
        <div class="wrap">
          <div class="panel contact-grid">
            <div>
              <p class="eyebrow">Заявка</p>
              <h2 class="section-title">Реализуем решение под ваш бизнес</h2>
              <p class="section-desc">
                Соберём бота, мини-приложение MAX, сайт, CRM или автоматизацию n8n по мотивам этой новости.
              </p>
            </div>
            <form class="contact-form" id="contact-form" data-source="lp-news">
              <label><span>Имя</span><input type="text" name="name" required placeholder="Иван" /></label>
              <label><span>Контакт</span><input type="text" name="contact" required placeholder="Telegram, WhatsApp, MAX или email" /></label>
              <label><span>Задача</span><textarea name="message" rows="4" required>{prefill}</textarea></label>
              <label class="captcha-row">
                <span id="captcha-q"></span>
                <input type="number" name="captcha" min="0" required placeholder="ответ" autocomplete="off" />
              </label>
              <button class="btn btn-primary" type="submit">Отправить заявку</button>
              <p class="form-note" id="form-note" role="status"></p>
            </form>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="logo" href="https://flowteam24.ru/" aria-label="FlowTeam">
            <span class="logo-mark" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" fill="#fff" />
                <path fill="#0a0a0a" d="M7 6.5h14v3H10.5v3H19v3h-8.5v6H7v-15z" />
              </svg>
            </span>
            <span class="logo-text">FlowTeam</span>
          </a>
          <p class="footer-tagline">
            Студия цифровых продуктов: сайты, CRM, боты, мини-приложения MAX и автоматизации 24/7.
          </p>
          <span class="status-badge">онлайн · 24/7</span>
        </div>
        <div class="footer-col">
          <h4>Навигация</h4>
          <a href="/">Все новости</a>
          <a href="#contact">Контакт</a>
          <a href="https://flowteam24.ru/">Главная</a>
        </div>
        <div class="footer-col">
          <h4>Услуги</h4>
          <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
          <a href="https://bots.flowteam24.ru/">Разработка ботов</a>
          <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
          <a href="https://auto.flowteam24.ru/">Автоматизации n8n</a>
          <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
        </div>
        <div class="footer-col">
          <h4>Контакты</h4>
          <a href="#contact">Оставить заявку</a>
          <a href="mailto:flowteam24@mail.ru">flowteam24@mail.ru</a>
          <a href="https://news.flowteam24.ru/">news.flowteam24.ru</a>
        </div>
      </div>
      <div class="footer-bottom">
        <p class="footer-copy">© <span id="year"></span> FlowTeam</p>
        <p class="footer-copy">it · ии · боты · crm · автоматизации</p>
      </div>
    </footer>

    <script src="/lp.js?v=13"></script>
    <script>
      (() => {{
        const el = document.getElementById("article-views-count");
        fetch("/api/news-views/{slug}", {{ method: "POST" }})
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {{
            if (el && d && typeof d.views === "number") el.textContent = String(d.views);
          }})
          .catch(() => {{}});
      }})();
    </script>
  </body>
</html>
"""


def update_index_html(items: list):
    idx_path = ROOT / "index.html"
    src = idx_path.read_text(encoding="utf-8")

    # 1. Inject SSR cards into #news-grid
    cards_html = "\n".join(render_feed_card(item) for item in items)
    grid_pattern = re.compile(r'(<div class="news-grid" id="news-grid"[^>]*>)(.*?)(</div>)', re.S)
    if grid_pattern.search(src):
        src = grid_pattern.sub(rf'\1\n{cards_html}\n        \3', src, count=1)

    # 2. Update count text statically
    src = re.sub(
        r'<p class="feed-count" id="news-count">.*?</p>',
        f'<p class="feed-count" id="news-count">Материалов: {len(items)}</p>',
        src,
        count=1,
    )

    # 3. Ensure RSS autodiscovery link in <head>
    if 'application/rss+xml' not in src:
        src = src.replace(
            '<link rel="canonical" href="https://news.flowteam24.ru/" />',
            f'<link rel="canonical" href="https://news.flowteam24.ru/" />\n    <link rel="alternate" type="application/rss+xml" title="Новости FlowTeam" href="{BASE_URL}/rss.xml" />',
            1,
        )

    # 4. Inject/refresh ItemList JSON-LD inside index.html
    ld_itemlist = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Свежие новости IT и автоматизации — FlowTeam",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i + 1,
                "url": f"{BASE_URL}/{safe_slug(item['id'])}/",
                "name": item.get("title", ""),
            }
            for i, item in enumerate(items)
        ],
    }
    itemlist_tag = (
        '    <script type="application/ld+json" id="ld-itemlist">\n'
        + json.dumps(ld_itemlist, ensure_ascii=False, indent=2)
        + "\n    </script>"
    )
    if 'id="ld-itemlist"' in src:
        src = re.sub(
            r'    <script type="application/ld\+json" id="ld-itemlist">.*?</script>',
            itemlist_tag,
            src,
            flags=re.S,
        )
    else:
        src = src.replace("  </head>", itemlist_tag + "\n  </head>", 1)

    idx_path.write_text(src, encoding="utf-8")
    print("updated index.html (SSR cards + ItemList JSON-LD + RSS link)")


def write_rss(items: list):
    rss_items = []
    for item in items[:20]:
        slug = safe_slug(item["id"])
        url = f"{BASE_URL}/{slug}/"
        title = html.escape(item.get("title", ""))
        desc = html.escape(item.get("summary", ""))
        pub = rfc822_date(item.get("date", ""))
        rss_items.append(
            f"    <item>\n"
            f"      <title>{title}</title>\n"
            f"      <link>{url}</link>\n"
            f"      <guid isPermaLink=\"true\">{url}</guid>\n"
            f"      <pubDate>{pub}</pubDate>\n"
            f"      <description>{desc}</description>\n"
            f"    </item>"
        )
    rss = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        "    <title>Новости IT и автоматизации бизнеса — FlowTeam</title>\n"
        f"    <link>{BASE_URL}/</link>\n"
        f'    <atom:link href="{BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n'
        "    <description>Ежедневные новости IT, ИИ, ботов, мини-приложений MAX, CRM и автоматизации.</description>\n"
        "    <language>ru</language>\n"
        + "\n".join(rss_items)
        + "\n  </channel>\n</rss>\n"
    )
    (ROOT / "rss.xml").write_text(rss, encoding="utf-8")
    print("updated rss.xml")


def write_news_sitemap(items: list, updated: str):
    # Google News sitemap: articles from the last 2 days (fallback to newest 5 if none)
    today = datetime.date.today()
    recent = []
    for item in items:
        try:
            d = datetime.date.fromisoformat(item.get("date", ""))
            if (today - d).days <= 2:
                recent.append(item)
        except Exception:
            pass
    if not recent:
        recent = items[:5]

    entries = []
    for item in recent:
        slug = safe_slug(item["id"])
        url = f"{BASE_URL}/{slug}/"
        title = html.escape(item.get("title", ""))
        pub_dt = f"{item.get('date') or updated}T12:00:00+03:00"
        entries.append(
            f"  <url>\n"
            f"    <loc>{url}</loc>\n"
            f"    <news:news>\n"
            f"      <news:publication>\n"
            f"        <news:name>FlowTeam Новости</news:name>\n"
            f"        <news:language>ru</news:language>\n"
            f"      </news:publication>\n"
            f"      <news:publication_date>{pub_dt}</news:publication_date>\n"
            f"      <news:title>{title}</news:title>\n"
            f"    </news:news>\n"
            f"  </url>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )
    (ROOT / "news-sitemap.xml").write_text(xml, encoding="utf-8")
    print(f"updated news-sitemap.xml ({len(recent)} recent items)")


def main():
    data = json.loads((ROOT / "news.json").read_text(encoding="utf-8"))
    items = data.get("items") or []
    updated = data.get("updatedAt") or datetime.date.today().isoformat()

    sitemap_urls = [
        f"  <url>\n    <loc>{BASE_URL}/</loc>\n    <lastmod>{updated}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>"
    ]

    for idx, item in enumerate(items):
        slug = safe_slug(item["id"])
        others = [x for i, x in enumerate(items) if i != idx]
        out_dir = ROOT / slug
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.html").write_text(render_article(item, others), encoding="utf-8")
        lastmod = item.get("date") or updated
        sitemap_urls.append(
            f"  <url>\n    <loc>{BASE_URL}/{slug}/</loc>\n    <lastmod>{lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>"
        )
        print(f"generated {out_dir / 'index.html'}")

    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(sitemap_urls)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    print("updated sitemap.xml")

    update_index_html(items)
    write_rss(items)
    write_news_sitemap(items, updated)


if __name__ == "__main__":
    main()
