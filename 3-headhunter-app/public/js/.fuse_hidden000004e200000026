const categoryNames = { 1: 'IT', 2: 'Продажи', 3: 'Маркетинг' };

function buildNav() {
    document.getElementById('nav').innerHTML = `
        <a href="vacancies.html">Вакансии</a>
        <a href="profile.html">Мои отклики / Профиль</a>
        <a href="#" id="logoutLink">Выйти</a>`;
    document.getElementById('logoutLink').addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('/api/logout', { method: 'POST' });
        location.href = 'login.html';
    });
}

async function loadProfile() {
    const res = await fetch('/api/me');
    if (!res.ok) { location.href = 'login.html'; return; }
    const user = await res.json();
    document.getElementById('fullName').textContent = user.full_name;
    document.getElementById('username').textContent = '@' + user.username;
}

function fmt(d) {
    return new Date(d).toLocaleDateString('ru-RU') + ' ' +
           new Date(d).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

async function loadApplications() {
    const res = await fetch('/api/applications');
    if (res.status === 401) { location.href = 'login.html'; return; }
    const list = await res.json();
    const box = document.getElementById('applications');

    if (list.length === 0) {
        box.innerHTML = '<p class="empty">У вас пока нет откликов</p>';
        return;
    }

    box.innerHTML = list.map(a => `
        <div class="application-item">
            <img src="${a.company_logo_path}" alt="Логотип">
            <div class="a-info">
                <b>${a.title}</b> — ${categoryNames[a.category] || ''}<br>
                Зарплата: ${a.salary.toLocaleString('ru-RU')} ₸<br>
                Дата отклика: ${fmt(a.apply_date)}
                <div class="cover">«${a.cover_letter}»</div>
            </div>
            <span class="status ${a.status}">${a.status === 'active' ? 'Активен' : 'Отозван'}</span>
            ${a.status === 'active'
                ? `<button class="withdraw-btn" data-id="${a.id}">Отозвать</button>`
                : ''}
        </div>
    `).join('');

    document.querySelectorAll('.withdraw-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Отозвать этот отклик?')) return;
            await fetch(`/api/applications/${btn.dataset.id}/withdraw`, { method: 'POST' });
            loadApplications();
        });
    });
}

buildNav();
loadProfile();
loadApplications();
