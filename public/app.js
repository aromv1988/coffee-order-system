let menuItems = [];
let cart = [];

// Утиліта для сучасних UX-сповіщень замість системного alert()
function showToast(message, type = 'success') {
  const toastEl = document.getElementById('appToast');
  const toastBody = document.getElementById('appToastBody');
  if (!toastEl || !toastBody || typeof bootstrap === 'undefined') {
    alert(message);
    return;
  }
  toastEl.className = `toast align-items-center text-white border-0 bg-${type === 'error' ? 'danger' : 'success'}`;
  toastBody.textContent = message;
  const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 });
  toast.show();
}

// Підстановка рекомендованого часу самовивозу (+15 хвилин від поточного)
function setDefaultPickupTime() {
  const timeInput = document.getElementById('cust-time');
  if (!timeInput || timeInput.value) return;
  const now = new Date(Date.now() + 15 * 60 * 1000);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  timeInput.value = `${hh}:${mm}`;
}

// 1. Завантаження меню з Back-end (GET /api/menu)
async function fetchMenu() {
  const loader = document.getElementById('loader');
  const errorBox = document.getElementById('error-message');
  const grid = document.getElementById('menu-grid');

  if (!grid) return;

  loader.classList.remove('d-none');
  errorBox.classList.add('d-none');

  try {
    const response = await fetch('/api/menu');
    if (!response.ok) throw new Error('Не вдалося завантажити меню');

    menuItems = await response.json();
    renderMenu(menuItems);
  } catch (err) {
    errorBox.textContent = `Помилка завантаження меню: ${err.message}`;
    errorBox.classList.remove('d-none');
  } finally {
    loader.classList.add('d-none');
  }
}

