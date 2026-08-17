# Earthity — бэклог и контекст проекта

Справочник для следующих итераций. Пункты сгруппированы по ожидаемой сложности.

**Миссия (кратко):** смотри вокруг → действуй → видишь пользу себе и среде → прогресс в игре. **Scope сейчас:** этап 3.5 — консолидация текущих seed-механик, first-session UX и надёжности наград; cleanup + пилот на prod **на паузе**.

**Карта фаз:** `ROADMAP.md`  
**Лог выполненного (дата, версия, протокол):** `CHANGELOG.md`  
**Документация (продукт, питч, бизнес):** `docs/README.md` (локально, не в git)  
**Идеи без сроков:** `frankintsugi.ini`  
**Фото / антиспам UGC:** `docs/SUPABASE.md` (локально)

> Актуальный технический снимок: `docs/CURRENT_STATE.md`. Нижние исторические
> разделы бэклога сохраняют контекст решений и могут отставать от кода.

---

## Сейчас в фокусе (этап 3.5 — консолидация)

См. `ROADMAP.md`. Пилот (фаза 1) **на паузе** — ждём расширения тестеров.

**Недавно закрыто (июль–август 2026, см. `CHANGELOG.md`):**

- [x] Механический tutorial на карте (мусор → награда → существо → корм)
- [~] Tutorial 2.0: пробуждение с Евой, progressive disclosure и честная учебная симуляция внедрены; native first-session smoke и контекстный урок верстака [ ]
- [x] Story-квесты: white fox, bumblebee, animon (+ задел raccoon sit)
- [x] Weekly quests (2/неделю, понедельник)
- [x] Consumables: Хвост Галлеи / Дрон Флоры (15 мин, UI + overlay)
- [x] `useHomeScreen()` — оркестрация Home вынесена из `index.tsx`
- [x] Map hook hygiene (stable props, spawn refs, debounced cleanup fetch)
- [x] MapLibre MapShell: overlays инвентаря, магазина и Дома
- [x] День/ночь, небо, небесные тела, облачная дымка и water shader prototype
- [x] 3D Home builder: общий Canvas, footprint, поворот, floor/wall/ceiling/surface
- [x] Энергия и offline-rest через кровать

**Текущий приоритет:**

1. Native visual QA 3D-комнаты и MapLibre performance smoke.
2. Builder move со stable ID и undo.
3. Полный progression smoke нового игрока до кровати и верстака.
4. Save/cloud safety и server-authoritative cleanup reward перед пилотом.

**Исторический приоритет существ (в основном закрыт):**

1. [x] Индикатор «уровня связи» для всех видов (2D dots + progress + подсказка) в попапе и дневнике — `getCreatureCareStage`, `CreatureCareStage`
2. [x] Рост по `careDiary.interactions` (данные пишутся; пороги `[0,1,3,6,10]`)
3. [ ] Preload / MapAR — **после** появления GLB на стадию
4. [x] `resolveCreatureARAppearance` подключён к AR-оверлею — `useHomeMapArObjects`
5. [ ] Проверка на **native dev build**, сейв + облако dev (несколько циклов ухода + story save)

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
| Главный экран | `useHomeScreen()` + `index.tsx` (layout), `components/home/`, хуки `lib/home/` |
| Карта / гео | MapLibre Native, `expo-location`; Google Maps — legacy fallback |
| 3D / AR | R3F: игрок и существа на карте + отдельный demand-driven Canvas Дома |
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
- [x] **Composer-hook Home:** вся оркестрация экрана в `lib/home/useHomeScreen.ts`; `index.tsx` — gate + JSX (`9fcd21b`).
- [x] Обработчики квестов и UI деталки квеста (`complete`, выбор карточки, фразы, шаги) — `lib/home/useHomeQuestFlow.ts`.
- [x] Вынести `homeMapLayerProps` и связанный колбэк спавна в хук (`lib/home/useHomeMapLayerProps.ts`); действия попапа существа — `lib/home/useHomeCreatureCareActions.ts`.
- [ ] Если захотеть убрать «запасные» `LANGS.en` / `'en'` в хуках до выбора языка — понадобится либо разнести хуки по вложенным компонентам после гардов, либо отложенная инициализация (сложнее по правилам хуков).
- [ ] Статистика: экран `stats` скрыт из таббара; в профиле своя вкладка «статистика» — привести к одному сценарию навигации или общему компоненту.
- [ ] Плагин `expo-notifications` в `app.json` / конфиге — сверка с документацией SDK при подготовке релизной сборки.
- [ ] **GLB-ассеты** — ~~открытый вопрос~~ **закрыто:** один `test_wolf1.glb` для нативного 3D; остальные удалены локально.
- [~] **MapShell** — full-height карта, HUD и launcher готовы; Дом, инвентарь и магазин открываются sheets поверх карты. Landscape и native UX/visual QA ещё впереди. См. § «Режим полной карты», `.cursor/plans/full_map_mode.plan.md`.
- [ ] Карта: «спокойный» общий вид (стиль карты, полигоны, HUD) — **пошаговый план** в конце файла («Карта: спокойный общий вид»). Ландшафт/декор — отдельная идея «прогрессия ландшафта» (см. там же). **Prerequisite для Full Map.**

