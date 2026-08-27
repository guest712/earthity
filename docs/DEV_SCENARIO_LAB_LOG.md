# DEV Scenario Lab — журнал внедрения

## 2026-08-26 — первая рабочая версия

### Запрос

Упростить повторную ручную проверку одноразовых событий без полного сброса и
повторного прохождения игрового цикла.

### Принятые решения

- Использован реестр именованных checkpoints вместо свободного редактора сейва.
- Действие остаётся настоящим: лаборатория готовит условия, но не вызывает
  gameplay handler вместо пользователя.
- Исходный локальный save автоматически сохраняется один раз и восстанавливается
  отдельной командой.
- Мутации заблокированы при активном cloud access token.
- Вход в DEV offline теперь также отменяет pending cloud push и сбрасывает
  reconcile-флаг, чтобы checkpoint не мог уйти в Supabase после смены режима.
- После prepare/repeat/restore выполняется JS reload для согласования React
  providers с AsyncStorage.
- Глобальный tracker подписан на save snapshots и хранит только privacy-safe
  наблюдение, максимум 80 строк.

### Изменённые файлы

- `lib/dev/devScenarioDefinitions.ts` — пять typed-сценариев и их assertions.
- `lib/dev/devScenarioStorage.ts` — backup/session lifecycle и безопасный log.
- `components/dev/DevScenarioLab.tsx` — полноэкранный интерфейс лаборатории.
- `components/home/HomeScreenDevTools.tsx` — вход через существующую DEV-панель.
- `lib/dev/DevToolsHostContext.tsx` — единичная глобальная подписка на save.
- `scripts/stage0-logic-smoke.js` — контракты checkpoints/outcomes.
- `lib/auth/AuthContext.tsx`, `lib/supabase/cloudSave.ts` — жёсткая остановка
  cloud reconcile/pending push при входе в DEV offline.
- `docs/DEV_SCENARIO_LAB.md` — инструкция и ограничения.

### Ошибки и предупреждения во время работы

1. Первая команда чтения пути `app\(app)\(tabs)\index.tsx` была передана
   PowerShell без `-LiteralPath`; скобки интерпретировались оболочкой, и команда
   завершилась сообщением `The term 'app' is not recognized`. Файлы не менялись.
   Повторное чтение выполнено с `Get-Content -LiteralPath`.
2. Точечный lint обнаружил два старых неактуальных предупреждения в затронутых
   auth/cloud-файлах: лишнюю dependency `devOfflinePlay` и неиспользуемый `sleep`.
   Оба удалены без изменения поведения.
3. Полный ESLint сохранил 12 существовавших warnings в `three-test`, `HomeYardScene`,
   `MapARSceneGate`, `WorldMap`, `Model` и `Scene3D`. Scenario Lab новых warnings
   не добавил.

### Автоматические проверки

```text
npx tsc --noEmit       — PASS
npm run stage0:check   — PASS
npm run lint           — PASS, 0 errors / 12 existing warnings
```

### Остаётся ручной native QA

- Открыть и закрыть лабораторию поверх карты.
- Подготовить каждый из пяти сценариев и выполнить указанное обычное действие.
- Проверить repeat setup и restore original save после JS reload.
- Убедиться, что с активным Supabase token laboratory mutation заблокирована.
