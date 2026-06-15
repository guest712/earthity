# Earthity — бэклог и контекст проекта

Справочник для следующих итераций. Пункты сгруппированы по ожидаемой сложности.

**Миссия (кратко):** смотри вокруг → действуй → видишь пользу себе и среде → прогресс в игре. **Scope сейчас:** фаза 3 — **стадии существ** (локальный dev); cleanup + пилот на prod **на паузе**.

**Карта фаз:** `ROADMAP.md`  
**Документация (продукт, питч, бизнес):** `docs/README.md`  
**Идеи без сроков:** `frankintsugi.ini`  
**Фото / антиспам UGC:** `docs/SUPABASE.md`

---

## Сейчас в фокусе (фаза 3 — стадии существ)

См. `ROADMAP.md`. Пилот (фаза 1) **на паузе** — ждём расширения тестеров.

**Приоритет спринта (3D отложен — сначала data/UI на 2D):**

1. [x] Индикатор «уровня связи» для всех видов (2D dots + progress + подсказка) в попапе и дневнике — `getCreatureCareStage`, `CreatureCareStage`
2. [x] Рост по `careDiary.interactions` (данные пишутся; пороги `[0,1,3,6,10]`)
3. [ ] Preload / MapAR — **после** появления GLB на стадию
4. [x] `resolveCreatureARAppearance` подключён к AR-оверлею — `useHomeMapArObjects`
5. [ ] Проверка на **native dev build**, сейв + облако dev (несколько циклов ухода)

**Задел в коде:** `lib/shared/types.ts` (`ARModelStage`, `stages`), `lib/shared/game-engine.ts` (`resolveCreatureARAppearance`, `getCreatureCareStage`), `components/home/CreatureCareStage.tsx`, `MapARScene`, `careDiary` в `EarthitySave`.

**Не в этом спринте:** отдельные GLB на каждую стадию (опционально позже), миграции Supabase, preview APK.

---

## Пилот — на паузе (фаза 1)

Ждём расширения круга тестеров. Infra готова, цикл проверен вручную.

- [x] Dev/prod Supabase: `.env` → dev, EAS preview → prod
- [x] Миграции **006–011** на prod (фото, pending, Storage, claim)
- [x] E2E: метка+фото → аппрув → open → proof → pending_cleanup → cleaned → награда
- [x] Коммит + push `6722797` (Phase 2 UGC)
- [ ] Расширить пилот (5+ тестеров, чеклист)
- [ ] Новый preview build — **по запросу** тестеров
- [ ] Скриншоты в `README.md` (5 кадров)

**Dev-лог (май 2026):**

- [x] Локальный dev build (`npx expo run:android`) — работает
- [x] Логин на **dev** Supabase, сейвы отдельно от prod
- [x] **3D модель на карте** — работает в native dev

---

## Контекст (кратко)

| Область | Состояние |
|--------|-----------|
| Стек | React Native, Expo ~54, Expo Router, TypeScript |
| Данные | AsyncStorage + Supabase `saves` + `cleanup_spots`; sync `cloudSave.ts` |
| Auth | Supabase email/password; dev/prod проекты разделены |
| Главный экран | `index.tsx` + `components/home/`, хуки `lib/home/` |
| Карта / гео | `react-native-maps`, `expo-location` |
| 3D / AR | **Native dev:** `MapARSceneGate`, GLB игрока — **работает**. Preview APK: без three в бандле (`EAS_RELEASE_3D_ROLLBACK.md`) |
| Раздача | EAS `preview` APK → prod; локально — `expo run:android` → dev |
| i18n | `lib/i18n/`, 5 языков |

---

## Карта / cleanup_spots (общие метки мусора) — сделано

- [x] Таблица `cleanup_spots` + RLS (`supabase/migrations/002_cleanup_spots_rls.sql`).
- [x] `expires_at` — TTL 7 дней (`003_cleanup_spots_expires_at.sql`).
- [x] Клиент: `lib/supabase/cleanupSpots.ts`, `lib/home/useCleanupSpotsMap.ts`.
- [x] UI: маркеры на карте, placement (тап в радиусе ~80 м), sheet, лимит 3 active на пользователя.
- [x] «Убрал» чужую метку → `pending_cleanup` → аппрув → `cleaned` → claim награды (фаза 2).
- [x] Epic/rare/normal: `features/cleanupSpots/cleanupReward.ts` (возраст + дистанция от центра города).
- [x] SQL-функции множителя (`004_cleanup_reward_multiplier.sql`) — дублируют формулу TS; применить в Supabase вручную.
- [x] Проверено: два аккаунта видят одни метки; смена аккаунта не смешивает сейв (P1).
- [x] Пилот APK: карта, логин, сейв; чужая метка → «убрал» + награда (после RLS **005** и SHA-1 Maps).
- [x] Фикс ложного «3 active pins» при ошибке count / legacy `expires_at` (`cleanupSpots.ts` — нужен новый build).