## Тяжело

- [~] Группировка табов / «меню вместо Home»: раскрывающаяся «Земля» работает как launcher; инвентарь и магазин перенесены в overlays. Остальные разделы мигрируют по одному.
- [ ] ~~Разбиение гигантского состояния главного экрана на reducer + контекст~~ — **частично:** `useHomeScreen()` закрывает оркестрацию; reducer — только если снова раздуется.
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
| 6 | **MapShell** | Целевой основной UX: карта на весь экран; разделы — overlay/FAB. После calm-map prototype. |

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
| 1 | **Стадии существ** | AR + 2D bond ✅; GLB-ступени — [ ] |
| 2 | Daily / **weekly** | ✅ `dailyQuests`, `weekly-engine`, `daily.tsx` |
| 3 | Крафт / апсайклинг + **consumables** | ✅ рецепты, activate, `activeBuffs`, overlay |
| 4 | **Tutorial** (first session) | [~] Tutorial 2.0 vertical slice; native UX-smoke и station lessons [ ] |
| 5 | **Story-квесты** (лиса, шмель, анимон…) | ✅ MVP; raccoon — задел |
| 6 | POI карты (не cleanup) | отдельная таблица или статические зоны |
| 7 | Пуши | `expo-notifications`, `lib/notifications.ts` — [ ] must P0 |

**Текущий roadmap:** консолидация MapShell, 3D Home builder, progression smoke и save safety — см. `ROADMAP.md` и `docs/CURRENT_STATE.md`.

---

## Социал и кооп (фаза 4 — см. ROADMAP)

- [ ] **Чат между игроками** — activity/raid канал + report; Supabase Realtime или аналог; модерация
- [ ] **Сбор в группы** — локальная activity (уборка/help): создать → присоединиться → общий статус
- [ ] **Рейды** — `cleanup_spots.status = in_raid`, progress bar района (не solo-лидерборд)

---

## Крафт — расходники (фаза 3–4 — см. ROADMAP)

Одноразовые lore-предметы, **15 мин**, исчезают при активации:

| ID (черновик) | Название | Эффект |
|---------------|----------|--------|
| `galleys_tail` | **Хвост Галлеи** | Сбор ресурсов и корма без дистанции (как DEV bypass); **не** cleanup / **не** creature care |
| `flora_drone` | **Дрон Флоры** | Уход за существами без дистанции; **не** resource spots |

- [x] Рецепты + `crafted` / consumable use + buff timer в сейве (`activeBuffs`, `consumables.ts`, `inventory.context`)
- [x] UI активации в инвентаре и крафте; i18n; overlay на карте (`MapActiveBuffsOverlay`)
- [ ] Анти-чит consumables на сервере → P4

---

## Карта — tilt обязателен (будущее)

