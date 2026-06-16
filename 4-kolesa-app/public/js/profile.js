function buildNav() {
    document.getElementById('nav').innerHTML = `
        <a href="cars.html">Объявления</a>
        <a href="profile.html">Мои объявления / Профиль</a>
        <a href="#" id="logoutLink">Выйти</a>`;
    document.getElementById('logoutLink').addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('/api/logout', { method: 'POST' });
        location.href = 'login.html';
    });
}

const avatarPlaceholder = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#dde3ec"/><circle cx="60" cy="46" r="24" fill="#9fb2c4"/><ellipse cx="60" cy="104" rx="38" ry="26" fill="#9fb2c4"/></svg>'
);
const carPlaceholder = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="68"><rect width="90" height="68" fill="#e3e7ef"/><text x="45" y="38" font-family="Arial" font-size="11" fill="#9aa6b6" text-anchor="middle">Нет фото</text></svg>'
);

async function loadProfile() {
    const res = await fetch('/api/me');
    if (!res.ok) { location.href = 'login.html'; return; }
    const user = await res.json();
    document.getElementById('fullName').textContent = user.full_name;
    document.getElementById('username').textContent = '@' + user.username;
    document.getElementById('phone').textContent = user.phone_number;
    document.getElementById('avatar').src = user.avatar_path ? user.avatar_path : avatarPlaceholder;
}

async function loadMyAds() {
    const res = await fetch('/api/my-ads');
    if (res.status === 401) { location.href = 'login.html'; return; }
    const list = await res.json();
    const box = document.getElementById('myAds');

    if (list.length === 0) {
        box.innerHTML = '<p class="empty">У вас пока нет объявлений</p>';
        return;
    }

    box.innerHTML = list.map(a => `
        <div class="my-ad">
            <img src="${a.image_path ? a.image_path : carPlaceholder}" alt="" width="90" height="68"
                 style="object-fit:cover;border-radius:6px;"
                 onerror="this.src='${carPlaceholder}'">
            <div class="m-info">
                <b>${a.brand} ${a.model}</b>, ${a.year}<br>
                ${a.price.toLocaleString('ru-RU')} ₸
            </div>
            <span class="status ${a.status}">${a.status === 'active' ? 'В продаже' : 'Продано'}</span>
            ${a.status === 'active'
                ? `<button class="sold-btn" data-id="${a.id}">Снять с продажи</button>`
                : ''}
        </div>
    `).join('');

    document.querySelectorAll('.sold-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Снять это объявление с продажи?')) return;
            await fetch(`/api/ads/${btn.dataset.id}/sold`, { method: 'POST' });
            loadMyAds();
        });
    });
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('addMsg');
    const data = {
        brand: document.getElementById('brand').value.trim(),
        model: document.getElementById('model').value.trim(),
        year: document.getElementById('year').value,
        price: document.getElementById('price').value,
        description: document.getElementById('description').value.trim()
    };

    const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success';
        msg.textContent = 'Объявление опубликовано!';
        e.target.reset();
        loadMyAds();
    } else if (res.status === 401) {
        location.href = 'login.html';
    } else {
        msg.className = 'msg error';
        msg.textContent = result.error || 'Ошибка';
    }
});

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
loadMyAds();
