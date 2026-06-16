const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'krisha_app',
    password: '1234',
    port: 5432,
});

const app = express();
const PORT = 3000;

const ADS_DIR = path.join(__dirname, 'public', 'images', 'ads');
const AVATARS_DIR = path.join(__dirname, 'public', 'images', 'avatars');
[ADS_DIR, AVATARS_DIR].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));
app.use('/static', express.static(path.join(__dirname, 'public')));

function makeUploader(dir) {
    return multer({
        storage: multer.diskStorage({
            destination: (req, file, cb) => cb(null, dir),
            filename: (req, file, cb) => {
                const ext = path.extname(file.originalname).toLowerCase();
                cb(null, Date.now() + '_' + Math.round(Math.random() * 1e5) + ext);
            }
        }),
        fileFilter: (req, file, cb) => {
            if (['image/jpeg', 'image/png'].includes(file.mimetype)) cb(null, true);
            else cb(new Error('Можно загружать только JPG или PNG'));
        }
    });
}
const uploadAd = makeUploader(ADS_DIR);
const uploadAvatar = makeUploader(AVATARS_DIR);

function requireAuth(req, res, next) {
    const userId = parseInt(req.headers['x-user-id'], 10);
    if (!userId) return res.status(401).json({ error: 'Требуется авторизация' });
    req.userId = userId;
    next();
}

app.post('/api/register', async (req, res) => {
    try {
        const { username, full_name, phone, password } = req.body;
        if (!username || !full_name || !phone || !password) {
            return res.status(400).json({ error: 'Заполните все поля' });
        }
        const exists = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
        if (exists.rows.length > 0) {
            return res.status(400).json({ error: 'Такой логин уже занят' });
        }
        const password_hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (username, full_name, phone, password_hash)
             VALUES ($1, $2, $3, $4) RETURNING id, username, full_name`,
            [username, full_name, phone, password_hash]
        );
        res.status(201).json(result.rows[0]);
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

        res.json({ id: user.id, username: user.username, full_name: user.full_name });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/profile', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, full_name, phone, avatar_path FROM users WHERE id = $1',
            [req.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/profile/avatar', requireAuth, uploadAvatar.single('avatar'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
        const avatarPath = '/static/images/avatars/' + req.file.filename;
        await pool.query('UPDATE users SET avatar_path = $1 WHERE id = $2', [avatarPath, req.userId]);
        res.json({ message: 'Аватар обновлён', avatar_path: avatarPath });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/categories', async (req, res) => {
    const result = await pool.query('SELECT * FROM categories ORDER BY id');
    res.json(result.rows);
});

app.get('/api/cities', async (req, res) => {
    const result = await pool.query(
        `SELECT DISTINCT city FROM ads WHERE status = 'active' ORDER BY city`);
    res.json(result.rows.map(r => r.city));
});

app.get('/api/ads', async (req, res) => {
    try {
        const { city, price_from, price_to, rooms, category, sort, search } = req.query;
        let sql = `SELECT a.*, c.name AS category_name, u.full_name AS seller_name, u.phone AS seller_phone
                   FROM ads a
                   JOIN categories c ON c.id = a.category_id
                   JOIN users u ON u.id = a.user_id
                   WHERE a.status = 'active'`;
        const params = [];

        if (city) { params.push(city); sql += ` AND a.city = $${params.length}`; }
        if (category) { params.push(category); sql += ` AND a.category_id = $${params.length}`; }
        if (price_from) { params.push(price_from); sql += ` AND a.price >= $${params.length}`; }
        if (price_to) { params.push(price_to); sql += ` AND a.price <= $${params.length}`; }
        if (rooms !== undefined && rooms !== '') {
            params.push(rooms);

            if (rooms === '4') sql += ` AND a.rooms >= $${params.length}`;
            else sql += ` AND a.rooms = $${params.length}`;
        }
        if (search) { params.push('%' + search + '%'); sql += ` AND a.title ILIKE $${params.length}`; }

        if (sort === 'price_asc') sql += ' ORDER BY a.price ASC';
        else if (sort === 'price_desc') sql += ' ORDER BY a.price DESC';
        else sql += ' ORDER BY a.created_at DESC';

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/ads', requireAuth, uploadAd.single('image'), async (req, res) => {
    try {
        const { category_id, title, description, price, rooms, area, city } = req.body;
        const p = parseInt(price, 10);
        const r = parseInt(rooms, 10) || 0;
        const a = parseFloat(area);

        if (!category_id || !title || !title.trim() || !city || !city.trim()) {
            return res.status(400).json({ error: 'Заполните категорию, заголовок и город' });
        }
        if (!p || p <= 0) return res.status(400).json({ error: 'Цена должна быть больше нуля' });
        if (r < 0) return res.status(400).json({ error: 'Количество комнат не может быть отрицательным' });
        if (!a || a <= 0) return res.status(400).json({ error: 'Площадь должна быть больше нуля' });

        const imagePath = req.file ? '/static/images/ads/' + req.file.filename : null;

        const result = await pool.query(
            `INSERT INTO ads (user_id, category_id, title, description, price, rooms, area, city, image_path, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active') RETURNING id`,
            [req.userId, category_id, title.trim(), description || '', p, r, a, city.trim(), imagePath]
        );
        res.status(201).json({ message: 'Объявление создано', id: result.rows[0].id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/users/me/ads', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT a.*, c.name AS category_name FROM ads a
             JOIN categories c ON c.id = a.category_id
             WHERE a.user_id = $1 ORDER BY a.created_at DESC`,
            [req.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.patch('/api/ads/:id/close', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE ads SET status = 'sold' WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.id, req.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Объявление не найдено' });
        res.json({ message: 'Отмечено как проданное' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.delete('/api/ads/:id', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM ads WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.userId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Объявление не найдено' });
        res.json({ message: 'Объявление удалено' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/favorites', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT a.*, c.name AS category_name, u.full_name AS seller_name, u.phone AS seller_phone
             FROM favorites f
             JOIN ads a ON a.id = f.ad_id
             JOIN categories c ON c.id = a.category_id
             JOIN users u ON u.id = a.user_id
             WHERE f.user_id = $1
             ORDER BY f.added_at DESC`,
            [req.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/favorites', requireAuth, async (req, res) => {
    try {
        const { ad_id } = req.body;
        if (!ad_id) return res.status(400).json({ error: 'Не указано объявление' });
        await pool.query(
            `INSERT INTO favorites (user_id, ad_id) VALUES ($1, $2)
             ON CONFLICT (user_id, ad_id) DO NOTHING`,
            [req.userId, ad_id]
        );
        res.status(201).json({ message: 'Добавлено в избранное' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.delete('/api/favorites/:adId', requireAuth, async (req, res) => {
    try {
        await pool.query('DELETE FROM favorites WHERE user_id = $1 AND ad_id = $2',
            [req.userId, req.params.adId]);
        res.json({ message: 'Удалено из избранного' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
