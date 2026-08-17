# Earthity — roadmap

Краткая карта фаз. **Рабочие задачи** — `EARTHTY-BACKLOG.md`. **Лог с датами** — `CHANGELOG.md`.  
**Документация** — `docs/README.md` (локально). **Долгосрочное видение** — `frankintsugi.ini`.

**North star:** внимание с ленты → на реальный мир; действие → обратная связь → прогресс.

**Сейчас (август 2026):** этап **3.5 — консолидация**. Сначала делаем понятным и надёжным уже существующий путь игрока, затем расширяем механику.  
**Дом**, **магазин**, **help/trash cleanup**, tutorial, story, существа, сад, крафт и ресурсы существуют в коде, но часть из них — **seed/prototype**, а не законченные продуктовые петли.  
Фаза **1 (пилот)** — **на паузе** (preview APK + prod Supabase готовы).

**Dev:** `npx expo run:android` + `.env` → Supabase **dev**. Фактический стек карты:
MapLibre Native + R3F + Skia overlays. Текущее состояние перед работой —
`docs/CURRENT_STATE.md`.

> Правило статуса: «есть в коде» ≠ «готово». Seed-механики сохраняют замысел, но до настройки экономики, UX, баланса и связи с реальными действиями считаются прототипами.

---

## Текущий Этап 0 — Консолидация основы

### Зафиксированные продуктовые решения

| Тема | Решение |
|------|---------|
| **Карта** | Целевой shell — карта **всегда на весь экран**, разделы открываются поверх неё. Отдельного параллельного fullscreen-режима не делаем: он дублирует layout, навигацию и состояние. |
| **Переход к MapShell** | Основной shell и launcher готовы; инвентарь, магазин и Дом работают overlays. Следующие шаги — остальные разделы, landscape и native FPS smoke. |
| **Ориентация** | MapShell должен адаптироваться к portrait и landscape. Не переключаем весь продукт в landscape одним глобальным флагом. |
| **Tutorial 2.0** | Вертикальный срез внедрён: пробуждение с Евой, ориентация на карте, явно учебная уборка, знакомство с существом и постепенное раскрытие HUD/разделов. Дальше — native UX-smoke и контекстные уроки станций. |
| **Первое реальное действие** | Tutorial явно разделяет учебную симуляцию и настоящий cleanup с геопозицией, фото и модерацией. Пользователь заранее понимает, когда и за что придёт большая награда. |
| **Энергия** | Введена в core loop: цифровое действие расходует энергию, verified cleanup награждает сильнее, отдых в Доме/кровати восстанавливает 1 единицу в час с offline settle. Числа ещё требуют экономики и тестеров. |
| **Экономика** | Текущие числа временные. Реальное подтверждённое действие должно быть заметно ценнее виртуального; ресурсы и баффы балансируются только после карты источников/стоков. |
| **Streak** | Засчитывается не за открытие приложения, а за осмысленное действие. Точный список qualifying actions определить вместе с экономикой. |
| **Уровни и ранги** | Текущая шкала — прототип. Перед балансом расширить progression curve и развести level, rank и долгосрочные milestones. |
| **Редкие существа** | Сохраняются как seed будущего gameplay; не усиливаем их экономическое влияние до появления анимаций, encounter loop и понятной ценности встречи. |

### Definition of done Этапа 0

- [x] Зафиксировать целевую архитектуру карты и порядок миграции.
- [x] Переопределить tutorial как незавершённый first-session experience.
- [x] Зафиксировать ограничения энергии, streak и временной экономики.
- [x] Устранить найденные потери состояния сада и зависшие завершённые таймеры.
- [x] Сделать cleanup claim одноразовым на клиентском пути; authoritative server grant остаётся задачей перед масштабированием.
- [x] Сделать награды и звания достижений атомарными и одноразовыми; добавить глобальный 4-секундный achievement feedback со звуком и переходом в профиль.
- [~] Tutorial 2.0: versioned resume, Ева, учебная симуляция без загрязнения real-action статистики и feature gates готовы; native first-session smoke и контекстный урок верстака [ ].
- [~] Первая экономика мусора: цифровой след = 1 материал, verified cleanup = 10 возвращённых материалов + deed/валюта; server-authoritative reward receipt до масштабирования [ ].
- [~] Calm-map code prototype на текущем Home готов; native visual QA и пороги плотности [ ].
- [~] Startup pass: cached/live GPS, background cloud reconcile, marker assets и staged map layers готовы; замеры release build на устройстве [ ].
- [~] Home builder: общий 3D Canvas, grid 6×5, footprint 1×1/2×1, wall/ceiling/surface mounts, GLB-мебель и взаимодействия готовы; move/undo, garden grid и native QA [ ].
- [~] MapShell MVP: launcher и overlays инвентаря, магазина и Дома готовы; landscape, перенос остальных разделов и native FPS/visual QA [ ].
- [ ] Провести один полный ручной smoke: новый игрок → tutorial → реальный cleanup → reward → footprint.
- [ ] По результатам smoke удалить/спрятать только доказанно лишний UI; seed-механики не расширять.

