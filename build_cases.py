#!/usr/bin/env python3
"""Генератор статических SEO-страниц кейсов FlowTeam, sitemap.xml и SSR-карточек в index.html."""
import datetime
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
BASE_URL = "https://flowteam24.ru"
TODAY = datetime.date.today().isoformat()


def trim_meta(text: str, max_len: int = 158) -> str:
    clean = re.sub(r"\s+", " ", text or "").strip()
    if len(clean) <= max_len:
        return clean
    cut = clean[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,.;:–—")
    return cut + "…"


def render_header() -> str:
    return """    <header class="site-header">
      <a class="logo" href="/" aria-label="FlowTeam">
        <span class="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect width="28" height="28" fill="#fff" />
            <path fill="#0a0a0a" d="M7 6.5h14v3H10.5v3H19v3h-8.5v6H7v-15z" />
          </svg>
        </span>
        <span class="logo-text">FlowTeam</span>
      </a>
      <nav class="nav-desktop" aria-label="Навигация">
        <a href="/cases/">Все кейсы</a>
        <a href="https://sites.flowteam24.ru/">Разработка сайтов</a>
        <a href="https://bots.flowteam24.ru/">Разработка ботов</a>
        <a href="https://max.flowteam24.ru/">Разработка под MAX</a>
        <a href="https://crmdev.flowteam24.ru/">Разработка CRM</a>
        <a href="https://auto.flowteam24.ru/">Автоматизация бизнеса</a>
        <a href="https://support.flowteam24.ru/">Поддержка 24/7</a>
        <a href="https://news.flowteam24.ru/">Новости</a>
      </nav>
      <a class="header-cta" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
    </header>"""


def render_footer() -> str:
    return """    <footer class="site-footer" style="text-align:center;padding:32px 24px 48px;border-top:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.52);font-size:13px;">
      © 2026 FlowTeam · <a href="/" style="color:inherit;">Главная</a> · <a href="/cases/" style="color:inherit;">Кейсы</a> · <a href="https://terminal.flowteam24.ru/" style="color:#f0e14a;">Сформировать проект</a>
    </footer>"""


def render_case_card_html(w: dict) -> str:
    slug = w["slug"]
    title = html.escape(w.get("title", ""))
    tag = html.escape(w.get("tag", ""))
    summary = html.escape(w.get("summary", ""))
    return f"""          <a class="cases-card" href="/cases/{slug}/">
            <span class="cases-tag">{tag}</span>
            <h3>{title}</h3>
            <p>{summary}</p>
            <span class="cases-card-more">Смотреть кейс →</span>
          </a>"""


def render_case_page(w: dict, others: list[dict]) -> str:
    slug = w["slug"]
    url = f"{BASE_URL}/cases/{slug}/"
    raw_title = w.get("title", "Кейс FlowTeam")
    title = html.escape(raw_title)
    page_title = html.escape(f"{raw_title} — кейс FlowTeam")
    raw_summary = w.get("summary", "")
    summary = html.escape(raw_summary)
    meta_desc = html.escape(trim_meta(raw_summary, 158))
    tag = html.escape(w.get("tag", ""))
    shots = w.get("shots", [])
    first_img = f"{BASE_URL}/{shots[0]['src'].lstrip('/')}" if shots and shots[0].get("src") else f"{BASE_URL}/assets/og-image.png"
    service = w.get("service") or {"label": "Сформировать проект", "url": "https://terminal.flowteam24.ru/"}

    desc_html = "\n".join(f"        <p>{html.escape(p)}</p>" for p in w.get("desc", []))
    shots_html = "\n".join(
        f"""        <figure class="cases-shot">
          <img src="/{html.escape(s['src'].lstrip('/'), quote=True)}" alt="{title} — {html.escape(s.get('label', 'Скриншот'), quote=True)}" loading="lazy" decoding="async" />
          <figcaption>{html.escape(s.get('label', ''))}</figcaption>
        </figure>"""
        for s in shots
        if s.get("src")
    )
    related_html = "\n".join(render_case_card_html(o) for o in others[:3])

    ld_article = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": raw_title,
        "description": trim_meta(raw_summary, 180),
        "image": [f"{BASE_URL}/{s['src'].lstrip('/')}" for s in shots if s.get("src")] or [first_img],
        "datePublished": "2026-12-28",
        "dateModified": TODAY,
        "author": {"@type": "Organization", "name": "FlowTeam", "url": BASE_URL},
        "publisher": {"@type": "Organization", "name": "FlowTeam", "url": BASE_URL},
        "mainEntityOfPage": url,
    }
    ld_breadcrumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "FlowTeam", "item": f"{BASE_URL}/"},
            {"@type": "ListItem", "position": 2, "name": "Кейсы", "item": f"{BASE_URL}/cases/"},
            {"@type": "ListItem", "position": 3, "name": raw_title, "item": url},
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
    <link rel="icon" href="/favicon.ico" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="ru_RU" />
    <meta property="og:site_name" content="FlowTeam" />
    <meta property="og:url" content="{url}" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{meta_desc}" />
    <meta property="og:image" content="{html.escape(first_img, quote=True)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{title}" />
    <meta name="twitter:description" content="{meta_desc}" />
    <meta name="twitter:image" content="{html.escape(first_img, quote=True)}" />
    <link rel="stylesheet" href="/css/styles.css?v=23" />
    <link rel="stylesheet" href="/css/cases.css?v=1" />
    <link rel="stylesheet" href="/css/chat-widget.css?v=5" />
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
{render_header()}
    <main class="cases-wrap">
      <nav class="cases-breadcrumbs" aria-label="Хлебные крошки">
        <a href="/">Главная</a><span>/</span>
        <a href="/cases/">Кейсы</a><span>/</span>
        <span>{title}</span>
      </nav>
      <span class="cases-tag">{tag}</span>
      <h1 class="cases-title">{title}</h1>
      <p class="cases-lead">{summary}</p>
      <div class="cases-body">
{desc_html}
      </div>
      <section class="cases-shots" aria-label="Скриншоты проекта">
{shots_html}
      </section>
      <section class="cases-cta">
        <div>
          <h2>Нужно похожее решение?</h2>
          <p>Оценим сроки и стоимость за 1 день. Направление: {html.escape(service["label"])}.</p>
        </div>
        <div class="cases-cta-actions">
          <a class="cases-btn-primary" href="https://terminal.flowteam24.ru/">Сформировать проект</a>
          <a class="cases-btn-ghost" href="{html.escape(service["url"], quote=True)}">{html.escape(service["label"])} →</a>
        </div>
      </section>
      <section aria-label="Другие кейсы">
        <h2 class="cases-related-title">Другие кейсы FlowTeam</h2>
        <div class="cases-grid">
{related_html}
        </div>
      </section>
    </main>
{render_footer()}
    <script src="/js/chat-widget.js?v=5" defer></script>
  </body>