function renderMenu(items) {
  const grid = document.getElementById('menu-grid');
  grid.innerHTML = '';

  items.forEach((item) => {
    grid.innerHTML += `
      <div class="col">
        <div class="card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <span class="badge bg-secondary mb-2">${item.category}</span>
            <h5 class="card-title">${item.title}</h5>
            <p class="card-text text-muted small">${item.description || ''}</p>
            <div class="mt-auto d-flex justify-content-between align-items-center">
              <span class="fw-bold fs-5 text-success">${item.price} грн</span>
              <button
                type="button"
                data-action="add-to-cart"
                data-id="${item.id}"
                class="btn btn-coffee btn-sm"
              >
                + У кошик
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  });
}

// 2. Робота з кошиком
function addToCart(id) {
  const product = menuItems.find((item) => item.id === id);
  if (!product) return;

  const existing = cart.find((item) => item.menu_id === id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ menu_id: id, title: product.title, price: product.price, quantity: 1 });
  }
  updateCartUI();
  showToast(`«${product.title}» додано до кошика`);
}

function updateCartUI() {
  const countBadge = document.getElementById('cart-count');
  const list = document.getElementById('cart-items-list');
  const totalSpan = document.getElementById('cart-total');

  if (!countBadge) return;

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  countBadge.textContent = totalCount;
  totalSpan.textContent = `${totalPrice.toFixed(2)} грн`;

  if (cart.length === 0) {
    list.innerHTML = '<li class="list-group-item text-muted text-center">Кошик порожній. Додайте напої з меню!</li>';
    return;
  }

  list.innerHTML = '';
  cart.forEach((item) => {
    list.innerHTML += `
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <div>
          <strong>${item.title}</strong>
          <br><small class="text-muted">${item.price} грн x ${item.quantity}</small>
        </div>
        <span class="fw-bold">${(item.price * item.quantity).toFixed(2)} грн</span>
      </li>
    `;
  });
}

// 3. Відправка замовлення на Back-end (POST /api/orders) із захистом від подвійного кліку та префіксом +380
const orderForm = document.getElementById('order-form');
if (orderForm) {
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Додайте хоча б один товар у кошик!', 'error');
      return;
    }

    const submitBtn = document.getElementById('submit-order-btn');
    const originalBtnText = submitBtn ? submitBtn.textContent : 'Оформити замовлення';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Відправка...';
    }

    const rawPhone = document.getElementById('cust-phone').value.replace(/\D/g, '');
    const payload = {
      customer_name: document.getElementById('cust-name').value.trim(),
      customer_phone: `+380${rawPhone}`,
      pickup_time: document.getElementById('cust-time').value,
      comment: document.getElementById('cust-comment').value.trim(),
      items: cart.map((item) => ({ menu_id: item.menu_id, quantity: item.quantity }))
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        showToast(data.error || 'Помилка оформлення замовлення', 'error');
        return;
      }

      cart = [];
      updateCartUI();
      orderForm.reset();
      setDefaultPickupTime();

      const modalEl = document.getElementById('cartModal');
      const modal = bootstrap.Modal.getInstance(modalEl);
      if (modal) modal.hide();

      showToast(`Замовлення №${data.order_id} прийнято! Сума: ${data.total_price} грн`);
    } catch (err) {
      console.error('Помилка відправки замовлення:', err);
      showToast('Помилка з’єднання із сервером', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

// 4. Логіка Дашборду Бариста (вбудована форма PIN замість prompt())
function toggleBaristaAuth(showAuth, errorText = '') {
  const authBox = document.getElementById('barista-auth-box');
  const workspace = document.getElementById('barista-workspace');
  const errorBox = document.getElementById('barista-auth-error');
  if (!authBox || !workspace) return;

  if (showAuth) {
    authBox.classList.remove('d-none');
    workspace.classList.add('d-none');
    if (errorBox) {
      if (errorText) {
        errorBox.textContent = errorText;
        errorBox.classList.remove('d-none');
      } else {
        errorBox.classList.add('d-none');
      }
    }
  } else {
    authBox.classList.add('d-none');
    workspace.classList.remove('d-none');
  }
}

async function loadBaristaOrders() {
  const container = document.getElementById('barista-orders-list');
  if (!container) return;

  const pin = sessionStorage.getItem('barista_pin');
  if (!pin) {
    toggleBaristaAuth(true);
    return;
  }

  try {
    const response = await fetch('/api/orders', {
      headers: { 'x-barista-pin': pin }
    });

    if (response.status === 401) {
      sessionStorage.removeItem('barista_pin');
      toggleBaristaAuth(true, 'Невірний PIN-код бариста. Спробуйте ще раз.');
      return;
    }

    toggleBaristaAuth(false);
    const orders = await response.json();

    container.innerHTML = '';
    orders.forEach((order) => {
      const itemsList = order.items.map((i) => `<li>${i.title} x${i.quantity}</li>`).join('');

      let statusBadge = '<span class="badge bg-warning text-dark">Нове</span>';
      if (order.status === 'IN_PROGRESS') statusBadge = '<span class="badge bg-info">Готується</span>';
      if (order.status === 'READY') statusBadge = '<span class="badge bg-success">Готово</span>';

      container.innerHTML += `
        <div class="col">
          <div class="card card-order h-100 shadow text-center">
            <div class="card-header d-flex justify-content-between align-items-center">
              <h5 class="mb-0">Замовлення №${order.id}</h5>
              ${statusBadge}
            </div>
            <div class="card-body">
              <p><strong>Клієнт:</strong> ${order.customer_name} (${order.customer_phone})</p>
              <p><strong>Час самовивозу:</strong> <span class="badge bg-primary fs-6">${order.pickup_time}</span></p>
              <p><strong>Коментар:</strong> ${order.comment || '—'}</p>
              <h6>Склад замовлення:</h6>
              <ul class="list-unstyled mb-0">${itemsList}</ul>
              <h5 class="text-success mt-3">Сума: ${order.total_price} грн</h5>
            </div>
            <div class="card-footer d-flex flex-column flex-sm-row gap-2">
              <button
                type="button"
                data-action="change-status"
                data-id="${order.id}"
                data-status="IN_PROGRESS"
                class="btn btn-outline-info btn-sm w-100"
              >
                В роботу
              </button>
              <button
                type="button"
                data-action="change-status"
                data-id="${order.id}"
                data-status="READY"
                class="btn btn-success btn-sm w-100"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      `;
    });
  } catch (err) {
    console.error('Помилка завантаження замовлень бариста:', err);
  }
}

async function changeStatus(id, newStatus) {
  const pin = sessionStorage.getItem('barista_pin') || '';
  try {
    const response = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-barista-pin': pin
      },
      body: JSON.stringify({ status: newStatus })
    });
    if (!response.ok) {
      showToast('Помилка доступу або оновлення статусу', 'error');
      return;
    }
    loadBaristaOrders();
  } catch (err) {
    console.error('Помилка оновлення статусу замовлення:', err);
    showToast('Не вдалося оновити статус', 'error');
  }
}

const baristaPinForm = document.getElementById('barista-pin-form');
if (baristaPinForm) {
  baristaPinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('barista-pin-input');
    if (input && input.value.trim()) {
      sessionStorage.setItem('barista_pin', input.value.trim());
      input.value = '';
      loadBaristaOrders();
    }
  });
}

// Делегування подій кліку (без inline onclick у HTML)
document.addEventListener('click', (event) => {
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;

  const { action, id, status } = actionBtn.dataset;
  if (action === 'add-to-cart') {
    addToCart(Number(id));
  } else if (action === 'change-status') {
    changeStatus(Number(id), status);
  }
});

document.addEventListener('DOMContentLoaded', () => {
  setDefaultPickupTime();
  fetchMenu();
  updateCartUI();
});