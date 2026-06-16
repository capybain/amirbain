const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'cinema_app',
    password: '1234',
    port: 5432,
});

const app = express();
const PORT = 3000;
const SECRET = 'cinema-secret-key';

const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, 'avatar_' + req.userId + '_' + Date.now() + ext);
    }
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (['image/jpeg', 'image/png'].includes(file.mimetype)) cb(null, true);
        else cb(new Error('Можно загружать только JPG или PNG'));
    }
});

function base64url(str) {
    return Buffer.from(str).toString('base64')
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function signToken(userId) {

    const payload = base64url(JSON.stringify({ userId, exp: Date.now() + 86400000 }));
    const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
    return payload + '.' + sig;
}
function verifyToken(token) {
    try {
        const [payload, sig] = token.split('.');
        const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
        if (sig !== expected) return null;
        const data = JSON.parse(Buffer.from(payload, 'base64').toString());
        if (Date.now() > data.exp) return null;
        return data.userId;
    } catch (e) {
        return null;
    }
}

function requireAuth(req, res, next) {
    const header = req.headers['authorization'] || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const userId = token ? verifyToken(token) : null;
    if (!userId) return res.status(401).json({ error: 'Требуется авторизация' });
    req.userId = userId;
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

        const token = signToken(user.id);
        res.json({ token, full_name: user.full_name });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/movies', async (req, res) => {
    try {
        const { genre, age_rating, sort } = req.query;
        let sql = 'SELECT * FROM movies WHERE 1=1';
        const params = [];

        if (genre) {
            params.push(genre);
            sql += ` AND genre = $${params.length}`;
        }
        if (age_rating) {
            params.push(age_rating);
            sql += ` AND age_rating = $${params.length}`;
        }
        if (sort === 'price_asc') sql += ' ORDER BY ticket_price ASC';
        else if (sort === 'price_desc') sql += ' ORDER BY ticket_price DESC';
        else sql += ' ORDER BY id ASC';

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/tickets', requireAuth, async (req, res) => {
    try {
        const { movie_id, show_date, quantity } = req.body;
        const qty = parseInt(quantity, 10);

        if (!movie_id || !show_date) {
            return res.status(400).json({ error: 'Выберите фильм и дату сеанса' });
        }

        if (!qty || qty < 1) {
            return res.status(400).json({ error: 'Количество билетов должно быть не меньше 1' });
        }

        const show = new Date(show_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (show < today) {
            return res.status(400).json({ error: 'Дата сеанса не может быть в прошлом' });
        }

        const movieRes = await pool.query('SELECT ticket_price FROM movies WHERE id = $1', [movie_id]);
        if (movieRes.rows.length === 0) {
            return res.status(404).json({ error: 'Фильм не найден' });
        }

        const total_price = qty * movieRes.rows[0].ticket_price;
        await pool.query(
            `INSERT INTO tickets (user_id, movie_id, show_date, quantity, total_price, status)
             VALUES ($1, $2, $3, $4, $5, 'active')`,
            [req.userId, movie_id, show_date, qty, total_price]
        );
        res.status(201).json({ message: 'Билет куплен', total_price, quantity: qty });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/tickets/:id/refund', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE tickets SET status = 'refunded'
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.id, req.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Билет не найден' });
        }
        res.json({ message: 'Билет возвращён' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/profile', requireAuth, async (req, res) => {
    try {
        const userRes = await pool.query(
            'SELECT id, username, full_name, avatar_path FROM users WHERE id = $1',
            [req.userId]
        );
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        const ticketsRes = await pool.query(
            `SELECT t.id, t.show_date, t.quantity, t.total_price, t.status,
                    m.title, m.genre, m.poster_path
             FROM tickets t
             JOIN movies m ON m.id = t.movie_id
             WHERE t.user_id = $1
             ORDER BY t.id DESC`,
            [req.userId]
        );
        res.json({ user: userRes.rows[0], tickets: ticketsRes.rows });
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
            [avatarPath, req.userId]);
        res.json({ message: 'Аватар обновлён', avatar_path: avatarPath });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