Детальный порядок работ: **`.cursor/plans/stage0_consolidation.plan.md`**. Архитектура карты: **`.cursor/plans/full_map_mode.plan.md`**. Дом/Сад: **`.cursor/plans/home_garden_builder.plan.md`**.

---

## Тяжёлые системные задачи

Это не отдельные фичи на один экран, а направления, пересекающие клиент,
сохранения, backend, UX и эксплуатацию. Не начинать несколько одновременно.

| Направление | Что должно быть решено | Когда необходимо |
|-------------|------------------------|------------------|
| **Save/cloud safety vNext** | Версионированные миграции, атомарные доменные записи, защита от старого snapshot, стратегия конфликта двух offline-устройств, резерв последнего корректного сейва | До расширения числа долгих jobs и публичного пилота |
| **Authoritative cleanup и античит** | Серверная транзакция claim/reward, idempotency receipt, проверка расстояния/времени, rate limits и защита от повторной награды | До публичной экономики и рейтингов |
| **UGC trust, фото и приватность** | Фото до/после, Storage lifecycle, удаление EXIF, очередь модерации, жалобы, правила чувствительных мест и понятные ошибки | До расширения cleanup на незнакомых тестеров |
| **MapLibre + R3F performance** | Профили качества, FPS/температура/память, foreground/background lifecycle, отключение скрытых shader/3D-слоёв, release smoke на среднем Android | Перед preview с полным 3D |
| **Полноценный Home/Garden builder** | Move без смены stable ID, undo, preview валидных клеток, depth sorting, сохранение растений/jobs при перемещении, отдельная garden grid и native QA | До расширения каталога мебели |
| **Tutorial и сюжетная state machine** | Контекстные уроки станций, безопасный resume/skip, уже выполненные действия, идемпотентные награды и единая цепочка до Дома/верстака/сада | До внешнего тестирования first session |
| **Экономика и широкая progression** | Карта source → frequency → sink → cap для каждого ресурса; real/virtual reward ratio, energy, streak, XP curve, level/rank milestones и телеметрия | До добавления новых источников наград |
| **Цифровые очищения** | Один вертикальный prototype, правила non-violence, управление, состояния противника, победа/поражение, энергия, награды, VFX/звук и tutorial | Только после стабильного core loop и экономики |
| **Регионы, рейды, группы и чат** | Server state, realtime/reconnect, game regions, модерация, report, push и защита от ботов | После подтверждённого retention пилота |
| **Release/cross-platform quality** | E2E/regression, crash reporting, privacy-safe analytics, Android device matrix, затем iOS/landscape и accessibility | Поэтапно перед каждой публичной сборкой |

### Правило выбора

Одновременно активны максимум одна тяжёлая системная задача и одна небольшая
контентная/визуальная задача. Новые существа, мебель и рецепты не должны обходить
миграции сейва, performance budget или progression gates.

---

## Must для retention (контекст рынка)

| Приоритет | Что | Зачем | Фаза | Статус |
|-----------|-----|-------|------|--------|
| **P0** | Уведомления | Возврат к осмысленному действию | 3 | [x] локальные reminders; release/deep links [ ] |
| **P0** | Первая победа ~5 мин | D1 retention | 1 / 3 | [~] Tutorial 2.0 vertical slice готов; native timing/UX smoke [ ] |
| **P0** | Juice + смысл награды | «Польза видна сразу» | 3 | [x] частично |
| **P0** | След на карте после cleanup | WePlog-эффект | 3–4 | [x] local save; UX/release smoke [ ] |
| **P0** | UGC trust UX | Масштаб меток | 2 | [x] core; polish UI errors [ ] |
| **P1** | Companion loop | Отличие от трекеров | 3 | [x] bond stages + diary |
| **P1** | Стоки добриков | Награда не пустая | 3 | [x] shop + craft + consumables |
| **P1** | Кооп без токсичности | Raid / progress района | 4 | [ ] |
| **P1** | Улица + **Дом** | Retention зимой | 3 | [x] |
| **P2** | `game_regions` | Локальный пилот | 4 | [ ] |

**Не копируем:** solo-лидерборд, Web3, фото каждой бумажки, B2B-дашборд до метрик.

---

## Фаза 0 — Порядок — **закрыто** (май 2026)

| Трек | Статус |
|------|--------|
| Документы | локально `docs/*`, `CHANGELOG.md`, бэклог |
| Supabase | Миграции 001–005 (+ 014 help) |
| Раздача | EAS preview, SHA-1 Maps, `DISTRIBUTION.md` |
| Сборка | Hermes preview без three; dev native — 3D |

