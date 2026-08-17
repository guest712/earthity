# Журнал: Дом как полноэкранная игровая локация

Журнал рефакторинга экрана Дома из «карточки внутри sheet» в отдельную
полноэкранную сцену поверх мировой карты. Формат записи — один проход на
секцию. Секреты, токены, `.env`, координаты пользователя и фотографии сюда не
попадают.

---

## Проход 0 — Базовое состояние (2026-08-16)

**Цель:** зафиксировать точку отсчёта до любых изменений.

### Изученные источники

- `docs/CURRENT_STATE.md`, верх `CHANGELOG.md`, `ROADMAP.md`.
- `app/(app)/(tabs)/dom.tsx`, `components/dom/DomMiniRoom.tsx`,
  `components/dom/DomRoomStage.tsx`, `components/dom/DomMiniRoomCanvas.*`.
- `features/homeRoom/homeRoom.logic.ts`, `homeRoomItems.ts`, `homeRoom.constants.ts`.
- `lib/home/useHomeRoom.ts`, `features/homeRoom/homeRoom.context.tsx`.
- `components/navigation/MapShellPanelModal.tsx`, `MapShellHomeOverlay.tsx`,
  `lib/map/MapShellOverlayContext.tsx`.
- Слои карты: `HomeScreenMapSection`, `EarthityMapLibreWorldMap.native`,
  `MapAtmosphereOverlay.native`, `MapLibreWaterShaderOverlay.native`,
  `MapARScene`, `MapLibreHomeMapLayer`, `WorldMap`.

### Git

Ветка `fix/map-ar-stable-rollback`, последний коммит `9fcd21b`. Рабочее дерево
содержит большой незакоммиченный diff (июль–август). Правило прохода: ничего из
чужого diff не откатывать, несвязанный рефакторинг не выполнять.

### Старое поведение (что было до рефакторинга)

| Область | Состояние |
|---------|-----------|
| Открытие Дома | `MapShellPanelModal` — bottom sheet с `marginTop: insets.top + 54`, backdrop 60 %. Карта видна по краям. |
| Композиция | `DomScreenTabs` (Дом / Сад / Задачи) + `DomMiniRoom` с заголовком, подзаголовком, канвасом `height ≈ 0.52 * screen` и длинным `ScrollView`-редактором под ним. |
| Режимы | Один переключатель «Редактировать». Каталог мебели и стили пола/стен постоянно раскрыты в скролле. |
| Перемещение предмета | `liftPlacedToGhost` вызывал `removeRoomItem` + `addCrafted`, затем `placeRoomItem` создавал **новый** stable ID. Предмет проходил через инвентарь. |
| Сад | Вкладка внутри того же sheet, делит layout с комнатой. |
| Станции | Вложенный нативный `Modal` внутри `Modal` overlay. |
| Камера | Состояние жило в `DomRoomStage`, сбрасывалось при каждом размонтировании (переключение вкладок, закрытие Дома). |
| Карта под Домом | `isObscured` глушил atmosphere / water / AR; MapLibre 15 FPS; Google-путь и пульсы маркеров не приостанавливались. |
| Сохранение | `useHomeRoom.persistRoom` — оптимистичный `setRoom` + debounce 400 мс, ошибка `updateSave` только логировалась. Откат отсутствовал. |

### Известные риски до начала

1. `liftPlacedToGhost` терял stable ID → ломались `garden.plants.containerId`,
   `compostJobs.binId`, `perfume.extractionJobs.tableId`, если предмет с job
   переместить (частично прикрыто проверкой `itemIsBusy`).
2. Предмет физически удалялся из сейва на время перемещения — падение или
   уход в background между «поднять» и «поставить» оставляли предмет только в
   инвентаре.
3. Ошибка `updateSave` приводила к расхождению UI и диска без отката.

### Проверки на старте

```text
git status      — большой незакоммиченный diff, зафиксирован
npx tsc --noEmit    — см. проход «Проверки»
npm run stage0:check — см. проход «Проверки»
```

Потери данных на этом проходе нет — изменений в коде не вносилось.

---

## Проход 1 — Полноэкранная сцена (2026-08-16, Opus)

**Цель:** вынести Дом из sheet в отдельную игровую локацию, не ломая сейв.

### Изменённые файлы (основные)

