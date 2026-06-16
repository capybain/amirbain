const genreNames = { 1: 'Боевик', 2: 'Комедия', 3: 'Драма' };
const token = localStorage.getItem('token');

if (!token) location.href = 'login.html';

document.getElementById('nav').innerHTML = `
    <a href="movies.html">Афиша</a>
    <a href="profile.html">Мои билеты / Профиль</a>
    <a href="#" id="logoutLink">Выйти</a>`;
document.getElementById('logoutLink').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    location.href = 'login.html';
});

const authHeaders = { 'Authorization': 'Bearer ' + token };

function fmt(d) { return new Date(d).toLocaleDateString('ru-RU'); }

async function loadProfile() {
    const res = await fetch('/api/profile', { headers: authHeaders });
    if (res.status === 401) { localStorage.removeItem('token'); location.href = 'login.html'; return; }

    const data = await res.json();
    const user = data.user;

    document.getElementById('fullName').textContent = user.full_name;
    document.getElementById('username').textContent = '@' + user.username;

    const placeholder = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><rect width="110" height="110" fill="#2e2748"/><circle cx="55" cy="42" r="22" fill="#6b6190"/><ellipse cx="55" cy="95" rx="34" ry="24" fill="#6b6190"/></svg>'
    );
    document.getElementById('avatar').src = user.avatar_path ? user.avatar_path : placeholder;

    renderTickets(data.tickets);
}

function renderTickets(list) {
    const box = document.getElementById('tickets');
    if (!list || list.length === 0) {
        box.innerHTML = '<p class="empty">У вас пока нет билетов</p>';
        return;
    }
    box.innerHTML = list.map(t => `
        <div class="ticket-item">
            <img src="${t.poster_path}" alt="${t.title}">
            <div class="t-info">
                <b>${t.title}</b> — ${genreNames[t.genre] || ''}<br>
                Сеанс: ${fmt(t.show_date)} &nbsp;•&nbsp; Билетов: ${t.quantity}<br>
                Итого: <b>${t.total_price.toLocaleString('ru-RU')} ₸</b>
            </div>
            <span class="status ${t.status}">${t.status === 'active' ? 'Активен' : 'Возвращён'}</span>
            ${t.status === 'active'
                ? `<button class="refund-btn" data-id="${t.id}">Вернуть</button>`
                : ''}
        </div>
    `).join('');

    document.querySelectorAll('.refund-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Оформить возврат этого билета?')) return;
            await fetch(`/api/tickets/${btn.dataset.id}/refund`, { method: 'POST', headers: authHeaders });
            loadProfile();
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

    const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        headers: authHeaders,
        body: formData
    });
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

loadProfile();
