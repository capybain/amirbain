if (!getUser()) location.href = 'login.html';

buildNav();

async function loadProfile() {
    const res = await fetch('/api/profile', { headers: authHeaders() });
    if (res.status === 401 || res.status === 404) { logout(); return; }
    const u = await res.json();
    document.getElementById('fullName').textContent = u.full_name;
    document.getElementById('username').textContent = '@' + u.username;
    document.getElementById('phone').textContent = u.phone;
    document.getElementById('avatar').src = u.avatar_path ? u.avatar_path : AVATAR_PLACEHOLDER;
}

async function loadMyAds() {
    const list = await fetch('/api/users/me/ads', { headers: authHeaders() }).then(r => r.json());
    const box = document.getElementById('myAds');
    if (!list.length) { box.innerHTML = '<p class="empty">У вас пока нет объявлений</p>'; return; }

    box.innerHTML = list.map(a => `
        <div class="my-ad">
            <img src="${a.image_path || IMG_PLACEHOLDER}" onerror="this.src='${IMG_PLACEHOLDER}'">
            <div class="m-info">
                <b>${a.title}</b><br>
                ${formatPrice(a.price)} • ${a.category_name} • ${a.city}<br>
                <small>Создано: ${formatDate(a.created_at)}</small>
            </div>
            <span class="status ${a.status}">${a.status === 'active' ? 'Активно' : 'Продано'}</span>
            <div class="ad-actions">
                ${a.status === 'active'
                    ? `<button class="btn btn-sm btn-dark close-btn" data-id="${a.id}">Продано</button>`
                    : ''}
                <button class="btn btn-sm btn-red del-btn" data-id="${a.id}">Удалить</button>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.close-btn').forEach(b => b.addEventListener('click', async () => {
        await fetch(`/api/ads/${b.dataset.id}/close`, { method: 'PATCH', headers: authHeaders() });
        loadMyAds();
    }));
    document.querySelectorAll('.del-btn').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Удалить это объявление?')) return;
        await fetch(`/api/ads/${b.dataset.id}`, { method: 'DELETE', headers: authHeaders() });
        loadMyAds(); loadFavorites();
    }));
}

async function loadFavorites() {
    const list = await fetch('/api/favorites', { headers: authHeaders() }).then(r => r.json());
    const box = document.getElementById('favorites');
    if (!list.length) { box.innerHTML = '<p class="empty">В избранном пусто</p>'; return; }

    box.innerHTML = list.map(a => `
        <div class="fav-ad">
            <img src="${a.image_path || IMG_PLACEHOLDER}" onerror="this.src='${IMG_PLACEHOLDER}'">
            <div class="m-info">
                <b>${a.title}</b><br>
                ${formatPrice(a.price)} • ${a.category_name} • ${a.city}<br>
                <small>Продавец: ${a.seller_name} • ${a.seller_phone}</small>
            </div>
            <button class="btn btn-sm btn-red fav-del" data-id="${a.id}">Убрать</button>
        </div>
    `).join('');

    document.querySelectorAll('.fav-del').forEach(b => b.addEventListener('click', async () => {
        await fetch(`/api/favorites/${b.dataset.id}`, { method: 'DELETE', headers: authHeaders() });
        loadFavorites();
    }));
}

document.getElementById('avatarForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('avatarFile');
    const msg = document.getElementById('avatarMsg');
    if (!fileInput.files[0]) return;

    const fd = new FormData();
    fd.append('avatar', fileInput.files[0]);
    const res = await fetch('/api/profile/avatar', { method: 'POST', headers: authHeaders(), body: fd });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success'; msg.textContent = 'Фото обновлено';
        document.getElementById('avatar').src = result.avatar_path + '?t=' + Date.now();
    } else {
        msg.className = 'msg error'; msg.textContent = result.error || 'Ошибка загрузки';
    }
});

loadProfile();
loadMyAds();
loadFavorites();
