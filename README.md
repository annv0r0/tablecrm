# TableCRM Mobile Order Form

Мобильная форма оформления заказа для TableCRM.

## Технологии

- Next.js 14 (App Router, SSR)
- TypeScript
- Tailwind CSS
- shadcn/ui
- React 18

## Установка

```bash
npm install
```

## Разработка

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000) в браузере.

## Сборка

```bash
npm run build
npm start
```

## Деплой на Vercel

1. Подключите репозиторий к Vercel
2. Настройки сборки:
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`
3. Деплой автоматически выполнится при пуше в main ветку

## Функциональность

- Авторизация по токену
- Поиск клиента по телефону
- Выбор склада, счета, организации, типа цены
- Выбор товаров с указанием количества и цены
- Создание продажи
- Создание и проведение продажи

## API

Приложение использует API TableCRM:
- https://app.tablecrm.com/api/v1/docs

