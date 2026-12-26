#!/usr/bin/env python3
"""Генератор отдельных SEO-страниц новостей и sitemap.xml из landings/news/news.json."""
import datetime
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
BASE_URL = "https://news.flowteam24.ru"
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


def safe_slug(raw: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-")
    return slug or "article"


def trim_meta(text: str, max_len: int = 158) -> str:
    clean = re.sub(r"\s+", " ", text or "").strip()
    if len(clean) <= max_len:
        return clean
    cut = clean[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,.;:–—")
    return cut + "…"


def render_article(item: dict, others: list) -> str:
    slug = safe_slug(item["id"])
    url = f"{BASE_URL}/{slug}/"
    raw_title = item.get("title", "Новость IT")
    title = html.escape(raw_title)
    page_title = html.escape(f"{raw_title} | FlowTeam")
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
        f"Интересует разработка решения по теме новости: «{item.get('title', '')}». Хотим обсудить бота, мини-приложение или автоматизацию.",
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
        <a href="#contact">Обсудить решение</a>
        <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
      </nav>
      <a class="header-cta" href="#contact">Заказать решение</a>
      <button class="nav-toggle" type="button" aria-label="Открыть меню" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </header>

    <div class="mobile-nav" id="mobile-nav" hidden>
      <a href="/">Все новости</a>
      <a href="#contact">Обсудить решение</a>
      <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
      <a class="mobile-nav-cta" href="#contact">Заказать решение</a>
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

    <script src="/lp.js?v=12"></script>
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


if __name__ == "__main__":
    main()
