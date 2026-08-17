# Earthity

Мобильное приложение (React Native / Expo): **смотри вокруг, а не только в ленту** — реальное действие даёт обратную связь и игровой прогресс.

**Версия:** 1.0.0 (dev) · **Лог изменений:** [CHANGELOG.md](CHANGELOG.md)

**Сейчас в продукте:** MapLibre MapShell, cleanup trash/help, tutorial 2.0,
3D-существа, 3D builder Дома, сад, энергия, daily/weekly, крафт,
магазин, story-квесты и облачный сейв.

**North star:** разные типы локальной заботы — мусор, животные, растения. Философия: **non-violence**, без PvP.

## Документация

| Документ | Описание |
|----------|----------|
| [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) | **Актуальный снимок кода и ближайшие технические ворота** |
| [CHANGELOG.md](CHANGELOG.md) | **Лог выполненного** — дата, версия, протокол |
| [docs/README.md](docs/README.md) | Навигатор по docs |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Продукт: MVP и планы |
| [docs/PITCH.md](docs/PITCH.md) | Питч (слайды) |
| [ROADMAP.md](ROADMAP.md) | Фазы и продуктовые решения |
| [EARTHTY-BACKLOG.md](EARTHTY-BACKLOG.md) | Рабочие задачи и исторический контекст |

> Официальные `docs/`, roadmap, backlog и changelog должны храниться в Git.
> Личные черновики остаются в `.E_plans_tasks/` и `.cursor/plans/`.

## Что уже работает

- **Auth + cloud save** (Supabase dev/prod)
- **Карта:** cleanup UGC (фото, модерация, claim), help-метки, epic rewards
- **Tutorial** + onboarding (video, avatar)
- **Существа** — уход, стадии связи, дневник; AR в dev tilt
- **Дом** — 3D-комната 6×5, ручная установка станций и мебели, сад и offline-rest
- **Daily + weekly**, крафт, consumables (15 min buff)
- **Магазин** аватаров, 5 языков

## Tech stack

- React Native + **Expo ~54** + TypeScript + Expo Router
- **Supabase** — Auth, `saves`, `cleanup_spots`
- **MapLibre Native**, `expo-location`, Three.js / R3F, Skia atmosphere/water overlays

## Run locally

```bash
npm install
cp .env.example .env   # Supabase dev + Maps
npx expo run:android   # native dev (карта + 3D)
# или: npx expo start
```

Облегчённые `256×256` PNG для маркеров карты воспроизводимо собираются без
изменения оригиналов:

```bash
npm run assets:markers
```

Подробнее: `docs/SUPABASE.md` (локально).

## Status

Активная разработка, **этап 3.5 — консолидация**. Preview APK (prod) — пилот **на паузе**.  
Новые записи — в [CHANGELOG.md](CHANGELOG.md).

## Screenshots

_Добавить: tutorial, карта epic, Dom, creature bond, daily/weekly._

## Author

Независимый проект. Партнёрства — `docs/BUSINESS.md`.
