const request = require('supertest');
const app = require('../server');

describe('Інтеграційне та AAA-тестування REST API «CoffeeOrder» (v1.1.0)', () => {
  let createdOrderId;
  const validPin = process.env.BARISTA_PIN || '1234';

  // 1. Тест діагностичного маршруту Health Check
  test('GET /api/health — має повертати 200 OK та статус працездатності сервера', async () => {
    // Act
    const res = await request(app).get('/api/health');

    // Assert
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'OK');
    expect(res.body).toHaveProperty('uptime');
  });

  // 2. Тест отримання каталогу меню
  test('GET /api/menu — має повертати масив доступних позицій кав’ярні', async () => {
    // Act
    const res = await request(app).get('/api/menu');

    // Assert
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  // 3. Positive-сценарій: успішне створення замовлення з валідними даними
  test('POST /api/orders (Positive) — має створювати замовлення та повертати 201 Created', async () => {
    // Arrange
    const validOrder = {
      customer_name: 'Олександр',
      customer_phone: '+380671234567',
      pickup_time: '14:30',
      comment: 'Без цукру',
      items: [{ menu_id: 1, quantity: 2 }]
    };

    // Act
    const res = await request(app).post('/api/orders').send(validOrder);

    // Assert
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('order_id');
    expect(res.body.total_price).toBeGreaterThan(0);
    createdOrderId = res.body.order_id;
  });

  // 4. Negative-сценарій: спроба створення замовлення з порожнім кошиком або некоректним телефоном
  test('POST /api/orders (Negative) — має відхиляти запит без позицій у кошику (400 Bad Request)', async () => {
    // Arrange
    const invalidOrder = {
      customer_name: '',
      customer_phone: '123',
      pickup_time: '14:30',
      items: []
    };

    // Act
    const res = await request(app).post('/api/orders').send(invalidOrder);

    // Assert
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  // 5. Boundary-сценарій: перевірка граничних значень (від’ємна або нульова кількість товару)
  test('POST /api/orders (Boundary) — має блокувати нульову або від’ємну кількість позицій (400)', async () => {
    // Arrange
    const boundaryOrder = {
      customer_name: 'Роман',
      customer_phone: '+380937104559',
      pickup_time: '15:00',
      items: [{ menu_id: 1, quantity: 0 }]
    };

    // Act
    const res = await request(app).post('/api/orders').send(boundaryOrder);

    // Assert
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  // 6. Перевірка захисту панелі бариста (401 без PIN та 200 з валідним PIN)
  test('GET /api/orders — має блокувати запит без PIN-коду (401) і дозволяти з валідним PIN (200)', async () => {
    // Act (без заголовка x-barista-pin)
    const unauthorizedRes = await request(app).get('/api/orders');
    // Assert
    expect(unauthorizedRes.statusCode).toBe(401);

    // Act (із валідним заголовком x-barista-pin)
    const authorizedRes = await request(app)
      .get('/api/orders')
      .set('x-barista-pin', validPin);
    // Assert
    expect(authorizedRes.statusCode).toBe(200);
    expect(Array.isArray(authorizedRes.body)).toBe(true);
  });

  // 7. Оновлення статусу замовлення бариста
  test('PUT /api/orders/:id/status — має змінювати статус замовлення на IN_PROGRESS', async () => {
    // Act
    const res = await request(app)
      .put(`/api/orders/${createdOrderId}/status`)
      .set('x-barista-pin', validPin)
      .send({ status: 'IN_PROGRESS' });

    // Assert
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('new_status', 'IN_PROGRESS');
  });
});