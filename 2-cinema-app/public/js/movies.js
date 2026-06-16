const genreNames = { 1: 'Боевик', 2: 'Комедия', 3: 'Драма' };

function isLoggedIn() { return !!localStorage.getItem('token'); }

function buildNav() {
    const nav = document.getElementById('nav');
    if (isLoggedIn()) {
        nav.innerHTML = `
            <a href="movies.html">Афиша</a>
            <a href="profile.html">Мои билеты / Профиль</a>
            <a href="#" id="logoutLink">Выйти</a>`;
        document.getElementById('logoutLink').addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('token');
            location.href = 'login.html';
        });
    } else {
        nav.innerHTML = `
            <a href="movies.html">Афиша</a>
            <a href="login.html">Войти</a>
            <a href="register.html">Регистрация</a>`;
    }
}

async function loadMovies() {
    const genre = document.getElementById('filterGenre').value;
    const age = document.getElementById('filterAge').value;
    const sort = document.getElementById('sortPrice').value;

    const params = new URLSearchParams();
    if (genre) params.append('genre', genre);
    if (age) params.append('age_rating', age);
    if (sort) params.append('sort', sort);

    const res = await fetch('/api/movies?' + params.toString());
    const movies = await res.json();
    const grid = document.getElementById('moviesGrid');

    if (movies.length === 0) {
        grid.innerHTML = '<p class="empty">Фильмы не найдены</p>';
        return;
    }

    const today = new Date().toISOString().split('T')[0];

    grid.innerHTML = movies.map(m => `
        <div class="movie-card">
            <img src="${m.poster_path}" alt="${m.title}">
            <div class="movie-body">
                <div class="movie-title">${m.title}</div>
                <div>
                    <span class="badge">${genreNames[m.genre] || 'Фильм'}</span>
                    <span class="badge age">${m.age_rating}+</span>
                </div>
                <p class="movie-desc">${m.description || ''}</p>
                <div class="movie-price">${m.ticket_price.toLocaleString('ru-RU')} ₸ / билет</div>

                <form class="buy-form" data-movie="${m.id}">
                    <div class="row">
                        <div>
                            <label>Дата сеанса</label>
                            <input type="date" class="show-date" min="${today}" required>
                        </div>
                        <div>
                            <label>Кол-во</label>
                            <input type="number" class="qty" min="1" value="1" required>
                        </div>
                    </div>
                    <button type="submit" class="primary-btn">Купить билет</button>
                    <div class="msg"></div>
                </form>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.buy-form').forEach(f => f.addEventListener('submit', handleBuy));
}

async function handleBuy(e) {
    e.preventDefault();
    const form = e.target;
    const msg = form.querySelector('.msg');

    if (!isLoggedIn()) { location.href = 'login.html'; return; }

    const qty = parseInt(form.querySelector('.qty').value, 10);
    const date = form.querySelector('.show-date').value;

    if (!date) { showErr(msg, 'Выберите дату сеанса'); return; }
    if (!qty || qty < 1) { showErr(msg, 'Количество должно быть не меньше 1'); return; }
    if (new Date(date) < new Date(new Date().toISOString().split('T')[0])) {
        showErr(msg, 'Дата сеанса не может быть в прошлом'); return;
    }

    const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify({ movie_id: form.dataset.movie, show_date: date, quantity: qty })
    });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success';
        msg.textContent = `Куплено ${result.quantity} бил. на сумму ${result.total_price.toLocaleString('ru-RU')} ₸`;
        form.reset();
        form.querySelector('.qty').value = 1;
    } else if (res.status === 401) {
        location.href = 'login.html';
    } else {
        showErr(msg, result.error || 'Ошибка покупки');
    }
}

function showErr(el, text) { el.className = 'msg error'; el.textContent = text; }

['filterGenre', 'filterAge', 'sortPrice'].forEach(id =>
    document.getElementById(id).addEventListener('change', loadMovies));

buildNav();
loadMovies();
