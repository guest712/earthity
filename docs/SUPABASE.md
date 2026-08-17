# Supabase — Earthity

Настройка бэкенда для разработки и prod. Клиент: `lib/supabase/client.ts`.

---

## Переменные окружения

Скопировать `.env.example` → `.env` в корне проекта:

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
GOOGLE_MAPS_API_KEY=...
```

- **Anon key** публичный в приложении — безопасность только через **RLS**.
- Для prod рекомендуется **отдельный проект** Supabase (см. бэклог P2).

---

## Миграции (порядок Run)

Выполнять в **SQL Editor** Supabase Dashboard по порядку (или `supabase db push` при linked CLI):

| # | Файл | Назначение |
|---|------|------------|
| 001 | `supabase/migrations/001_saves_rls.sql` | Таблица `saves`, RLS own row |
| 002 | `supabase/migrations/002_cleanup_spots_rls.sql` | Таблица `cleanup_spots`, политики read/create/update |
| 003 | `supabase/migrations/003_cleanup_spots_expires_at.sql` | Колонка `expires_at`, TTL |
| 004 | `supabase/migrations/004_cleanup_reward_multiplier.sql` | SQL-функции множителя (дубль TS) |
| 005 | `supabase/migrations/005_cleanup_spots_select_cleaned_by.sql` | SELECT для игрока, отметившего `cleaned` (фикс ложной ошибки клиента) |
| 006 | `supabase/migrations/006_cleanup_spots_photos.sql` | `report_photo_path`, `proof_path`, статусы `pending_review` / `rejected`, proof при clean |
| 007 | `supabase/migrations/007_cleanup_photos_storage.sql` | Bucket `cleanup-photos` + Storage RLS |
| 008 | `supabase/migrations/008_cleanup_spots_select_pending.sql` | SELECT для `pending_review` + INSERT только с фото |
| 009 | `supabase/migrations/009_grants_authenticated.sql` | **GRANT** `saves` + `cleanup_spots` для `authenticated` |
| 010 | `supabase/migrations/010_cleanup_pending_proof.sql` | Уборка → `pending_cleanup`; награда после `cleaned` + claim |
| 011 | `supabase/migrations/011_storage_update_policy.sql` | Storage UPDATE для retry/upsert в `cleanup-photos` |
| 012 | `supabase/migrations/012_owner_acknowledged.sql` | Автор видит cleaned-метку до «Понятно» (`owner_acknowledged_at`) |
| 013 | `supabase/migrations/013_moderators_rls.sql` | In-app модерация: `app_moderators` + RLS очереди |
| 014 | `supabase/migrations/014_cleanup_spot_kind_help.sql` | `kind`: `trash` \| `help`; help — описание без фото при INSERT |

После каждой миграции: проверить **Table Editor** и **Authentication → Policies**.

---

## Таблицы

### `public.saves`

| Колонка | Тип | Описание |
|---------|-----|----------|
| `user_id` | uuid PK | = `auth.users.id` |
| `data` | jsonb | `EarthitySave` с клиента |
| `save_version` | int | Версия схемы |
| `updated_at` | timestamptz | Авто touch |

**RLS:** authenticated — select/insert/update только `auth.uid() = user_id`.

**Клиент:** `lib/supabase/cloudSave.ts` — `reconcileCloudSave`, push на autosave.

### `public.cleanup_spots`

Shared метки на карте.

| Колонка | Описание |
|---------|----------|
| `id` | uuid |
| `latitude`, `longitude` | координаты |
| `status` | `pending_review` \| `open` \| `in_raid` \| `pending_cleanup` \| `cleaned` \| … |
| `user_id` | uuid автора метки |
| `kind` | `trash` (фото при создании) \| `help` (описание, без фото) |
| `cleaned_by` | uuid того, кто отметил уборку |
| `report_photo_path` | Storage path фото при создании метки |
| `proof_path` | Storage path фото при «убрал» |
| `cleaned_reward_claimed` | Награда выдана в приложении (после аппрува) |
| `created_at` | timestamptz |
| `expires_at` | timestamptz (7 дней по умолчанию) |

**Клиент:** `lib/supabase/cleanupSpots.ts`, `lib/home/useCleanupSpotsMap.ts`.

**Лимиты на клиенте:** макс. 3 active на user (включая `pending_review`); placement ≤ 80 m от GPS.

**Фото (фаза 2):** камера-only, bucket `cleanup-photos`.  
- **Новая метка** → `pending_review` → аппрув → `open`  
- **Уборка** → фото → `pending_cleanup` → аппрув → `cleaned` → **награда** при следующем открытии карты

### Модерация in-app (рекомендуется)

1. Run **013** в SQL Editor.
2. Добавь себя модератором (один раз на проект):

```sql
insert into public.app_moderators (user_id)
select id from auth.users where email = 'твой@email.com'
on conflict (user_id) do nothing;
```

3. В приложении: **Профиль → Настройки → Очередь модерации**.
4. Карточка: **До | После**, кнопки **Одобрить / Отклонить** (без SQL).

Экран: `app/(app)/moderation.tsx`. Логика: `lib/supabase/moderation.ts`.

### Модерация (ручная SQL — запасной вариант)

#### 1. Новая метка на карте

Одобрить (видна всем):

```sql
update public.cleanup_spots
set status = 'open'
where id = 'UUID' and status = 'pending_review';
```

Отклонить: `status = 'rejected'`.

#### 2. Фото уборки (proof)

Смотри **`proof_path`** → Storage → `proofs/{user_id}/{spot_id}.jpg`.

Одобрить уборку (уборщик получит награду при refresh карты):

```sql
update public.cleanup_spots
set status = 'cleaned', cleaned_at = now()
where id = 'UUID' and status = 'pending_cleanup';
```

После аппрува **автор метки** (`user_id`) видит зелёную метку на карте с фото proof в попапе, пока не нажмёт «Понятно» (`owner_acknowledged_at`). Остальным метка не показывается.

Отклонить (метка снова открыта для других):

```sql
update public.cleanup_spots
set status = 'open', cleaned_by = null, proof_path = null
where id = 'UUID' and status = 'pending_cleanup';
```

Фото отчёта: **`report_photo_path`** → Storage → `reports/…`

---

## Auth

- Email + password. **Dev:** confirm email OFF. **Prod:** confirm ON + Resend SMTP.
- Сессия в AsyncStorage — `lib/supabase/client.ts`, `lib/auth/AuthContext.tsx`.
- **Пилот (текущий):** sign up → письмо → confirm по ссылке → **Sign in вручную** в приложении.
- **Отложено:** polish deep link / автовход (`earthity://auth/callback`, PKCE). Код уже в репо — см. `lib/auth/authRedirect.ts`, `createSessionFromUrl.ts`, `app/auth/callback.tsx`. Не блокирует пилот.

