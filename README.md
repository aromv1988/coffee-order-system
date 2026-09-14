# ☕ CoffeeOrder Web System

**CoffeeOrder Web System** — це сучасна вебсистема онлайн-замовлень та попереднього резервування напоїв для кав'ярні. Проєкт дозволяє клієнтам переглядати актуальне меню, формувати кошик і замовляти напої на конкретний час самовивозу, а бариста — керувати чергою замовлень у режимі реального часу.

---

## 🛠 Технологічний стек

* **Back-end:** Node.js, Express.js
* **База даних:** SQLite (`sqlite3`)
* **Front-end:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5 (Responsive UI)
* **Тестування:** Jest (Unit-тести)
* **Контроль версій:** Git, GitHub

---

## 📁 Структура проєкту

coffee-order-backend/
├── config/              # Конфігурація підключення до БД SQLite
├── controllers/         # Логіка обробки запитів (Menu, Orders)
├── middlewares/         # Middleware валідації вхідних даних
├── public/              # Статичні файли Front-end
│   ├── index.html       # Клієнтський інтерфейс (Меню та Кошик)
│   ├── barista.html     # Дашборд бариста (Черга замовлень)
│   └── app.js           # Клієнтська логіка та Fetch API
├── routes/              # Ендпоінти REST API (/api/menu, /api/orders)
├── tests/               # Unit-тести на Jest
├── package.json         # Залежності та npm-скрипти
├── server.js            # Точка входу Back-end сервера
└── README.md            # Технічна документація проєкту

Інструкція зі встановлення та запуску

1. Клонування репозиторію
git clone [https://github.com/aromv1988/coffee-order-system.git](https://github.com/aromv1988/coffee-order-system.git)
cd coffee-order-system

2. Встановлення залежностей
npm install

3. Запуск сервера
npm start
Сервер буде запущено за адресою: http://localhost:30004. 

Запуск Unit-тестів
npm test

Маршрути вебсистем та REST API
Інтерфейс користувача:
Меню клієнта: http://localhost:3000
Панель Бариста: http://localhost:3000/barista.html

Основні ендпоінти API:
Метод   Ендпоінт                    Опис
GET     /api/menu                   Отримання списку позицій меню   
POST    /api/orders                 Створення нового замовлення
GET     /api/orders                 Отримання списку всіх замовлень (для бариста)
PUT     /api/orders/:id/status      Оновлення статусу замовлення (IN_PROGRESS, READY)