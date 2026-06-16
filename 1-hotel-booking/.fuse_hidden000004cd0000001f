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
    database: 'hotel_booking',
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
    secret: 'hotel-booking-secret-key',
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
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Требуется вход в систему' });
    }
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
        res.json({ message: 'Регистрация успешна' });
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
        if (!ok) {
            return res.status(400).json({ error: 'Неверный логин или пароль' });
        }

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
        'SELECT id, username, full_name, avatar_path FROM users WHERE id = $1',
        [req.session.userId]
    );
    res.json(result.rows[0]);
});

app.get('/api/rooms', async (req, res) => {
    try {
        const { type, capacity, sort } = req.query;
        let sql = 'SELECT * FROM rooms WHERE 1=1';
        const params = [];

        if (type) {
            params.push(type);
            sql += ` AND type = $${params.length}`;
        }

        if (capacity) {
            params.push(capacity);
            sql += ` AND capacity >= $${params.length}`;
        }

        if (sort === 'price_asc') sql += ' ORDER BY price_per_night ASC';
        else if (sort === 'price_desc') sql += ' ORDER BY price_per_night DESC';
        else sql += ' ORDER BY id ASC';

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/bookings', requireAuth, async (req, res) => {
    try {
        const { room_id, check_in_date, check_out_date } = req.body;
        if (!room_id || !check_in_date || !check_out_date) {
            return res.status(400).json({ error: 'Выберите номер и даты' });
        }

        const checkIn = new Date(check_in_date);
        const checkOut = new Date(check_out_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (checkIn < today) {
            return res.status(400).json({ error: 'Дата заезда не может быть в прошлом' });
        }

        if (checkOut <= checkIn) {
            return res.status(400).json({ error: 'Дата выезда должна быть позже даты заезда' });
        }

        const roomRes = await pool.query('SELECT price_per_night FROM rooms WHERE id = $1', [room_id]);
        if (roomRes.rows.length === 0) {
            return res.status(404).json({ error: 'Номер не найден' });
        }

        const nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
        const total_price = nights * roomRes.rows[0].price_per_night;

        await pool.query(
            `INSERT INTO bookings (user_id, room_id, check_in_date, check_out_date, total_price, status)
             VALUES ($1, $2, $3, $4, $5, 'active')`,
            [req.session.userId, room_id, check_in_date, check_out_date, total_price]
        );
        res.json({ message: 'Бронирование создано', total_price, nights });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/bookings', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT b.id, b.check_in_date, b.check_out_date, b.total_price, b.status,
                    r.room_number, r.type, r.image_path
             FROM bookings b
             JOIN rooms r ON r.id = b.room_id
             WHERE b.user_id = $1
             ORDER BY b.id DESC`,
            [req.session.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/bookings/:id/cancel', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE bookings SET status = 'cancelled'
             WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.id, req.session.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }
        res.json({ message: 'Бронирование отменено' });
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
