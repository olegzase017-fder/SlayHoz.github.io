# Сервер хранения данных (JSON)

Данные сохраняются в папке `/data/` в JSON-файлах.

## Установка и запуск

```bash
npm install
npm run dev
```

Сервер: http://localhost:3000

## Файлы данных

- **submissions.json** — все отправки форм
- **users.json** — новые пользователи (форма регистрации)
- **orders.json** — заказы и заявки (отчёты, запросы, задачи)

## API

**POST /api/submit**

Тело: `{ "formType": "user" | "order", ...данные формы }`

- `formType: "user"` → запись в users.json (с проверкой дубликата email)
- `formType: "order"` → запись в orders.json
- Всегда → запись в submissions.json
