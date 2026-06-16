function getUser() {
    try { return JSON.parse(localStorage.getItem('user')); }
    catch (e) { return null; }
}
function setUser(u) { localStorage.setItem('user', JSON.stringify(u)); }
function logout() { localStorage.removeItem('user'); location.href = 'login.html'; }

function authHeaders(extra) {
    const u = getUser();
    return Object.assign({ 'X-User-Id': u ? u.id : '' }, extra || {});
}

const IMG_PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="280" height="180"><rect width="280" height="180" fill="#dde3ec"/><text x="140" y="96" font-family="Arial" font-size="16" fill="#9aa6b6" text-anchor="middle">Нет фото</text></svg>'
);
const AVATAR_PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><rect width="110" height="110" fill="#dde3ec"/><circle cx="55" cy="42" r="22" fill="#9fb2c4"/><ellipse cx="55" cy="95" rx="34" ry="24" fill="#9fb2c4"/></svg>'
);

function formatPrice(p) { return Number(p).toLocaleString('ru-RU') + ' ₸'; }
function formatDate(d) {
    const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    const dt = new Date(d);
    return dt.getDate() + ' ' + months[dt.getMonth()] + ' ' + dt.getFullYear();
}

function roomsText(r) {
    if (r === 0) return 'Студия / без комнат';
    return r + '-комн.';
}

function buildNav() {
    const nav = document.getElementById('nav');
    if (!nav) return;
    const u = getUser();
    if (u) {
        nav.innerHTML = `
            <a href="ads.html">Объявления</a>
            <a href="profile.html">Мои объявления / Профиль</a>
            <span class="username">${u.full_name}</span>
            <a href="#" id="logoutLink">Выйти</a>`;
        document.getElementById('logoutLink').addEventListener('click', (e) => { e.preventDefault(); logout(); });
    } else {
        nav.innerHTML = `
            <a href="ads.html">Объявления</a>
            <a href="login.html">Войти</a>
            <a href="register.html">Регистрация</a>`;
    }
}
