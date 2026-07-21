# Razbor Market

MVP маркетплейса б/у автозапчастей. Реализован первый этап: роли, Auth.js credentials-вход, кабинет продавца, автомобили-доноры, детали, публикация, публичный каталог и карточка детали.

## Запуск через Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Откройте `http://localhost:3000`. Контейнер применяет миграции и idempotent seed при запуске.

## Локальная разработка

```bash
npm install
cp .env.example .env # замените db на localhost в DATABASE_URL
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

## Тестовые учётные записи

Все пароли: `Password123!`.

| Роль | Email |
|---|---|
| Администратор | `admin@razbor.test` |
| Покупатель | `buyer@razbor.test` |
| Продавцы | `seller1@razbor.test`, `seller2@razbor.test`, `seller3@razbor.test` |

## Проверки

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

## Ограничения этапа

Загрузка изображений подготовлена локальным адаптером (`public/uploads`), но UI загрузки и объектное S3/MinIO-хранилище будут расширены следующим этапом. Покупка намеренно отключена: нет платежей, корзины, доставки и заказов.
