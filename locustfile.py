from locust import HttpUser, task, between

class CoffeeShopUser(HttpUser):
    # Імітуємо паузу між діями реального користувача (0.5 - 1.5 сек)
    wait_time = between(0.5, 1.5)

    @task(3)
    def view_home_and_menu(self):
        # 1. Відкриття головної сторінки вітрини
        self.client.get("/", name="GET / (Вітрина)")
        # 2. Завантаження списку напоїв з SQLite
        self.client.get("/api/menu", name="GET /api/menu")

    @task(1)
    def check_health_and_create_order(self):
        # 3. Перевірка статусу сервера
        self.client.get("/api/health", name="GET /api/health")
        # 4. Спроба створення тестового замовлення
        self.client.post(
            "/api/orders",
            json={
                "customer_name": "LoadTestUser",
                "customer_phone": "+380671112233",
                "pickup_time": "16:00",
                "comment": "Stress test",
                "items": [{"menu_id": 1, "quantity": 1}]
            },
            name="POST /api/orders"
        )