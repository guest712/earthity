# Earthity — текущее состояние

Актуально на **26 августа 2026**. Этот файл — первый источник для следующей
рабочей сессии. История находится в `CHANGELOG.md`, планы — в `ROADMAP.md` и
`EARTHTY-BACKLOG.md`.

## Что фактически работает

- Основной мировой экран — full-screen MapShell на MapLibre.
- Инвентарь, магазин, достижения и дневник открываются overlays без размонтирования карты.
- Дом — полноэкранная игровая сцена поверх карты (`HomeSceneOverlay`), а не
  карточка в sheet. 3D-комната занимает viewport; HUD/строительство/станции —
  overlay. Canvas монтируется только пока Дом открыт.
- GPS bootstrap использует cached/live позицию пользователя без ложного Берлина.
- Карта имеет наклон, горизонт, день/ночь, Солнце, Луну, звёзды, облачную дымку
  и экспериментальный водный shader-overlay.
- Реальная региональная погода по GPS управляет облачностью, ветром, осадками,
  туманом и видимостью небесных объектов; есть cache/offline fallback и DEV preview.
- 3D-существа отображаются через общий R3F-слой; PNG остаются 2D-маркерами.
- Уход за существом и первая аномалия открываются в общем полноэкранном
  encounter-контейнере с отдельной лёгкой 3D-сценой; native QA ещё не пройден.
- Tutorial 2.0 с Евой, feature gates и восстановлением шага внедрён.
- Цифровой мусор и verified cleanup разведены по наградам.
- Энергия тратится на цифровые действия; Дом и кровать поддерживают offline regen.
- Дом содержит 3D builder 6×5 с footprint, вращением, полом, стеной, потолком и
  размещением малых предметов на кухонной столешнице. Перемещение сохраняет
  stable ID (`moveRoomItem`); ошибка записи откатывает комнату.
- Сад, компостер, верстак и парфюмерный стол используют сохранённые jobs и stable IDs.
- В DEV-панели работает Scenario Lab: именованные checkpoints для пяти
  одноразовых tutorial/energy/home/achievement/story событий, repeat, assertions,
  безопасный event log и восстановление исходного локального сейва.

## Текущие технические ворота

1. Native visual QA полноэкранного Дома: canvas/safe area, orbit/pitch/zoom,
   move без смены ID, станции, сад, камера карты после выхода, 10 циклов
   открыть/закрыть. Журнал: `docs/HOME_FULLSCREEN_REWORK_LOG.md`.
2. Полный smoke нового игрока: tutorial → digital trash → Дом → кровать → верстак.
3. Release-профилирование MapLibre + atmosphere + water + R3F на среднем Android.
4. Безопасность сейва: конфликт двух устройств и server-authoritative cleanup reward.
5. Native QA всех пяти checkpoints Scenario Lab, включая repeat/restore и блокировку
   при активном Supabase token. Журнал: `docs/DEV_SCENARIO_LAB_LOG.md`.
6. Native weather QA: REAL/RAIN/SNOW/STORM, background/cache и температурный
   профиль Nothing Phone 3. Журнал: `docs/REGIONAL_WEATHER_LOG.md`.

## Состояние записей

- `CHANGELOG.md` ведётся и содержит подробные записи до 2026-08-26.
- `ROADMAP.md`, `EARTHTY-BACKLOG.md` и `.cursor/plans/*` существуют.
- Baseline июля–августа: ветка `snapshot/2026-08-17` (`7d6a11c`).
- 26 августа: региональная погода, DEV Scenario Lab и полноэкранные встречи
  закоммичены поверх этого snapshot отдельными тематическими коммитами.
- Не в git: `artifacts/` (черновики 3D), `rootbound_chest` source/preview,
  пока модель не подключена в дом.

## Проверки

```text
npx tsc --noEmit       — проходит
npm run stage0:check   — проходит (smoke + named invariants в scripts/stage0-invariants.js)
npm run lint           — 0 errors; остаются R3F/legacy warnings
```

## Правило следующей сессии

Перед новой крупной механикой:

1. Прочитать этот файл и верх `CHANGELOG.md`.
2. Проверить `git status` и не затирать пользовательский diff.
3. Прогнать TypeScript и Stage 0 smoke.
4. После ручного native QA создать осознанный baseline commit отдельными группами.
