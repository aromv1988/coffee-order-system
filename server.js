require('dotenv').config();
const express = require('express');
const cors = require('cors');

const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Обслуговування статичних файлів Front-end з папки public
app.use(express.static('public'));

// Health-check ендпоінт для моніторингу контейнера та production-хостингу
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