</html>
"""


def render_cases_index(works: list[dict]) -> str:
    url = f"{BASE_URL}/cases/"
    cards = "\n".join(render_case_card_html(w) for w in works)
    ld_collection = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Кейсы и портфолио FlowTeam",
        "description": "Реальные проекты FlowTeam: разработка CRM, Telegram-ботов, OCR-сервисов и модулей для 1С-Битрикс.",
        "url": url,
    }
    return f"""<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Кейсы и портфолио FlowTeam — CRM, боты, сайты, интеграции</title>
    <meta name="description" content="Портфолио FlowTeam: интеграция 1С-Битрикс и Битрикс24, собственная IT Sales CRM, Telegram-бот бронирования, OCR-сервис Штраф.Оспорить и виджеты отзывов." />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{url}" />
    <link rel="icon" href="/favicon.ico" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="ru_RU" />
    <meta property="og:url" content="{url}" />
    <meta property="og:title" content="Кейсы и портфолио FlowTeam" />
    <meta property="og:description" content="Реальные проекты: разработка CRM, Telegram-ботов, OCR-сервисов и интеграций 1С-Битрикс." />
    <meta property="og:image" content="{BASE_URL}/assets/og-image.png" />
    <link rel="stylesheet" href="/css/styles.css?v=23" />
    <link rel="stylesheet" href="/css/cases.css?v=1" />
    <link rel="stylesheet" href="/css/chat-widget.css?v=5" />
    <script type="application/ld+json">
{json.dumps(ld_collection, ensure_ascii=False, indent=2)}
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
{render_header()}
    <main class="cases-wrap">
      <nav class="cases-breadcrumbs" aria-label="Хлебные крошки">
        <a href="/">Главная</a><span>/</span>
        <span>Кейсы</span>
      </nav>
      <span class="cases-tag">портфолио</span>
      <h1 class="cases-title">Кейсы и реализованные проекты</h1>
      <p class="cases-lead">Живые системы, боты, интеграции и CRM, которые уже работают и экономят часы команды.</p>
      <div class="cases-grid">
{cards}
      </div>
    </main>
{render_footer()}
    <script src="/js/chat-widget.js?v=5" defer></script>
  </body>
