# Документация Earthity

Навигатор по материалам проекта. Обновлено: **16 августа 2026**.

| Документ | Для кого | Содержание |
|----------|----------|------------|
| [CURRENT_STATE.md](./CURRENT_STATE.md) | Все | **С чего начинать:** фактическое состояние кода, риски и ближайшие проверки |
| [CHANGELOG.md](../CHANGELOG.md) | Команда | **Единый лог** выполненного: дата, версия, протокол |
| [MANIFESTO.md](./MANIFESTO.md) | Команда, партнёры | Зачем Earthity |
| [PRODUCT.md](./PRODUCT.md) | Тестеры, НКО | MVP, слои заботы, отличия |
| [PITCH.md](./PITCH.md) | Презентация 5–10 мин | Текст слайдов |
| [PITCH_RECONSTRUCTION_LOG.md](./PITCH_RECONSTRUCTION_LOG.md) | Команда, обучение | Все исправленные claims, ошибки реконструкции и реестр доказательств |
| [BUSINESS.md](./BUSINESS.md) | Партнёры, гранты | Бизнес-модель (черновик) |
| [MONETIZATION.md](./MONETIZATION.md) | Основатель, партнёры | Этичная модель дохода, расчёты, store rules и 90-дневная проверка |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Разработчик | Стек, папки, потоки |
| [SUPABASE.md](./SUPABASE.md) | DevOps | Миграции, таблицы, `.env` |
| [DISTRIBUTION.md](./DISTRIBUTION.md) | Тестеры | EAS Build, APK |
| [NOTIFICATIONS_SMOKE.md](./NOTIFICATIONS_SMOKE.md) | QA, Android | Локальные reminders: permission, канал, deep link |
| [EAS_RELEASE_3D_ROLLBACK.md](./EAS_RELEASE_3D_ROLLBACK.md) | Dev | Release без 3D |

**Планирование:** [ROADMAP.md](../ROADMAP.md) · [EARTHTY-BACKLOG.md](../EARTHTY-BACKLOG.md)  
**Видение без сроков:** [frankintsugi.ini](../frankintsugi.ini)

## Порядок доверия к документам

1. `docs/CURRENT_STATE.md` — текущий снимок фактической реализации.
2. `CHANGELOG.md` — хронология завершённых локальных изменений.
3. `ROADMAP.md` / `EARTHTY-BACKLOG.md` — планы; старые секции могут отставать.
4. `.cursor/plans/*` — подробности отдельных завершённых или активных проходов.

## Быстрые ссылки

- **Что сделано сегодня?** → `CHANGELOG.md` → `[Unreleased]` или последняя версия
- **Что делать дальше?** → `CURRENT_STATE.md`, затем актуальный блок `EARTHTY-BACKLOG.md`
- **Тестер:** PRODUCT «Как поиграть» + README
- **Питч:** PITCH + журнал реконструкции; demo только на проверенном native dev build
- **Доход:** MONETIZATION → разделы 3, 5 и 9; цены пока гипотезы
- **Новый в коде:** ARCHITECTURE + SUPABASE + CHANGELOG

## Как логировать работу

См. раздел **«Протокол записи»** в [CHANGELOG.md](../CHANGELOG.md): категория, ISO-дата, bump `package.json` при релизе.
