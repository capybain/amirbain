const typeNames = { 1: 'Standard', 2: 'Deluxe', 3: 'Suite' };

function buildNav() {
    document.getElementById('nav').innerHTML = `
        <a href="rooms.html">Номера</a>
        <a href="profile.html">Мои бронирования / Профиль</a>
        <a href="#" id="logoutLink">Выйти</a>`;
    document.getElementById('logoutLink').addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('/api/logout', { method: 'POST' });
        location.href = 'login.html';
    });
}

async function loadProfile() {
    const res = await fetch('/api/me');
    if (!res.ok) {
        location.href = 'login.html';
        return;
    }
    const user = await res.json();

    document.getElementById('fullName').textContent = user.full_name;
    document.getElementById('username').textContent = '@' + user.username;

    const placeholder = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><rect width="110" height="110" fill="#dde5ec"/><circle cx="55" cy="42" r="22" fill="#9fb2c4"/><ellipse cx="55" cy="95" rx="34" ry="24" fill="#9fb2c4"/></svg>'
    );
    document.getElementById('avatar').src = user.avatar_path ? user.avatar_path : placeholder;
}

function fmt(d) {
    return new Date(d).toLocaleDateString('ru-RU');
}

async function loadBookings() {
    const res = await fetch('/api/bookings');
    const list = await res.json();
    const box = document.getElementById('bookings');

    if (list.length === 0) {
        box.innerHTML = '<p class="empty">У вас пока нет бронирований</p>';
        return;
    }

    box.innerHTML = list.map(b => `
        <div class="booking-item">
            <img src="${b.image_path}" alt="Номер">
            <div class="b-info">
                <b>Номер ${b.room_number}</b> — ${typeNames[b.type] || ''}<br>
                ${fmt(b.check_in_date)} → ${fmt(b.check_out_date)}<br>
                Итого: <b>${b.total_price.toLocaleString('ru-RU')} ₸</b>
            </div>
            <span class="status ${b.status}">${b.status === 'active' ? 'Активна' : 'Отменена'}</span>
            ${b.status === 'active'
                ? `<button class="cancel-btn" data-id="${b.id}">Отменить</button>`
                : ''}
        </div>
    `).join('');

    document.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Отменить это бронирование?')) return;
            await fetch(`/api/bookings/${btn.dataset.id}/cancel`, { method: 'POST' });
            loadBookings();
        });
    });
}

document.getElementById('avatarForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('avatarFile');
    const msg = document.getElementById('avatarMsg');

    if (!fileInput.files[0]) return;

    const formData = new FormData();
    formData.append('avatar', fileInput.files[0]);

    const res = await fetch('/api/profile/avatar', { method: 'POST', body: formData });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success';
        msg.textContent = 'Фото обновлено';
        document.getElementById('avatar').src = result.avatar_path + '?t=' + Date.now();
    } else {
        msg.className = 'msg error';
        msg.textContent = result.error || 'Ошибка загрузки';
    }
});

buildNav();
loadProfile();
loadBookings();
