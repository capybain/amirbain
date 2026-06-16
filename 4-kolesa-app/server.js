const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'kolesa_app',
    password: '1234',
    port: 5432,
});

const app = express();
const PORT = 3000;

const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: 'kolesa-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));
app.use(express.static(path.join(__dirname, 'public')));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, 'avatar_' + req.session.userId + '_' + Date.now() + ext);
    }
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (['image/jpeg', 'image/png'].includes(file.mimetype)) cb(null, true);
        else cb(new Error('Можно загружать только JPG или PNG'));
    }
});

function requireAuth(req, res, next) {
    if (!req.session.userId) return res.status(401).json({ error: 'Требуется вход в систему' });
    next();
}

app.post('/api/register', async (req, res) => {
    try {
        const { full_name, username, password, phone_number } = req.body;
        if (!full_name || !username || !password || !phone_number) {
            return res.status(400).json({ error: 'Заполните все поля' });
        }
        const exists = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
        if (exists.rows.length > 0) {
            return res.status(400).json({ error: 'Такой логин уже занят' });
        }
        const password_hash = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (username, password_hash, full_name, phone_number) VALUES ($1, $2, $3, $4)',
            [username, password_hash, full_name, phone_number]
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
        'SELECT id, username, full_name, phone_number, avatar_path FROM users WHERE id = $1',
        [req.session.userId]
    );
    res.json(result.rows[0]);
});

app.get('/api/ads', async (req, res) => {
    try {
        const { brand, year_from, year_to, sort } = req.query;

        let sql = `SELECT a.*, u.phone_number, u.full_name AS seller_name
                   FROM ads a JOIN users u ON u.id = a.user_id
                   WHERE a.status = 'active'`;
        const params = [];

        if (brand) {
            params.push(brand);
            sql += ` AND a.brand = $${params.length}`;
        }
        if (year_from) {
            params.push(year_from);
            sql += ` AND a.year >= $${params.length}`;
        }
        if (year_to) {
            params.push(year_to);
            sql += ` AND a.year <= $${params.length}`;
        }
        if (sort === 'price_asc') sql += ' ORDER BY a.price ASC';
        else if (sort === 'price_desc') sql += ' ORDER BY a.price DESC';
        else sql += ' ORDER BY a.id DESC';

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/brands', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT DISTINCT brand FROM ads WHERE status = 'active' ORDER BY brand`);
        res.json(result.rows.map(r => r.brand));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/ads', requireAuth, async (req, res) => {
    try {
        const { brand, model, year, price, description } = req.body;
        const y = parseInt(year, 10);
        const p = parseInt(price, 10);

        if (!brand || !model || !y || !p) {
            return res.status(400).json({ error: 'Заполните марку, модель, год и цену' });
        }
        if (y < 1900 || y > 2100) return res.status(400).json({ error: 'Некорректный год' });
        if (p <= 0) return res.status(400).json({ error: 'Цена должна быть больше нуля' });

        await pool.query(
            `INSERT INTO ads (user_id, brand, model, year, price, description, image_path, status)
             VALUES ($1, $2, $3, $4, $5, $6, NULL, 'active')`,
            [req.session.userId, brand, model, y, p, description || '']
        );
        res.status(201).json({ message: 'Объявление добавлено' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/my-ads', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM ads WHERE user_id = $1 ORDER BY id DESC', [req.session.userId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/ads/:id/sold', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE ads SET status = 'sold'
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.id, req.session.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Объявление не найдено' });
        res.json({ message: 'Снято с продажи' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/profile/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
        const avatarPath = 'uploads/' + req.file.filename;
        await pool.query('UPDATE users SET avatar_path = $1 WHERE id = $2',
            [avatarPath, req.session.userId]);
        res.json({ message: 'Аватар обновлён', avatar_path: avatarPath });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