## Карта / cleanup_spots — очередь

- [x] **Типы заданий на карте:** `kind = trash | help`, форма placement (описание + тип), миграция **014**
- [x] **Help без фото:** создание и отклик без камеры; награда от requester — позже («моя компания»)
- [x] **Ghost outdoor квесты убраны** с карты и из списка (стакан, сумка и т.д.) — только `cleanup_spots`
- [x] **Экран «Дом»:** вкладка `dom`, домашние квесты + placeholder 🏠 (3D позже)
- [ ] **Help — полный цикл:** отклики, чат/статус, награда от того, кому помогли
- [ ] **Регионы:** `game_regions` или конфиг городов вместо константы Berlin
- [ ] **Report + karma:** черновик локально `.E_plans_tasks/`
- [ ] **Рейды:** статус `in_raid`, группировка меток
- [ ] **Серверная награда:** Edge Function при clean (античит)

---

## Стадии существ (фаза 3) — в основном сделано

**Цель:** уход (вода/корм) → рост `careDiary.interactions` → видимая стадия/связь.

| # | Задача | Статус / файлы |
|---|--------|--------|
| 1 | AR-объекты для спавнов существ (не только игрок) | [x] `useHomeMapArObjects`, `HomeScreenMapSection`, `MapARScene` |
| 2 | `stages[]` в `CREATURES` (MVP: scale-ступени одного GLB) | [ ] данных пока нет; AR падает на `creature.model` |
| 3 | Индекс стадии из `careDiary` | [x] `resolveCreatureARAppearance` подключён (`useHomeMapArObjects:79`) |
| 4 | 2D «уровни связи» (работают без `stages`/`model`) | [x] `getCreatureCareStage`, `CreatureCareStage` |
| 5 | UI стадии | [x] `CreaturePopup.tsx`, `diary.tsx`, i18n `careStage*` |
| 6 | Сохранение / autosave | [x] `careDiary` в `EarthitySave` |
| 7 | Отдельные GLB на стадию | [ ] позже; не блокер MVP |

**Осталось:** реальные `stages[]` (GLB-ступени) для AR; прогон цикла «покормил → уровень вырос → перезапуск → сейв» на native dev build.

---

## Экономика / магазин аватаров — сделано

- [x] Вкладка **Магазин** (`shop.tsx`), листинги аватаров (`features/shop/`), стартовый выбор + разблокировка покупкой.
- [x] Покупка за `dobri`: confirm → списание → unlock → «надеть сейчас / позже» (`useShopScreen`, `shop.logic`).
- [x] Экипировка отражается в профиле и на карте (`save.avatar` → `userAvatarSource`).
- [x] Статус «надет» в магазине: бейдж ✓, имя аватара, блок повторной экипировки.

**Очередь:** новые категории товаров (рамки/титулы), баланс цен, другие стоки для `dobri`.

---

## Supabase / Auth / Cloud save — сделано

- [x] SDK `@supabase/supabase-js`, клиент `lib/supabase/client.ts` (AsyncStorage-сессия).
- [x] Вход / регистрация / выход, ошибки на экране login, редирект без сессии.
- [x] Таблица `saves` + RLS (select/insert/update own row).
- [x] Pull при входе (`CloudSaveGate`, `reconcileCloudSave`), push при autosave.
- [x] Защита от затирания облака пустым локальным сейвом; pull при «local empty + cloud has progress».
- [x] Проверено: очистка хранилища → вход → прогресс из облака без онбординга.

---

## Supabase / Auth / Cloud save — очередь (по приоритету)

**P1 — сделать до широкого теста или общего устройства**

- [x] **Logout / смена аккаунта:** при `signOut` — `clearLocalGameSave` + `clearCloudSyncUserBinding`; при reconcile с другим `user_id` — сброс локали до merge. Автосейв home не пишет без `accessToken`.

