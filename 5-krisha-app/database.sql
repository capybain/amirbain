DROP TABLE IF EXISTS favorites CASCADE;
DROP TABLE IF EXISTS ads CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE categories (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(200) NOT NULL,
    phone         VARCHAR(50) NOT NULL,
    avatar_path   VARCHAR(500)
);

CREATE TABLE ads (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    price       INTEGER NOT NULL CHECK (price > 0),
    rooms       INTEGER DEFAULT 0 CHECK (rooms >= 0),
    area        DECIMAL(10,2) CHECK (area > 0),
    city        VARCHAR(100) NOT NULL,
    image_path  VARCHAR(500),
    status      VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','sold')),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE favorites (
    id       SERIAL PRIMARY KEY,
    user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ad_id    INTEGER NOT NULL REFERENCES ads(id) ON DELETE CASCADE,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, ad_id)
);

INSERT INTO categories (name) VALUES
('Квартира'),
('Дом'),
('Офис'),
('Коммерческая недвижимость'),
('Земельный участок');

INSERT INTO users (username, password_hash, full_name, phone, avatar_path) VALUES
('seller_almaty',    'seed-no-login', 'Тимур Муратов',    '+7 701 123 45 67', NULL),
('astana_owner',     'seed-no-login', 'Айгуль Нуржанова', '+7 702 234 56 78', NULL),
('shymkent_realtor', 'seed-no-login', 'Бауыржан Садыков', '+7 703 345 67 89', NULL);

INSERT INTO ads (user_id, category_id, title, description, price, rooms, area, city, image_path, status, created_at) VALUES
(1, 1, '2-комнатная квартира в Медеуском районе', 'Светлая квартира в элитном жилом комплексе. Ремонт евро, мебель и техника остаются. Развитая инфраструктура, школа и садик рядом.', 45000000, 2, 68.5, 'Алматы', '/static/images/ads/1.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(2, 1, 'Сдам 1-комнатную квартиру в БЦ "Москва"', 'Уютная студия с современным ремонтом. Wi-Fi, кондиционер, подземный паркинг. Без комиссии. Для одного или пары.', 200000, 1, 42.0, 'Астана', '/static/images/ads/2.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(1, 2, 'Продажа коттеджа в микрорайоне Таугуль', '3-этажный дом с бассейном и сауной. Участок 12 соток. Свой газ, вода, центральная канализация. Отличное состояние.', 125000000, 5, 245.0, 'Алматы', '/static/images/ads/3.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(3, 3, 'Офисное помещение в бизнес-центре "Шымкент Плаза"', 'Офис класса B. Отдельный вход, ресепшн, конференц-зал. Круглосуточная охрана, видеонаблюдение.', 25000000, 0, 85.0, 'Шымкент', '/static/images/ads/4.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(2, 1, '3-комнатная квартира в центре', 'Просторная квартира после капремонта. Пластиковые окна, натяжные потолки. Рядом парк, ТРЦ, остановки.', 28000000, 3, 82.0, 'Караганда', '/static/images/ads/5.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '7 days'),
(3, 4, 'Помещение свободного назначения на первом этаже', 'Отлично подходит под магазин, аптеку, стоматологию. Высокий трафик. Отдельный вход, все коммуникации.', 55000000, 0, 120.0, 'Астана', '/static/images/ads/6.jpg', 'sold', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(1, 5, 'Участок 6 соток в элитном поселке', 'Документы готовы, электричество и газ на границе. Поселок охраняемый, центральный водопровод.', 18000000, 0, 6.0, 'Алматы', '/static/images/ads/7.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '20 days'),
(2, 2, 'Аренда таунхауса в районе Есиль', 'Современный таунхаус 120 м². Свой дворик, гараж на 2 машины. Мебель, техника, посуда. Для семьи.', 350000, 4, 120.0, 'Астана', '/static/images/ads/8.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '1 day'),
(3, 1, '1-комнатная квартира с видом на море', 'Новостройка, сдача в этом году. Чистовая отделка. Закрытый двор, видеонаблюдение.', 22000000, 1, 45.0, 'Актау', '/static/images/ads/9.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(1, 3, 'Аренда офиса в бизнес-центре "Нурлы Тау"', 'Престижный БЦ, панорамные окна. Отделка под ключ. Кофе-пойнт, переговорные. До метро 5 минут.', 450000, 0, 65.0, 'Алматы', '/static/images/ads/10.jpg', 'active', CURRENT_TIMESTAMP - INTERVAL '8 days');
