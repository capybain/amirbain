async function loadDictionaries() {
    const [cities, cats] = await Promise.all([
        fetch('/api/cities').then(r => r.json()),
        fetch('/api/categories').then(r => r.json())
    ]);

    const citySel = document.getElementById('filterCity');
    cities.forEach(c => {
        const o = document.createElement('option'); o.value = c; o.textContent = c; citySel.appendChild(o);
    });

    const catFilter = document.getElementById('filterCategory');
    const catForm = document.getElementById('category_id');
    cats.forEach(c => {
        const o1 = document.createElement('option'); o1.value = c.id; o1.textContent = c.name; catFilter.appendChild(o1);
        const o2 = document.createElement('option'); o2.value = c.id; o2.textContent = c.name; catForm.appendChild(o2);
    });
}

async function loadAds() {
    const params = new URLSearchParams();
    const search = document.getElementById('search').value.trim();
    const city = document.getElementById('filterCity').value;
    const category = document.getElementById('filterCategory').value;
    const rooms = document.getElementById('filterRooms').value;
    const priceFrom = document.getElementById('priceFrom').value;
    const priceTo = document.getElementById('priceTo').value;
    const sort = document.getElementById('sort').value;

    if (search) params.append('search', search);
    if (city) params.append('city', city);
    if (category) params.append('category', category);
    if (rooms !== '') params.append('rooms', rooms);
    if (priceFrom) params.append('price_from', priceFrom);
    if (priceTo) params.append('price_to', priceTo);
    if (sort) params.append('sort', sort);

    const ads = await fetch('/api/ads?' + params.toString()).then(r => r.json());
    const grid = document.getElementById('adsGrid');

    if (ads.length === 0) {
        grid.innerHTML = '<p class="empty">Объявления не найдены</p>';
        return;
    }

    grid.innerHTML = ads.map(a => `
        <div class="ad-card">
            <img src="${a.image_path || IMG_PLACEHOLDER}" alt="${a.title}" onerror="this.src='${IMG_PLACEHOLDER}'">
            <div class="ad-body">
                <div class="ad-price">${formatPrice(a.price)}</div>
                <div class="ad-title">${a.title}</div>
                <span class="badge">${a.category_name}</span>
                <div class="ad-params">${roomsText(a.rooms)} • ${a.area} м² • ${a.city}</div>
                <div class="ad-seller">Продавец: ${a.seller_name} • ${a.seller_phone}</div>
                <button class="fav-btn" data-id="${a.id}">♡ В избранное</button>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.fav-btn').forEach(btn => {
        btn.addEventListener('click', () => addToFavorites(btn.dataset.id, btn));
    });
}

async function addToFavorites(adId, btn) {
    if (!getUser()) { location.href = 'login.html'; return; }
    const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ad_id: adId })
    });
    if (res.status === 401) { location.href = 'login.html'; return; }
    if (res.ok) { btn.textContent = '♥ В избранном'; btn.disabled = true; }
}

const modal = document.getElementById('modal');

document.getElementById('openModalBtn').addEventListener('click', () => {
    if (!getUser()) { location.href = 'login.html'; return; }
    modal.classList.add('open');
});
document.getElementById('closeModal').addEventListener('click', () => modal.classList.remove('open'));
modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

document.getElementById('adForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('adMsg');

    const price = parseInt(document.getElementById('price').value, 10);
    const rooms = parseInt(document.getElementById('rooms').value, 10);
    const area = parseFloat(document.getElementById('area').value);
    const title = document.getElementById('title').value.trim();
    const city = document.getElementById('city').value.trim();

    if (!title) return showErr(msg, 'Введите заголовок');
    if (!city) return showErr(msg, 'Введите город');
    if (!price || price <= 0) return showErr(msg, 'Цена должна быть больше нуля');
    if (rooms < 0) return showErr(msg, 'Комнаты не могут быть отрицательными');
    if (!area || area <= 0) return showErr(msg, 'Площадь должна быть больше нуля');

    const fd = new FormData();
    fd.append('category_id', document.getElementById('category_id').value);
    fd.append('title', title);
    fd.append('description', document.getElementById('description').value.trim());
    fd.append('price', price);
    fd.append('rooms', rooms);
    fd.append('area', area);
    fd.append('city', city);
    const file = document.getElementById('image').files[0];
    if (file) fd.append('image', file);

    const res = await fetch('/api/ads', { method: 'POST', headers: authHeaders(), body: fd });
    const result = await res.json();

    if (res.ok) {
        modal.classList.remove('open');
        e.target.reset();
        loadAds();
    } else if (res.status === 401) {
        location.href = 'login.html';
    } else {
        showErr(msg, result.error || 'Ошибка');
    }
});

function showErr(el, text) { el.className = 'msg error'; el.textContent = text; }

['filterCity', 'filterCategory', 'filterRooms', 'sort'].forEach(id =>
    document.getElementById(id).addEventListener('change', loadAds));
['search', 'priceFrom', 'priceTo'].forEach(id =>
    document.getElementById(id).addEventListener('input', loadAds));

buildNav();
loadDictionaries();
loadAds();