**P2 — prod (частично закрыто для пилота)**

- [x] **Отдельные проекты** Supabase: dev (`.env`) + prod (EAS preview secrets).
- [x] **Confirm email** на prod + Resend SMTP.
- [ ] **Polish confirm:** deep link автовход (`earthity://auth/callback`, PKCE) — **отложено**; см. «Отложено».
- [ ] Сверка **RLS** на `saves` после любых миграций.
- [ ] Отдельные тексты ошибок cleanup в UI (не generic «Could not save marker»).

**P3 — cleanup (не блокирует релиз)**

- [x] Удалить мёртвый REST-auth: `lib/api/authLogin.ts`, `lib/api/client.ts`, `lib/auth/tokenStorage.ts` (заменены Supabase SDK).
- [ ] Убрать или сократить dev-логи `[cloudSave]` в production-сборке (оставить только `__DEV__` — уже так; при желании единый флаг).

**P4 — когда появятся рейтинги / мультиплеер**

- [ ] **Валидация сейва на сервере** (Edge Function или триггер): лимиты dobri/xp, схема `EarthitySave`, защита от подделки JSON с клиента.
- [ ] **Конфликт двух устройств offline:** осознанная стратегия (last-write-wins сейчас; позже merge или version counter в `saves`).

---

## Просто

- [x] Вынести из `index.tsx` мелкие самостоятельные хуки: кулдаун действий, бонус добриков за уровень, трекинг прогулки для дейликов, дыхание анимации для попапа существа, запрос разрешений на уведомления при монтировании, списки квестов (active / filtered / locked).  
  Файлы: `lib/home/useActionCooldown.ts`, `useLevelUpDobriBonus.ts`, `useDailyWalkTracking.ts`, `useHomeBreathAnimation.ts`, `useRequestNotificationsOnMount.ts`, `useHomeQuestLists.ts`.
- [x] `npm run i18n:check` (tsc) после рефакторинга главного экрана — ок.
- [x] `expo lint` прогнан: **0 errors**, работу не блокирует; список warning зафиксирован ниже в разделе «Предупреждения ESLint».
- [x] Экран выбора языка на Home — компонент `components/home/HomeLanguagePicker.tsx`; полоска ресурсов — `components/home/HomeResourceStrip.tsx`; синхронизация состояния при DEV-сбросе — `lib/home/syncHomeBootstrapFromEarthitySave.ts`.
- [ ] При необходимости — один общий barrel `lib/home/index.ts` (экспорт хуков), **только если** станет удобнее импортам; иначе не обязателен.

## Средне

- [x] Разгрузка `index.tsx`: колбэки начальной загрузки / фокуса и снимок для автосейва вынесены в `lib/home/useHomeScreenPersist.ts` (внутри по-прежнему `useHomeSaveSync`).
- [x] Обработчики квестов и UI деталки квеста (`complete`, выбор карточки, фразы, шаги) — `lib/home/useHomeQuestFlow.ts`.
- [x] Вынести `homeMapLayerProps` и связанный колбэк спавна в хук (`lib/home/useHomeMapLayerProps.ts`); действия попапа существа — `lib/home/useHomeCreatureCareActions.ts`.
- [ ] Если захотеть убрать «запасные» `LANGS.en` / `'en'` в хуках до выбора языка — понадобится либо разнести хуки по вложенным компонентам после гардов, либо отложенная инициализация (сложнее по правилам хуков).
- [ ] Статистика: экран `stats` скрыт из таббара; в профиле своя вкладка «статистика» — привести к одному сценарию навигации или общему компоненту.
- [ ] Плагин `expo-notifications` в `app.json` / конфиге — сверка с документацией SDK при подготовке релизной сборки.
- [ ] **GLB-ассеты** — ~~открытый вопрос~~ **закрыто:** один `test_wolf1.glb` для нативного 3D; остальные удалены локально.
- [ ] Карта: «спокойный» общий вид (стиль карты, полигоны, HUD) — **пошаговый план** в конце файла («Карта: спокойный общий вид»). Ландшафт/декор — отдельная идея «прогрессия ландшафта» (см. там же).

## Тяжело

