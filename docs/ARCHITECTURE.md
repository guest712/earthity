# Earthity — архитектура

Технический обзор для разработчиков. **Миссия и scope продукта:** [PRODUCT.md](./PRODUCT.md) (north star vs MVP).

---

## Стек

| Слой | Технология |
|------|------------|
| Клиент | React Native 19, Expo ~54, Expo Router 6 |
| Язык | TypeScript |
| Карта | `@maplibre/maplibre-react-native`, `expo-location`; Google Maps — legacy fallback |
| 3D | `expo-gl`, `@react-three/fiber`, `@react-three/drei` — карта и отдельный Canvas Дома |
| GPU overlays | `@shopify/react-native-skia` — атмосфера, облака и экспериментальная вода |
| Локальное хранилище | `@react-native-async-storage/async-storage` |
| Бэкенд | Supabase (Auth + Postgres + RLS) |
| Сессия | Supabase client с AsyncStorage (`lib/supabase/client.ts`) |

**Платформы:** Android (приоритет), Web (отладка карты), iOS — позже.  
**Сборка:** Managed Expo; `android/` / `ios/` по prebuild при необходимости.

---

## Структура репозитория

```
app/                    # Экраны (file-based routing)
  (auth)/login.tsx
  (app)/(tabs)/         # index (Home), dom, shop, daily, …
components/
  home/                 # Home UI, cleanup, creature
  map/                  # WorldMap, MapARScene
  dom/, story/, tutorial/
features/               # Доменная логика
  cleanupSpots/, creatures/, quests/, inventory/, profile/
  storyQuests/, tutorial/, dailyQuests/, crafting/, shop/, dom/
lib/
  auth/, supabase/, storage/, i18n/, map/
  home/                 # useHomeScreen + хуки карты/Home (~25 файлов)
  shared/               # types, game-engine, storyQuest.types, *-engine
  shop/, tutorial/, dom/
hooks/                  # theme / color-scheme (Expo)
supabase/migrations/
assets/
```

**Конвенция:** `features/` — чистая логика и контексты; `lib/<screen>/` — screen hooks (`useHomeScreen`, `useShopScreen`, `useDomQuestScreen`); типы story — `lib/shared/storyQuest.types.ts` (единый источник).

---

## Навигация и auth gate

```
app/_layout.tsx
  └─ AuthProvider
       ├─ нет сессии → (auth)/login
       └─ есть сессия → (app)/(tabs)/...
            CloudSaveGate → reconcile cloud save
```

Файлы: `lib/auth/AuthContext.tsx`, `lib/supabase/cloudSave.ts`, `app/_layout.tsx`.

---

## Модель данных

### Локальный сейв — `EarthitySave`

Один JSON в AsyncStorage, тип в `lib/shared/types.ts`:

- Прогресс: `dobri`, `xp`, `deeds`, `completed` (квесты)
- Ресурсы: вода, корм, trash (plastic/glass/paper/bio)
- Аватар, имя, титулы, `careDiary`, `creatureMapSpawns`
- `dailyQuests`, `drops`, `crafted`, `resourceRespawnUntil`

Логика: `lib/shared/game-engine.ts`, `lib/storage/storage.ts`, `lib/storage/save.repository.ts`.

### Облако — `public.saves`

| Колонка | Назначение |
|---------|------------|
| `user_id` | PK, FK → auth.users |
| `data` | JSONB = EarthitySave |
| `save_version` | Версия схемы |
| `updated_at` | Для merge / отладки |

RLS: только свой `user_id`. См. [SUPABASE.md](./SUPABASE.md).

### Облако — `public.cleanup_spots`

Shared UGC на карте. Клиент: `lib/supabase/cleanupSpots.ts`, хук `lib/home/useCleanupSpotsMap.ts`.

| Поле / поведение | Смысл |
|------------------|--------|
| `status` | `open`, `in_raid`, `cleaned` |
| `expires_at` | TTL 7 дней |
| `latitude`, `longitude` | Позиция |
| `user_id` | автор метки |
| `cleaned_by` | кто отметил уборку |

RLS: автор удаляет свою; чужой — `mark_cleaned` → `cleaned`. Миграция **005** — SELECT для `cleaned_by`.

