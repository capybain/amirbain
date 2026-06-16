const carPlaceholder = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#e3e7ef"/><text x="160" y="105" font-family="Arial" font-size="18" fill="#9aa6b6" text-anchor="middle">Нет фото</text></svg>'
);

async function initNav() {
    const nav = document.getElementById('nav');
    try {
        const res = await fetch('/api/me');
        if (res.ok) {
            nav.innerHTML = `
                <a href="cars.html">Объявления</a>
                <a href="profile.html">Мои объявления / Профиль</a>
                <a href="#" id="logoutLink">Выйти</a>`;
            document.getElementById('logoutLink').addEventListener('click', async (e) => {
                e.preventDefault();
                await fetch('/api/logout', { method: 'POST' });
                location.href = 'login.html';
            });
        } else {
            nav.innerHTML = `
                <a href="cars.html">Объявления</a>
                <a href="login.html">Войти</a>
                <a href="register.html">Регистрация</a>`;
        }
    } catch (e) {
        nav.innerHTML = `<a href="login.html">Войти</a>`;
    }
}

async function loadBrands() {
    const res = await fetch('/api/brands');
    const brands = await res.json();
    const select = document.getElementById('filterBrand');
    brands.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b; opt.textContent = b;
        select.appendChild(opt);
    });
}

async function loadCars() {
    const brand = document.getElementById('filterBrand').value;
    const yearFrom = document.getElementById('yearFrom').value;
    const yearTo = document.getElementById('yearTo').value;
    const sort = document.getElementById('sortPrice').value;

    const params = new URLSearchParams();
    if (brand) params.append('brand', brand);
    if (yearFrom) params.append('year_from', yearFrom);
    if (yearTo) params.append('year_to', yearTo);
    if (sort) params.append('sort', sort);

    const res = await fetch('/api/ads?' + params.toString());
    const cars = await res.json();
    const grid = document.getElementById('carsGrid');

    if (cars.length === 0) {
        grid.innerHTML = '<p class="empty">Объявления не найдены</p>';
        return;
    }

    grid.innerHTML = cars.map(c => `
        <div class="car-card">
            <img src="${c.image_path ? c.image_path : carPlaceholder}" alt="${c.brand} ${c.model}"
                 onerror="this.src='${carPlaceholder}'">
            <div class="car-body">
                <div class="car-title">${c.brand} ${c.model}</div>
                <div class="car-year">${c.year} год</div>
                <div class="car-price">${c.price.toLocaleString('ru-RU')} ₸</div>
                <p class="car-desc">${c.description || ''}</p>
                <div class="car-phone">${c.phone_number} <span>— ${c.seller_name}</span></div>
            </div>
        </div>
    `).join('');
}

['filterBrand', 'yearFrom', 'yearTo', 'sortPrice'].forEach(id =>
    document.getElementById(id).addEventListener('change', loadCars));

initNav();
loadBrands();
loadCars();
