# Инокс Про — лендинг + админка + API + загрузка изображений

## Быстрый старт (локально или в Codespaces)
```bash
npm install
cp .env.example .env
# сгенерируй bcrypt-хэш пароля админа:
node -e "console.log(require('bcrypt').hashSync('mypass', 12))"
# вставь в .env -> ADMIN_PASS_HASH=...
npm run init:db
npm run dev   # http://localhost:8080
```

## Маршруты
- `GET /` — лендинг (тёмная тема)
- `POST /api/leads` — создать заявку {name, phone, email?, segment?, comment?}
- `GET /api/leads` — список заявок (Basic Auth)
- `GET /api/skus` — публичный каталог (только активные)
- `GET /api/skus/all` — все SKU (Basic Auth)
- `POST /api/skus` — создать SKU (Basic Auth)
- `PUT /api/skus/:id` — обновить SKU (Basic Auth)
- `DELETE /api/skus/:id` — удалить SKU (Basic Auth)
- `POST /api/upload` — загрузка изображения (Basic Auth), вернёт `{ok:true, url}`; статика раздаётся с `/uploads/...`

## Админка
- Открывается по `/admin` (в браузере спросит логин/пароль).
- Просмотр лидов, добавление/редактирование/удаление SKU.
- Загрузка фото: кнопка «Загрузить фото» зальёт файл и подставит URL в карточку.

## SMTP (опционально)
Заполни SMTP_* в `.env`, чтобы письма о новых заявках приходили на почту.

## Замечания по безопасности
- Используй HTTPS на продуктиве и нормальные пароли.
- Бэкапь `data.db`.