</html>
"""


def update_home_ssr(works: list[dict]) -> None:
    index_path = ROOT / "index.html"
    content = index_path.read_text(encoding="utf-8")
    cards_html = "\n".join(
        f"""          <article class="portfolio-card" data-work="{i}">
            <span class="portfolio-tag">{html.escape(w.get('tag', ''))}</span>
            <h3><a href="/cases/{w['slug']}/" style="color:inherit;text-decoration:none;">{html.escape(w.get('title', ''))}</a></h3>
            <p>{html.escape(w.get('summary', ''))}</p>
            <a class="portfolio-view" href="/cases/{w['slug']}/">смотреть →</a>
          </article>"""
        for i, w in enumerate(works)
    )
    replacement = f'<div class="portfolio-grid" id="portfolio-grid">\n{cards_html}\n        </div>'
    new_content, count = re.subn(
        r'<div class="portfolio-grid" id="portfolio-grid">.*?</div>',
        replacement,
        content,
        count=1,
        flags=re.S,
    )
    if count != 1:
        raise RuntimeError("Could not locate #portfolio-grid in index.html")
    index_path.write_text(new_content, encoding="utf-8")


def update_sitemap(works: list[dict]) -> None:
    urls = [
        (f"{BASE_URL}/", "weekly", "1.0"),
        (f"{BASE_URL}/cases/", "weekly", "0.9"),
    ]
    for w in works:
        urls.append((f"{BASE_URL}/cases/{w['slug']}/", "monthly", "0.8"))
    xml_items = "\n".join(
        f"""  <url>
    <loc>{loc}</loc>
    <lastmod>{TODAY}</lastmod>
    <changefreq>{freq}</changefreq>
    <priority>{prio}</priority>
  </url>"""
        for loc, freq, prio in urls
    )
    sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{xml_items}
</urlset>
"""
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")


def main() -> None:
    data = json.loads((ROOT / "works.json").read_text(encoding="utf-8"))
    works = data.get("works", [])
    cases_dir = ROOT / "cases"
    cases_dir.mkdir(exist_ok=True)
    (cases_dir / "index.html").write_text(render_cases_index(works), encoding="utf-8")
    for i, w in enumerate(works):
        others = [x for j, x in enumerate(works) if j != i]
        d = cases_dir / w["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(render_case_page(w, others), encoding="utf-8")
    update_home_ssr(works)
    update_sitemap(works)
    print(f"Generated /cases/ + {len(works)} case pages, updated index.html SSR and sitemap.xml")


if __name__ == "__main__":
    main()
