const categoryNames = { 1: 'IT', 2: 'Продажи', 3: 'Маркетинг' };
let currentUser = null;

function expText(years) {
    if (years === 0) return 'Без опыта';
    return `Опыт от ${years} ${years === 1 ? 'года' : 'лет'}`;
}

async function initNav() {
    const nav = document.getElementById('nav');
    try {
        const res = await fetch('/api/me');
        if (res.ok) {
            currentUser = await res.json();
            nav.innerHTML = `
                <a href="vacancies.html">Вакансии</a>
                <a href="profile.html">Мои отклики / Профиль</a>
                <a href="#" id="logoutLink">Выйти</a>`;
            document.getElementById('logoutLink').addEventListener('click', async (e) => {
                e.preventDefault();
                await fetch('/api/logout', { method: 'POST' });
                location.href = 'login.html';
            });
        } else {
            nav.innerHTML = `
                <a href="vacancies.html">Вакансии</a>
                <a href="login.html">Войти</a>
                <a href="register.html">Регистрация</a>`;
        }
    } catch (e) {
        nav.innerHTML = `<a href="login.html">Войти</a>`;
    }
}

async function loadVacancies() {
    const category = document.getElementById('filterCategory').value;
    const experience = document.getElementById('filterExp').value;
    const sort = document.getElementById('sortSalary').value;

    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (experience !== '') params.append('experience', experience);
    if (sort) params.append('sort', sort);

    const res = await fetch('/api/vacancies?' + params.toString());
    const list = await res.json();
    const box = document.getElementById('vacanciesList');

    if (list.length === 0) {
        box.innerHTML = '<p class="empty">Вакансии не найдены</p>';
        return;
    }

    box.innerHTML = list.map(v => `
        <div class="vacancy-card">
            <img src="${v.company_logo_path}" alt="Логотип">
            <div class="vacancy-body">
                <div class="vacancy-title">${v.title}</div>
                <div class="salary">${v.salary.toLocaleString('ru-RU')} ₸</div>
                <div>
                    <span class="badge">${categoryNames[v.category] || ''}</span>
                    <span class="badge">${expText(v.experience_required)}</span>
                </div>
                <p class="vacancy-desc">${v.description}</p>

                <form class="apply-form" data-vacancy="${v.id}">
                    <textarea class="cover-letter" placeholder="Сопроводительное письмо..." required></textarea>
                    <button type="submit" class="primary-btn">Откликнуться</button>
                    <div class="msg"></div>
                </form>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.apply-form').forEach(f => f.addEventListener('submit', handleApply));
}

async function handleApply(e) {
    e.preventDefault();
    const form = e.target;
    const msg = form.querySelector('.msg');

    if (!currentUser) { location.href = 'login.html'; return; }

    const cover = form.querySelector('.cover-letter').value.trim();
    if (!cover) { msg.className = 'msg error'; msg.textContent = 'Напишите сопроводительное письмо'; return; }

    const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vacancy_id: form.dataset.vacancy, cover_letter: cover })
    });
    const result = await res.json();

    if (res.ok) {
        msg.className = 'msg success';
        msg.textContent = 'Отклик отправлен!';
        form.querySelector('.cover-letter').value = '';
    } else if (res.status === 401) {
        location.href = 'login.html';
    } else {
        msg.className = 'msg error';
        msg.textContent = result.error || 'Ошибка отклика';
    }
}

['filterCategory', 'filterExp', 'sortSalary'].forEach(id =>
    document.getElementById(id).addEventListener('change', loadVacancies));

initNav();
loadVacancies();
