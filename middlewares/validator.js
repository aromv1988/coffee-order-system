const ALLOWED_STATUSES = ['NEW', 'IN_PROGRESS', 'READY', 'COMPLETED', 'CANCELLED'];

// Middleware для валідації вхідних даних замовлення
const validateOrder = (req, res, next) => {
  const { customer_name, customer_phone, pickup_time, items } = req.body;

  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length < 2) {
    return res.status(400).json({ error: "Будь ласка, вкажіть коректне ім'я (мінімум 2 символи)." });
  }

  if (!customer_phone || !/^\+?[0-9]{10,12}$/.test(customer_phone.replace(/\s+/g, ''))) {
    return res.status(400).json({ error: "Некоректний номер телефону." });
  }

  if (!pickup_time) {
    return res.status(400).json({ error: "Вкажіть час самовивозу." });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Кошик замовлення не може бути порожнім." });
  }

  const hasInvalidItem = items.some(
    (item) => !Number.isInteger(item.menu_id) || item.menu_id <= 0 || !Number.isInteger(item.quantity) || item.quantity <= 0
  );
  if (hasInvalidItem) {
    return res.status(400).json({ error: "Некоректні позиції або кількість товару у кошику." });
  }

  next();
};

const validateStatus = (req, res, next) => {
  const { status } = req.body;
  if (!status || !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Некоректний статус замовлення." });
  }
  next();
};

// Захист операцій бариста PIN-кодом (ПЗ 18)
const verifyBaristaPin = (req, res, next) => {
  const expectedPin = process.env.BARISTA_PIN || '1234';
  const providedPin = req.headers['x-barista-pin'];

  if (!providedPin || providedPin !== expectedPin) {
    return res.status(401).json({ error: "Неавторизований доступ: невірний або відсутній PIN-код бариста." });
  }
  next();
};

module.exports = { validateOrder, validateStatus, verifyBaristaPin, ALLOWED_STATUSES };