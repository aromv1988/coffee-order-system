require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Захисні HTTP-заголовки (приховує X-Powered-By, додає X-Content-Type-Options, HSTS тощо)
app.use(helmet({ contentSecurityPolicy: false }));

// Обмеження частоти запитів до API (захист від DDoS та перебору PIN-коду)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 хвилин
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Забагато запитів з вашої IP-адреси. Спробуйте через 15 хвилин.' }
});

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use('/api/', apiLimiter);

// Обслуговування статичних файлів Front-end з папки public
app.use(express.static('public'));

// Health-check ендпоінт
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    env: process.env.NODE_ENV || 'development',
    uptime: Math.round(process.uptime())
  });
});

// Підключення REST API роутів
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

// Централізований обробник помилок сервера
app.use((err, req, res, _next) => {
  console.error('[Server Error]', err.stack);
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[Server] Back-end сервер «CoffeeOrder» (${process.env.NODE_ENV || 'development'}) запущено на http://localhost:${PORT}`);
  });
}

module.exports = app;