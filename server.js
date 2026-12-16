require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const logger = require('./config/logger');

const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Захист HTTP-заголовків (Helmet)
app.use(helmet({
  contentSecurityPolicy: false
}));

// 2. Обмеження частоти запитів (Rate Limiting: 100 запитів за 15 хв з одного IP)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Забагато запитів з вашої IP-адреси. Спробуйте пізніше.' }
});

app.use(cors());
app.use(express.json({ limit: '50kb' }));

// 3. Структуроване INFO-логування кожного вхідного HTTP-запиту (без чутливих даних)
app.use((req, res, next) => {
  logger.info('Вхідний HTTP-запит', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip || req.socket.remoteAddress
  });
  next();
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/', apiLimiter);

// Діагностичний маршрут Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    environment: process.env.NODE_ENV || 'development',
    uptime: Math.round(process.uptime())
  });
});

// Підключення маршрутів API
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

// Діагностичний маршрут для перевірки журналювання помилок (ERROR + Stack Trace)
app.get('/api/debug-error', (req, res, next) => {
  const err = new Error('Simulated Database / Internal Server Failure for Logging Audit');
  err.status = 500;
  next(err);
});

// Глобальний обробник помилок сервера (ERROR-логування зі stack trace)
app.use((err, req, res, next) => {
  logger.error(err.message || 'Непередбачена помилка сервера', {
    method: req.method,
    url: req.originalUrl,
    status: err.status || 500,
    stack: err.stack
  });
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: 'Внутрішня помилка сервера' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    logger.info(`Сервер CoffeeOrder успішно запущено на порту ${PORT}`, {
      environment: process.env.NODE_ENV || 'development'
    });
  });
}

module.exports = app;