- [ ] Группировка табов / «меню вместо Home» (радиальное меню и т.п.) — дизайн и навигация; затронет `app/(tabs)/_layout.tsx` и UX всех разделов.
- [ ] Разбиение гигантского состояния главного экрана на reducer + контекст (или feature-слайс) без регрессий автосейва.
- [ ] Минимальный набор тестов: `game-engine`, нормализация сейва, хуки спавнов/ресурсов.
- [x] EAS проект привязан (`app.json` → `extra.eas.projectId`, owner).
- [x] `eas.json` + `docs/DISTRIBUTION.md` + `docs/EAS_RELEASE_3D_ROLLBACK.md`.
- [x] Секреты EAS (preview): Supabase + `GOOGLE_MAPS_API_KEY`; успешный `eas build -p android --profile preview`.
- [x] SHA-1 **upload** keystore (EAS Credentials) в Google Cloud — не debug.keystore с ПК.

## Высший уровень

- [x] ~~Бэкенд / аккаунты / синхронизация прогресса между устройствами.~~ **MVP готов** (Supabase Auth + `saves`); см. очередь P1–P4 выше.
- [ ] Анти-чит и валидация прогресса на сервере (если появится мультиплеер или рейтинги) → **P4** в разделе Supabase.
- [ ] Наблюдаемость: crash reporting, аналитика воронок без нарушения приватности.

---

## Фаза 0 — порядок в репо (см. ROADMAP) — закрыто

- [x] Коммит EAS/Hermes gate + distribution (`2618556`).
- [x] `docs/SUPABASE.md`: миграции 001–**005**, таблицы, `.env`.
- [x] `.env.example`.
- [x] Preview APK + Phase 2 UGC E2E на prod.
- [ ] Скриншоты в `README.md` — при возобновлении пилота.
- [x] Удалить мёртвый REST-auth.
- [x] GLB: `test_wolf1.glb` для native 3D dev.

---

## Отложено (не в текущем спринте)

| # | Тема | Заметки |
|---|------|---------|
| 0 | **Расширение пилота** | Preview APK + prod готовы; ждём тестеров |
| 1 | **Confirm deep link / автовход** | Код: `lib/auth/*`, `app/auth/callback`. Sign in вручную после confirm |
| 2 | **Репутация домена / Resend** | Только транзакционные письма; поддомен `mail.*` — по желанию позже. |
| 3 | **3D в preview/release APK** | Dev native — **работает**; preview по-прежнему без three в бандле |
| 4 | **Прогрессия ландшафта** | Декор привязан к прогрессу игрока, не «деревья сразу» — см. конец файла. |
| 5 | **Статистика:** дубль `stats` vs профиль | Низкий приоритет. |

---

## Repo hygiene (лишнее вне git / мёртвый код)

| Что | Действие |
|-----|----------|
| `dist-export-test/`, `dist-export-test2/` | В `.gitignore` — не коммитить |
| ~~`lib/api/*`, `tokenStorage.ts`~~ | **Удалено** |
| ~~`hello-wave`, `external-link`, `collapsible`, `parallax-scroll-view`, `themed-*`~~ | **Удалено** (шаблон Expo, не использовались) |
| ~~`PlayerModelPreviewPanel.tsx`~~ | **Удалено**; 3D-тест через `three-test` |
| ~~`MapARScene.empty.tsx`, `lib/flags/releaseBundle3d.ts`~~ | **Удалено** — Gate возвращает `null` в release |
| `scripts/merge-wolf-anims.mjs` | Одноразовый пайплайн GLB — оставить в `scripts/` |
| `.E_plans_tasks/` | Локальные заметки — в `.gitignore`, не на GitHub |

---

| # | Петля | Статус |
|---|--------|--------|
| 1 | **Стадии существ** | **← спринт** |
| 2 | Daily / weekly | `features/dailyQuests/` |
| 3 | Крафт / апсайклинг | `features/crafting/`, `craft.tsx` |
| 4 | POI карты (не cleanup) | отдельная таблица или статические зоны |
| 5 | Пуши | `expo-notifications`, `lib/notifications.ts` |

Идеи: `frankintsugi.ini` — не дублировать сюда простынёй.

## Заметки

- Рефакторинг главного экрана идёт **инкрементально**: сначала утилитарные хуки с минимальными зависимостями, затем связка с сохранением и UI-оркестрация.
- Предупреждения lint **не мешают** продолжать разработку; большинство завязано на **3D / react-three-fiber** и разумно чистить при следующем заходе в AR-сцену (или точечно отключать правило для `*.tsx` с R3F).
- Центр epic для множителя: **52.52, 13.405** (Berlin) — `cleanupSpot.constants.ts`.
- **Стадии:** `resolveCreatureARAppearance` подключён к AR-оверлею; в 2D рост показан через «уровни связи» (`getCreatureCareStage`). Дальше — реальные GLB-ступени.
- Пилот не блокирует локальную работу над AR/стадиями.

