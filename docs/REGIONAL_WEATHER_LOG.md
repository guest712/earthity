# Региональная погода — журнал внедрения

## 2026-08-26 — Weather MVP

### Реализовано

- Typed `RegionalWeather` и нормализация WMO-кодов.
- Current weather по округлённой GPS-позиции.
- Настраиваемые base URL и API key.
- 20-минутный throttle, 6-часовой AsyncStorage cache и AppState lifecycle.
- Композиция погоды с solar palette без изменения положения небесных тел.
- Плотность/цвет/скорость облаков от cloud cover и wind.
- Skia rain/snow path, fog veil, подавление Солнца, Луны и звёзд облаками.
- Погодная яркость MapLibre, приглушение отражений и усиление водной ряби в дождь.
- DEV preview всех основных состояний.
- Кликабельная атрибуция источника.
- Pure Stage 0 проверки parser, preview и weather/solar composition.

### Изменённые файлы

- `lib/world/regionalWeather.ts`
- `lib/world/useRegionalWeather.ts`
- `components/map/MapAtmosphereOverlay.native.tsx`
- `components/map/MapAtmosphereOverlay.web.tsx`
- `components/home/HomeScreenMapSection.tsx`
- `components/home/HomeScreenDevTools.tsx`
- `app/(app)/(tabs)/index.tsx`
- `scripts/stage0-logic-smoke.js`
- `.env.example`

### Ошибки в ходе работы

1. Первый TypeScript-прогон после добавления атмосферы сообщил две ошибки
   `TS2554: Expected 3 arguments, but got 1` для локальной функции `clamp`.
   Причина: новые opacity-формулы использовали её как однопараметрическую.
   Исправлено явными границами `0, 1`; runtime не запускался с ошибочным кодом.
2. Первый общий documentation patch остановился на несовпавшем якоре
   `CHANGELOG.md`, потому что предыдущая часть того же patch уже добавила новый
   верхний раздел. Новые документы и changelog сохранились; `CURRENT_STATE` и
   navigator были дописаны отдельным patch после повторного чтения. Код не пострадал.
3. Встроенный web-verifier отказался открывать вручную собранный длинный current
   URL как `not safe to open`. Базовый официальный JSON endpoint успешно проверен
   через ссылку из документации; контракт current-полей подтверждён самой API docs.

### Проверки

```text
npx tsc --noEmit       — PASS после исправления clamp
npm run stage0:check   — PASS
npm run lint           — 0 errors; 12 прежних warnings вне погодного кода
```

### Обязательный native QA

- Проверить `REAL` по фактической погоде и DEV previews всех семи состояний.
- Измерить FPS/температуру для `RAIN`, `SNOW`, `STORM` на Nothing Phone 3.
- Проверить background/resume до и после 20-минутного интервала.
- Проверить offline start с кешем и без кеша.
- Проверить читаемость Солнца/Луны при переменной облачности.
