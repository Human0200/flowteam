# FlowTeam advertising landings

Источник правды по стилю: **https://flowteam24.ru/** (футер 4 колонки, `ioskeleyMono` + Hanken/Onest, жёлтый `#f0e14a`).

Одна дизайн-система (`shared/theme.css` + шрифты из `/fonts`), разные блоки и композиции. Перед правками сверять прод.

| Папка | Тема | Прод |
| --- | --- | --- |
| `crm/` | Bitrix24 / AmoCRM / custom CRM | https://crmdev.flowteam24.ru/ |
| `bots/` | Telegram / WhatsApp / MAX | https://bots.flowteam24.ru/ |
| `automations/` | n8n / Salebot | https://auto.flowteam24.ru/ |
| `websites/` | Сайты и лендинги | https://sites.flowteam24.ru/ |
| `support/` | Поддержка 24/7 | https://support.flowteam24.ru/ |
| `terminal/` | Полноэкранный терминал-диалог | https://terminal.flowteam24.ru/ |
| `max/` | Разработка для MAX (мини-приложения и боты) | https://max.flowteam24.ru/ |
| `news/` | IT-новости из `news.json` (ежедневное обновление в 12:00) | https://news.flowteam24.ru/ |

Прод-root: `/var/www/flowteam-lp/<host>/` · nginx: `flowteam24-lp.conf` · cert: `flowteam-lp-0001`

Локально: открыть `landings/<name>/index.html` через static-server из корня репо (чтобы подтянулись `../../fonts`).

Прод: root каждого vhost → соответствующая папка; для шрифтов symlink на `/fonts` с основного сайта. Заявки → `/api/leads` (+ комментарий к задаче CRM). Контакт в футере: `flowteam24@mail.ru`.