---

## Фаза 1 — Пилот — **на паузе**

**Цель:** 50–100 тестеров в одном городе (Berlin epic center).

| Трек | Статус |
|------|--------|
| Backend | dev + prod; RLS 001–011 |
| Онлайн-цикл | Auth, cleanup, фото, claim — **проверено prod** |
| Раздача | Preview APK; ждём тестеров |
| Must | Legacy tutorial + prod cleanup были проверены; Tutorial 2.0 vertical slice готов, native first-session smoke [ ] |

---

## Фаза 2 — Доверие UGC — **закрыто** (май 2026)

1. [x] Storage + RLS, report/proof paths
2. [x] Камера-only, сжатие клиента
3. [x] Модерация + claim
4. [ ] Report + karma — отложено
5. [x] Награда только после аппрува

**Polish:** понятные ошибки cleanup в UI — [ ].

---

## Фаза 3 — Игровые петли — **в работе**

| Приоритет | Петля | Статус |
|-----------|--------|--------|
| **1** | Tutorial (first session) | Tutorial 2.0 vertical slice ✅; native smoke и контекстные уроки станций [ ] |
| **2** | Стадии существ | **✅** 2D + AR dev; GLB-ступени [ ] |
| **3** | **Дом** + cooldowns | **✅** |
| **4** | Daily / **weekly** | **✅** |
| **5** | Крафт + **consumables** | **✅** |
| **6** | Story-квесты (лиса, шмель, анимон…) | **✅** MVP |
| **7** | Уведомления | локальные reminders ✅; release/deep links [ ] |
| **8** | Прогрессия ландшафта | отложено |
| **9** | Лёгкий лор (тексты) | частично в story + i18n |

**Consumables (закрыто):** Хвост Галлеи / Дрон Флоры — 15 мин, `activeBuffs`, activate в craft/inventory.

**Home:** `useHomeScreen()` — оркестрация; map hooks оптимизированы (июнь 2026).

---

## Фаза 4 — Социал и масштаб

- [ ] Рейды, группы, чат
- [ ] `game_regions`
- [ ] P4 server validation
- [ ] Help — полный цикл + награда requester

---

## Карта как оболочка — целевая архитектура после Этапа 0

**North star UX (долгосрочно):** карта на **весь экран** — основной интерактив; Дом, инвентарь, магазин, daily и т.д. открываются **поверх** (FAB / radial / bottom sheet), а не через «главный» tab bar.

| Зависимость | Зачем |
|-------------|--------|
| Calm map + HUD (BACKLOG § A) | Без шума full-screen нечитаем |
| Адаптивная карта portrait + landscape | Поворот не должен ломать HUD, sheets и safe area |
| Рефактор навигации | `_layout.tsx`, скрытые табы или modal routes |
| Производительность Map + AR | Canvas на весь viewport |

Детальный план и точки входа в коде — **`EARTHTY-BACKLOG.md`**, **`.cursor/plans/full_map_mode.plan.md`**.

---

## Карта и UX

| Тема | Статус |
|------|--------|
| 3D tilt (dev) | ✅ |
| 3D в preview APK | [ ] must для mass release |
| Calm map style | частично: реальные парки/вода усилены, случайный fake-biome полигон удалён |
| Gameplay zoom + resume camera | ✅ диапазон района; защита от native zoom-out после background |
| Прогрессия ландшафта | отложено |
| **MapShell** (карта = весь экран, вызовы поверх) | **MVP shell готов**; launcher, overlays разделов, landscape и native QA впереди |

---

## Закрытые этапы (сводка)

| Этап | Дата (лог) |
|------|------------|
| Auth + cloud save | 2026-05-18 |
| Cleanup markers + placement | 2026-05-19 |
| Phase 2 UGC | 2026-05-23 |
| Moderation in-app | 2026-05-24 |
| Shop + avatars + onboarding | 2026-06-03 |
| Dom + help spots + sort game | 2026-06-15 |
| Bond stages + shop equip | 2026-06-15 |
| Tutorial + weekly + story + consumables + useHomeScreen | 2026-06-16 |

Детали: `CHANGELOG.md`.

---

## Отложено

| Тема | Заметки |
|------|---------|
| Расширение пилота | Preview готов |
| Confirm deep link | Sign in вручную |
| 3D в preview APK | Блокер mass tilt |
| AI на фото | Не MVP |
| Документация | `docs/`, roadmap, backlog и changelog версионируются; личные планы остаются локальными |

---

## Правила работы

1. Одна петля за спринт.
2. Коммит перед большой задачей; `experiment/…` для риска.
3. Миграция → `supabase/migrations/` + SQL Editor.
4. Закрытое — в `CHANGELOG.md` (дата, категория, commit).
5. В чат агенту: «фаза N, см. BACKLOG + CHANGELOG».
