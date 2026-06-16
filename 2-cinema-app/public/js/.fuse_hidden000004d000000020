const form = document.getElementById('loginForm');
const msg = document.getElementById('msg');

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value
    };

    const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    const result = await res.json();

    if (res.ok) {

        localStorage.setItem('token', result.token);
        location.href = 'movies.html';
    } else {
        msg.className = 'msg error';
        msg.textContent = result.error || 'Ошибка входа';
    }
});