Награда при clean: `features/cleanupSpots/cleanupReward.ts` (синхрон с SQL `004`).

Документ `EAS_RELEASE_3D_ROLLBACK.md` описывает прежний rollback-путь. Текущее
рабочее направление — native MapLibre + R3F; release-профиль ещё требует отдельного QA.

---

## Поток: вход и сейв

```mermaid
sequenceDiagram
  participant App
  participant Local as AsyncStorage
  participant SB as Supabase saves

  App->>SB: signIn
  App->>SB: select saves where user_id
  alt cloud newer / local empty
    App->>Local: write EarthitySave from cloud
  else local has progress
    App->>SB: upsert on autosave
  end
  Note over App: signOut clears local + binding
```

---

## Поток: метка мусора

```mermaid
sequenceDiagram
  participant User
  participant Map as Home + WorldMap
  participant API as cleanupSpots.ts
  participant DB as cleanup_spots

  User->>Map: placement mode, tap in 80m
  User->>API: create (if active count < 3)
  API->>DB: insert open + expires_at
  Map->>API: fetch by bbox
  API->>DB: select open in region
  User->>API: mark cleaned
  API->>DB: update status
  App->>App: grant dobri/xp via cleanupReward
```

---

## Home — оркестрация

`app/(app)/(tabs)/index.tsx` — layout и gate (onboarding / tutorial / main).  
Сборка состояния: **`lib/home/useHomeScreen.ts`**.

| Хук | Роль |
|-----|------|
| `useHomeScreen` | composer: карта, story, tutorial bridge, dev, autosave wiring |
| `useHomeScreenPersist` | load/focus, autosave snapshot |
| `useHomeSaveSync` | debounced cloud push |
| `useHomeMapLayerProps` | пропсы карты, спавны |
| `useCleanupSpotsMap` | метки, placement, rewards |
| `useHomeQuestFlow` | домашние квесты (Dom) |
| `useHomeCreatureCareActions` | уход за существом |
| `useDailyWalkTracking` | метры для daily |

Карта: `HomeScreenMapSection` → `HomeMapLayer` → MapLibre world map + atmosphere,
water shader и `MapARSceneGate`. MapShell overlays сохраняют состояние карты и
снижают нагрузку скрытых слоёв.

### Дом — 3D builder

`MapShellHomeOverlay` монтирует Дом только пока overlay открыт. Комната использует
один `DomMiniRoomCanvas.native.tsx`: пол, стены, свет и все GLB находятся в общей
R3F-сцене с `frameloop="demand"`.

Сохранение `HomeRoomSave` поддерживает сетку 6×5, footprint 1×1/2×1, четыре
поворота и mount-типы `floor`, `wall`, `ceiling`, `surface`. Растения и jobs
ссылаются на stable placed-item IDs.

---

## i18n

- `lib/i18n/i18n.ts` — строки по языкам
- `lib/i18n/locale-strings.ts` — типы ключей
- `LanguageCode`: ru | de | uk | ar | en
- Проверка: `npm run i18n:check`

---

## Безопасность (текущее)

- Anon key в клиенте — норма для Expo; **обязателен RLS** на всех таблицах.
- Награда за cleanup считается на **клиенте** — риск читов до Edge Function (бэклог P4).
- Фото при создании/подтверждении метки — фаза 2 (Storage + модерация), см. `SUPABASE.md`.

---

## Известный техдолг

- ~~REST-auth `lib/api/*`~~ — удалено
- ~~`lib/game-data.ts`~~ — удалено (дубликат `features/*/constants`)
- ~~`HomeScreenQuestPanel`~~ — удалено (заменён `MapOutdoorQuestPanel`)
- `lib/home/` — много файлов (карта + story hooks); постепенный вынос в `features/storyQuests/hooks/`, `lib/map/`
- `stats` / `achievements` — скрыты из таббара
- ESLint warnings на R3F
- Berlin остаётся только epic/game-region центром; GPS игрока его не использует
- Confirm deep link — отложено

---

## Связанные документы

- [SUPABASE.md](./SUPABASE.md) — миграции
- [ROADMAP.md](../ROADMAP.md) — фазы
- [EARTHTY-BACKLOG.md](../EARTHTY-BACKLOG.md) — задачи