### URL Configuration (prod) — когда вернётесь к deep link

**Authentication → URL Configuration:** Site URL и Redirect URLs = `earthity://auth/callback`, `earthity://**`.  
Не Netlify URL для mobile confirm. Новый EAS build после правок.

---

## Типичные ошибки

| Ошибка | Решение |
|--------|---------|
| **`permission denied for table saves`** | Run **009** (`GRANT … TO authenticated`) |
| **`permission denied for table cleanup_spots`** | Run **009** |
| `column cleanup_spots.expires_at does not exist` | Run migration **003** |
| Пустая карта меток | RLS 002; статус `open`; не истёк `expires_at` |
| **403** на PATCH `cleanup_spots` | Run **010**; уборка: `open` → `pending_cleanup`, не `cleaned` |
| **Could not save marker** | Run **006–010** + **007** (Storage); см. текст ошибки |
| Награда не пришла после аппрува | Открыть карту снова (refresh); `cleaned_reward_claimed = false` |
| Метка не видна другим | Статус `pending_review` — одобрить в SQL (см. выше) |
| Upload photo failed | Run **007** + **011**; bucket `cleanup-photos`; RLS insert/update `reports/` или `proofs/` + `user_id`; текст ошибки в алерте |
| Убрать может только автор | Для своей метки — **Delete**; для чужой — **Mark cleaned** (не наоборот) |
| Сейв не тянется | Run 001; пользователь logged in; проверить `saves` row |
| Чужой сейв после смены аккаунта | signOut/signIn (P1) |

---

## Dev checklist

- [ ] Миграции 001–**013** применены
- [ ] Bucket `cleanup-photos` в Storage
- [ ] RLS включён на обеих таблицах
- [ ] `.env` с URL и anon key
- [ ] Два тестовых аккаунта: метка видна обоим
- [ ] Confirm email deep link polish (отложено — см. бэклог)

---

## Дальше (не в MVP)

- Edge Function: серверная выдача награды при clean
- In-app модерация / report + karma deposit
- Таблица `game_regions` для центров городов

См. [ROADMAP.md](../ROADMAP.md).
