# Sites Vinext starter

Edit `app/page.tsx` to get started. The shadcn/ui components under `components/ui/` are ready to use with Tailwind. Vinext serves the app through the Worker in `worker/index.ts`. The starter needs Node.js 22.13 or newer.

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.

## Кабинет Azat Coding

### Вход через Firebase Authentication

На рабочем сайте включён вход по email и паролю через Firebase Authentication. Для Worker задайте `FIREBASE_API_KEY` из конфигурации веб-приложения и `ADMIN_EMAIL` владельца. Включите Email/Password в Firebase. В D1 запись владельца должна иметь `id='owner'`, `admin=1`, ту же почту и соответствующий UID из Firebase в поле `firebase_uid` (см. `drizzle/0003.sql`). Сверяйте UID по доверенному источнику. Самостоятельная регистрация в Firebase не даёт доступа к панели.

Пароль меняется в шапке кабинета. Для восстановления перейдите на `/admin` и выберите «Забыли пароль?». После восстановления по почте ранее выданный сеанс кабинета может действовать до следующего входа или истечения 56 часов. Удаление участника из команды отзывает доступ через D1. Его учётная запись Firebase остаётся в проекте.

### Локальная разработка без Firebase

Для локального входа на `/admin` создайте в корне проекта файл `.dev.vars`, если его ещё нет. Укажите в нём `ADMIN_EMAIL` (почта владельца), `ADMIN_KEY` (случайный секрет длиной от 24 символов) и при желании `ADMIN_NAME` (имя при первом входе). Перезапустите `npm run dev`. До установки пароля владельца `ADMIN_KEY` также даёт доступ к API проектов и клиентских заявок. Не передавайте его другим участникам.

1. При первом входе владелец использует почту и `ADMIN_KEY`. Выберите «Сменить пароль» в шапке кабинета (на телефоне значок ключа). Введите текущий пароль и дважды укажите новый длиной от 12 символов. После установки пароля `ADMIN_KEY` перестаёт действовать для входа и API. В базе сохраняется хеш scrypt с индивидуальной солью. Для остальных доступ начинается с формы на `/admin?request`.

### Управление командой

1. Во вкладке «Вступление» проверьте личность и email участника, одобрите заявку и передайте ссылку по проверенному личному каналу. Ссылка одноразовая и действует 24 часа. Новая ссылка отменяет предыдущую.
2. После установки пароля участник появится во вкладке «Команда». Выберите «Редактировать», укажите должность и отдел. Для совместного управления владелец может включить «Права администратора».
3. При отзыве доступа сначала переназначьте задачи. Новый вход завершает предыдущий сеанс этой учётной записи. Сеанс действует 56 часов.

Проверка на изолированной базе после `npm run build` — `node --test scripts/admin.test.mjs scripts/test-api.mjs scripts/project-photos.test.mjs`.
