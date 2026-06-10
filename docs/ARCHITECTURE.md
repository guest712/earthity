# Earthity — архитектура

Технический обзор для разработчиков. **Миссия и scope продукта:** [PRODUCT.md](./PRODUCT.md) (north star vs MVP).

---

## Стек

| Слой | Технология |
|------|------------|
| Клиент | React Native 19, Expo ~54, Expo Router 6 |
| Язык | TypeScript |
| Карта | `react-native-maps`, `expo-location` |
| 3D | `expo-gl`, `@react-three/fiber`, `@react-three/drei` (dev-only на карте — см. ниже) |
| Локальное хранилище | `@react-native-async-storage/async-storage` |
| Бэкенд | Supabase (Auth + Postgres + RLS) |
| Сессия | Supabase client с AsyncStorage (`lib/supabase/client.ts`) |

**Платформы:** Android (приоритет), Web (отладка карты), iOS — позже.  
**Сборка:** Managed Expo; `android/` / `ios/` по prebuild при необходимости.

---

## Структура репозитория

```
app/                    # Экраны (file-based routing)
  (auth)/login.tsx      # Вход / регистрация
  (app)/(tabs)/         # Основное приложение
    index.tsx           # Home (карта, квесты, существо)
    profile.tsx
    inventory.tsx, craft.tsx, daily.tsx, diary.tsx
    achievements.tsx, stats.tsx, onboarding.tsx  # скрытые из таба
    three-test.tsx      # DEV 3D
components/
  home/                 # Home UI, карта, cleanup sheet
  map/                  # WorldMap, MapARScene
  three/                # Scene3D, Model
features/               # Доменная логика по фичам
  cleanupSpots/
  creatures/, quests/, dailyQuests/, crafting/, inventory/, ...
lib/
  auth/                 # AuthContext
  supabase/             # client, cloudSave, cleanupSpots
  storage/              # EarthitySave в AsyncStorage
  home/                 # Хуки оркестрации Home
  shared/               # game-engine, types, craft-engine
  i18n/
supabase/migrations/    # SQL для ручного Run в Supabase
assets/models/          # GLB (политика git — открытый вопрос)
docs/                   # Продукт, питч, бизнес, архитектура
```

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

Release APK: без 3D на карте — см. [EAS_RELEASE_3D_ROLLBACK.md](./EAS_RELEASE_3D_ROLLBACK.md).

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

`app/(app)/(tabs)/index.tsx` — точка сборки. Вынесено в хуки:

| Хук | Роль |
|-----|------|
| `useHomeScreenPersist` | load/focus, autosave |
| `useHomeSaveSync` | debounced cloud push |
| `useHomeMapLayerProps` | пропсы карты, спавны |
| `useCleanupSpotsMap` | метки, placement, rewards |
| `useHomeQuestFlow` | квесты |
| `useHomeCreatureCareActions` | уход за существом |
| `useDailyWalkTracking` | метры для daily |

Карта: `components/home/HomeScreenMapSection.tsx` → `HomeMapLayer` → `WorldMap` + `MapARSceneGate` (3D только в `__DEV__`).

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

- ~~REST-auth `lib/api/*`, `tokenStorage.ts`~~ — удалено
- ~~`MapARScene.empty.tsx`, `lib/flags/releaseBundle3d.ts`~~ — удалено (Gate возвращает `null` в release)
- `stats` и `achievements` — скрыты из таббара, дубли с профилем
- ESLint warnings на R3F-компонентах (не блокирует)
- Центр города — константа Berlin
- Confirm deep link polish — отложено (см. бэклог)
- `index.tsx` — оркестратор home (~650 LOC); новую логику выносить в `lib/home/`
- Онбординг: `components/onboarding/OnboardingSlides.tsx`; интерактивный туториал — отдельный эпик

---

## Связанные документы

- [SUPABASE.md](./SUPABASE.md) — миграции
- [ROADMAP.md](../ROADMAP.md) — фазы
- [EARTHTY-BACKLOG.md](../EARTHTY-BACKLOG.md) — задачи