- `features/homeRoom/homeRoom.logic.ts` — `moveRoomItem`, `ignoreId` в preview/pick.
- `lib/home/useHomeRoom.ts` — rollback при ошибке записи.
- `components/dom/HomeSceneOverlay.tsx`, `HomeRoomScene.tsx`, `HomeSceneHud.tsx`,
  `HomeSceneSheet.tsx`, `HomeSceneItemCatalog.tsx`, `HomeGardenScene.tsx`.
- `components/dom/DomRoomStage.tsx`, `DomMiniRoomCanvas.native.tsx`.
- `components/navigation/MapShellHomeOverlay.tsx`, `app/(app)/(tabs)/dom.tsx`.
- `lib/map/MapShellOverlayContext.tsx` — `isMapCovered`.
- Карта: `HomeScreenMapSection`, `EarthityMapLibreWorldMap.native`,
  `MapLibreHomeMapLayer`, `WorldMap`.
- Удалены `DomMiniRoom.tsx`, `DomScreenTabs.tsx`.
- i18n: ключи `homeScene*`.
- `scripts/stage0-logic-smoke.js` — контракт mounts + move.

### Старое → новое

| Было | Стало |
|------|--------|
| Bottom sheet с канвасом ~52% экрана | Непрозрачный fullscreen overlay |
| `remove` + `place` при переносе, новый ID | `moveRoomItem`, тот же ID |
| Каталог в постоянном ScrollView | Sheet по кнопке «Предметы» |
| Сад — вкладка рядом с комнатой | Отдельная сцена, назад в комнату |
| MapLibre 15 FPS под любым overlay | 1 FPS, только когда Дом полностью кроет карту |

### Архитектурное решение

Дом не стал новой tab-страницей. Карта остаётся смонтированной под Modal.
Canvas Дома живёт только внутри overlay.

### Ошибка / обрыв

Работа прервалась на лимите API во время проверки `roomCanvasCameraZoom`.
Журнал и CHANGELOG этого прохода не были дописаны. Потери данных нет.

### Проверка на момент обрыва

`npx tsc --noEmit`, `npm run stage0:check`, lint 0 errors — проходили.

---

## Проход 2 — Камера, сейв при background, документация (2026-08-16)

**Цель:** закрыть хвост, на котором остановился проход 1.

### Изменённые файлы

- `features/homeRoom/homeRoom.logic.ts` — `roomCanvasCameraZoom(userZoom, width, height)`.
- `components/dom/DomMiniRoomCanvas.native.tsx` — zoom и hit-test делят обе оси.
- `lib/home/useHomeRoom.ts` — flush pending на `background`/`inactive`.
- `components/dom/HomeSceneOverlay.tsx` — ракурс камеры в session-ref, не внутри
  размонтируемого content.
- `scripts/stage0-logic-smoke.js` — portrait/landscape zoom.
- `CHANGELOG.md`, этот журнал, `docs/CURRENT_STATE.md`.

### Старое поведение

Zoom считался только от ширины. На landscape `halfH` сжимался, комната
обрезалась. Session-камера жила в `HomeSceneContent` и сбрасывалась при
каждом закрытии Дома. Debounce сейва мог не успеть на background.

### Новое поведение

- Portrait fullscreen: тот же width-fit, что у карточки той же ширины.
- Landscape: zoom ограничен высотой, сетка целиком в кадре.
- Повторное открытие Дома в той же сессии восстанавливает yaw/pitch/zoom.
- Pending `homeRoom` пишется при уходе в фон; ошибка записи откатывает UI.

### Ошибка

Stage0 assertion сравнивала portrait fullscreen с canvas 360×230 и падала
(`38.4 !== 32`). Причина: 360×230 упирается в высоту, 360×800 — в ширину.
Исправление: сравнивать с width-fit той же ширины (`designedZoom * 360/300`).

### Проверка

```text
npx tsc --noEmit       — проходит
npm run stage0:check   — проходит
npx expo lint          — 0 errors
```

Native smoke (карта → Дом → станции → сад → выход ×10) **не выполнялся**
в этой сессии: нет устройства в цикле агента.

### Риск, который остался

1. Native Google Maps под непрозрачным Modal всё ещё может крутить свой GL
   (нет API FPS, в отличие от MapLibre).
2. Ракурс камеры не пишется в сейв — после полного рестарта приложения
   снова изометрия по умолчанию. Это намеренно, schema не менялась.
3. Нужен ручной Android smoke по чеклисту в ТЗ.

Потери данных: нет. Save schema не менялась.

---