- [ ] **3D_Tilt как основной режим карты** в release (снять three rollback в preview APK)
- [ ] 2D — fallback / экономия батареи

---

## Дом — таймеры квестов — **сделано**

- [x] `homeQuestCompletedAt`, интервалы: daily (5,7,8,9) / 3 суток (6,10)
- [x] Без ручного «новые квесты»; блок «Следующие задания» с обратным отсчётом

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

4. **Полигоны «зелёных зон»**  
   [x] Случайный пятиугольник вокруг игрока удалён вместе с мёртвой геометрией: он не был связан с биомом или действием. Возвращать зоны только по реальным данным (парки/GeoJSON) либо как результат понятной игровой механики.

5. **Иерархия HUD поверх карты**  
   [~] Верхний HUD компактен; управление слева и ресурсы справа сворачиваются и раскрываются вниз. Проверить на Android, узких экранах и при активных story/tutorial overlays.

   [x] Масштаб ограничен игровым диапазоном `14…19.5`; после background/resume восстанавливается последняя стабильная камера без zoom-out к миру.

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

---

## Режим полной карты (MapShell) — целевой UX после Этапа 0

**Статус (август 2026):** карта занимает весь Home, HUD и угловые панели лежат поверх, quest-list под картой убран. Раскрывающаяся «Земля» работает как launcher; Дом, инвентарь и магазин открываются высокими sheets поверх сохранённой карты. Landscape и полный native smoke ещё впереди.

**Vision:** карта занимает **весь экран** и остаётся главным интерактивом (pan, zoom, маркеры, AR-объекты, story/cleanup). Остальные петли — **вызов поверх**, не смена «главного» экрана:

- FAB / radial / dock: Дом, инвентарь, магазин, daily, профиль…
- Контент раздела — **sheet**, **modal** или **side panel** (карта не unmount).
- Tab bar — скрыт или свёрнут в «ещё»; push / deep link → sheet поверх карты.

**Следующая визуальная фаза после shell:** specular-блик воды переведён в первый
гибридный MapLibre + Skia shader-прототип (ограниченная маска, пересчёт после
камеры, без JS-анимации), а мягкая облачная дымка уже проходит из неба немного
ниже горизонта. Следом — визуальная калибровка day/night на Android и FPS/нагрев.

**Зачем (продукт):**
- North star «внимание на реальный мир» — карта всегда на экране.
- Естественная связка с **landscape** (HUD по краям).
- Меньше context switch: закрыл магазин — карта уже там.

**Не делать раньше:**
1. Calm map + HUD (§ «Карта: спокойный общий вид», шаг 5).
2. Стабильный FPS Map + `MapARScene` на полный viewport.
3. Решение по навигации (§ Средне: «Группировка табов / радиальное меню»).

**Слои (z-index ↑):**

| Слой | Содержимое | Файлы сейчас |
|------|------------|--------------|
| 0 | Map tiles | `WorldMap.tsx`, `HomeScreenMapSection.tsx` |
| 1 | Маркеры, placement | `HomeMapLayer.tsx` |
| 2 | AR / 3D | `MapARScene.tsx` |
| 3 | Map HUD | `HomeMapControls.tsx`, `MapActiveBuffsOverlay.tsx` |
| 4 | Resource strip | `HomeResourceStrip.tsx` |
| 5 | **Action launcher** | раскрывающаяся «Земля» → routes / overlays |
| 6 | Sheets / modals | как `CleanupSpotSheet`, `TutorialOverlay` |

**Рефактор маршрутов (черновик):** `index` = MapShell; разделы → modal / `overlays/*`; `MapShellProvider` (location, mapRef, `openOverlay`).

**Связанные задачи:** радиальное меню (§ Средне); MapShell должен адаптироваться к portrait и landscape, а lock ориентации применяется только к отдельным сценам при необходимости.

**Оценка:** 1–2 спринта (shell + launcher + 2–3 overlay) после prerequisites; все табы — ещё ~1 спринт.

**План агента:** `.cursor/plans/full_map_mode.plan.md`