---

## Предупреждения ESLint (`npm run lint` / `expo lint`)

Снимок на момент последнего прогона: **38 warnings, 0 errors**. Exit code 0.

### Быстро правится (не 3D)

_Пусто — последняя зачистка: `HomeMapLayer` import/no-duplicates, `MapARScene` unused import._

### 3D / AR — вернуться при доработке сцены

| Файл | Правило | Суть |
|------|---------|------|
| `components/map/MapARScene.tsx` | `import/first`, `react/no-unknown-property`, … | R3F |
| `components/three/CubePlaceholder.tsx` | `react/no-unknown-property` | R3F |
**Техдолг (низкий приоритет):** R3F eslint-disable или конфиг `@react-three/fiber` при следующем заходе в AR.

---

## Карта: спокойный общий вид (пошагово)

Цель следующих сессий: меньше визуального шума у базового слоя карты. Точки входа: `components/map/WorldMap.tsx`, `components/home/HomeScreenMapSection.tsx`, `components/map/MapARScene.tsx`.

### A — «Спокойный» общий вид

1. **Зафиксировать целевое состояние**  
   Выписать для себя приоритет: что главное читается всегда (игрок / активный объект), что вторично (остальные спавны, POI карты).

2. **Стилизовать тайловую карту (Google Maps)**  
   ~~Добавить `customMapStyle`~~ — **уже есть** `CALM_STANDARD_MAP_STYLE` в `WorldMap.tsx`; при необходимости подкрутить JSON.

3. **Согласовать стиль с режимами**  
   Отдельно или общим пресетом: `standard` и `satellite` — решить, нужен ли мягкий оверлей (полупрозрачность не делают на самой карте, но можно тонировать через стиль там, где применимо).

4. **Полигоны «зелёных зон» (опционально, без 3D)**  
   Статический **GeoJSON** или ручные `Polygon` в `HomeMapLayer`: полупрозрачная зелёная заливка (`SHOW_SOFT_GREEN_ZONE_POLYGON`). Проверка FPS при pan/zoom.

5. **Иерархия HUD поверх карты**  
   Полоска ресурсов, кнопки режима карты, компас — не пересекаются; `HomeMapControls` уже сворачивается.

6. **Полировка только после прогона на Android**  
   Снимок экрана до/после, один релиз критичных регрессий (жесты карты, тап по маркеру).

---

## Идея: прогрессия ландшафта (отложено)

**Статус (май 2026):** прототип «декоративные деревья сразу на карте» **удалён из кода** — шумил визуально и не нёс игровой смысл. Не показывать декор по умолчанию.

**Что было в прототипе (для истории):**
- InstancedMesh (конус + цилиндр) в `MapARScene`, ~28 точек в радиусе ~380 м от игрока.
- Генерация координат при смене `region`, проекция через `pointForCoordinate`.
- DEV-тоггл «map decor trees». Файлы сняты: `MapDecorTrees`, `buildMapDecorTreeCoordinates`, `mapDecorConfig`, `useMapDecorTreeCoordinates`.

**Куда двигаться (прогрессия, не декор ради декора):**

1. **Декор = награда за действия** — деревья/кусты появляются после cleanup в радиусе («зона озеленела»), а не при старте сессии.
2. **Уровни ландшафта** — привязка к `xp` / deeds / стадии существа: пустая карта → редкие акценты → «живой» квартал вокруг игрока.
3. **Связь с cleanup UGC** — cleaned spot оставляет визуальный след (полигон или 3D-акцент); epic tier — заметнее.
4. **Производительность** — instancing или один GLB; Canvas `frameloop` только при активных AR-объектах + декор; лимит N в viewport.
5. **Не конкурировать с gameplay** — маркеры cleanup и игрок всегда читаются; декор ниже z-index, приглушённые цвета.

**Точки входа при возврате:** `MapARScene` (тип `ARObject` или отдельный слой), `HomeMapLayer` (полигоны), save/cloud — поле «landscape level» или производное от stats.

После блока **A** — отдельная итерация прогрессии ландшафта, когда будет механика «за что растёт мир».
