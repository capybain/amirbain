const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'headhunter',
    password: '1234',
    port: 5432,
});

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: 'headhunter-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));
app.use(express.static(path.join(__dirname, 'public')));

function requireAuth(req, res, next) {
    if (!req.session.userId) return res.status(401).json({ error: 'Требуется вход в систему' });
    next();
}

app.post('/api/register', async (req, res) => {
    try {
        const { full_name, username, password } = req.body;
        if (!full_name || !username || !password) {
            return res.status(400).json({ error: 'Заполните все поля' });
        }
        const exists = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
        if (exists.rows.length > 0) {
            return res.status(400).json({ error: 'Такой логин уже занят' });
        }
        const password_hash = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (username, password_hash, full_name) VALUES ($1, $2, $3)',
            [username, password_hash, full_name]
        );
        res.status(201).json({ message: 'Регистрация успешна' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Введите логин и пароль' });
        }
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Неверный логин или пароль' });
        }
        const user = result.rows[0];
        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) return res.status(400).json({ error: 'Неверный логин или пароль' });

        req.session.userId = user.id;
        res.json({ message: 'Вход выполнен' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ message: 'Выход выполнен' }));
});

app.get('/api/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Не авторизован' });
    const result = await pool.query(
        'SELECT id, username, full_name FROM users WHERE id = $1', [req.session.userId]
    );
    res.json(result.rows[0]);
});

app.get('/api/vacancies', async (req, res) => {
    try {
        const { category, experience, sort } = req.query;
        let sql = 'SELECT * FROM vacancies WHERE 1=1';
        const params = [];

        if (category) {
            params.push(category);
            sql += ` AND category = $${params.length}`;
        }

        if (experience !== undefined && experience !== '') {
            params.push(experience);
            if (experience === '0') sql += ` AND experience_required = $${params.length}`;
            else sql += ` AND experience_required >= $${params.length}`;
        }

        if (sort === 'salary_asc') sql += ' ORDER BY salary ASC';
        else if (sort === 'salary_desc') sql += ' ORDER BY salary DESC';
        else sql += ' ORDER BY id ASC';

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/applications', requireAuth, async (req, res) => {
    try {
        const { vacancy_id, cover_letter } = req.body;
        if (!vacancy_id || !cover_letter || !cover_letter.trim()) {
            return res.status(400).json({ error: 'Напишите сопроводительное письмо' });
        }

        const vac = await pool.query('SELECT id FROM vacancies WHERE id = $1', [vacancy_id]);
        if (vac.rows.length === 0) return res.status(404).json({ error: 'Вакансия не найдена' });

        await pool.query(
            `INSERT INTO applications (user_id, vacancy_id, cover_letter, status)
             VALUES ($1, $2, $3, 'active')`,
            [req.session.userId, vacancy_id, cover_letter.trim()]
        );
        res.status(201).json({ message: 'Отклик отправлен' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/applications', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT a.id, a.apply_date, a.cover_letter, a.status,
                    v.title, v.category, v.salary, v.company_logo_path
             FROM applications a
             JOIN vacancies v ON v.id = a.vacancy_id
             WHERE a.user_id = $1
             ORDER BY a.id DESC`,
            [req.session.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/applications/:id/withdraw', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE applications SET status = 'withdrawn'
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.id, req.session.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Отклик не найден' });
        res.json({ message: 'Отклик отозван' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
