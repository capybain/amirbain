const typeNames = { 1: 'Standard', 2: 'Deluxe', 3: 'Suite' };
let currentUser = null;

async function initNav() {
    const nav = document.getElementById('nav');
    try {
        const res = await fetch('/api/me');
        if (res.ok) {
            currentUser = await res.json();
            nav.innerHTML = `
                <a href="rooms.html">Номера</a>
                <a href="profile.html">Мои бронирования / Профиль</a>
                <a href="#" id="logoutLink">Выйти</a>`;
            document.getElementById('logoutLink').addEventListener('click', async (e) => {
                e.preventDefault();
                await fetch('/api/logout', { method: 'POST' });
                location.href = 'login.html';
            });
        } else {
            nav.innerHTML = `
                <a href="rooms.html">Номера</a>
                <a href="login.html">Войти</a>
                <a href="register.html">Регистрация</a>`;
        }
    } catch (e) {
        nav.innerHTML = `<a href="login.html">Войти</a>`;
    }
}

async function loadRooms() {
    const type = document.getElementById('filterType').value;
    const capacity = document.getElementById('filterCapacity').value;
    const sort = document.getElementById('sortPrice').value;

    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (capacity) params.append('capacity', capacity);
    if (sort) params.append('sort', sort);

    const res = await fetch('/api/rooms?' + params.toString());
    const rooms = await res.json();

    const grid = document.getElementById('roomsGrid');
    if (rooms.length === 0) {
        grid.innerHTML = '<p class="empty">Номера не найдены</p>';
        return;
    }

    const today = new Date().toISOString().split('T')[0];

    grid.innerHTML = rooms.map(r => `
        <div class="room-card">
            <img src="${r.image_path}" alt="Номер ${r.room_number}">
            <div class="room-body">
                <div class="room-title">Номер ${r.room_number}</div>
                <div>
                    <span class="badge">${typeNames[r.type] || 'Номер'}</span>
                    <span class="badge">${r.capacity} чел.</span>
                </div>
                <p class="room-desc">${r.description || ''}</p>
                <div class="room-price">${r.price_per_night.toLocaleString('ru-RU')} ₸ / ночь</div>

                <form class="booking-form" data-room="${r.id}">
                    <div class="dates">
                        <div>
                            <label>Заезд</label>
                            <input type="date" class="checkin" min="${today}" required>
                        </div>
                        <div>
                            <label>Выезд</label>
                            <input type="date" class="checkout" min="${today}" required>
                        </div>
                    </div>
                    <button type="submit" class="primary-btn">Забронировать</button>
                    <div class="msg"></div>
                </form>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.booking-form').forEach(form => {
        form.addEventListener('submit', handleBooking);
    });
}

async function handleBooking(e) {
    e.preventDefault();
    const form = e.target;
    const msg = form.querySelector('.msg');

    if (!currentUser) {
        location.href = 'login.html';
        return;
    }

    const data = {
        room_id: form.dataset.room,
        check_in_date: form.querySelector('.checkin').value,
        check_out_date: form.querySelector('.checkout').value
    };

    const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success';
        msg.textContent = `Готово! Итого: ${result.total_price.toLocaleString('ru-RU')} ₸ за ${result.nights} ноч.`;
        form.reset();
    } else {
        msg.className = 'msg error';
        msg.textContent = result.error || 'Ошибка бронирования';
    }
}

['filterType', 'filterCapacity', 'sortPrice'].forEach(id => {
    document.getElementById(id).addEventListener('change', loadRooms);
});

initNav();
loadRooms();
