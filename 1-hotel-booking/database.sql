DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(200) NOT NULL,
    avatar_path   VARCHAR(255)
);

CREATE TABLE rooms (
    id              SERIAL PRIMARY KEY,
    room_number     VARCHAR(20) NOT NULL,
    type            INTEGER NOT NULL,
    price_per_night INTEGER NOT NULL,
    capacity        INTEGER NOT NULL,
    description     TEXT,
    image_path      VARCHAR(255)
);

CREATE TABLE bookings (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER NOT NULL REFERENCES users(id),
    room_id        INTEGER NOT NULL REFERENCES rooms(id),
    check_in_date  DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_price    INTEGER NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'active'
);

INSERT INTO rooms (room_number, type, price_per_night, capacity, description, image_path) VALUES
('101', 1, 15000, 1, 'Уютный одноместный номер со всеми базовыми удобствами. Идеально подходит для индивидуальных путешественников.', 'images/rooms/room1.jpg'),
('102', 1, 20000, 2, 'Стандартный двухместный номер с одной большой кроватью (King Size) и собственной ванной комнатой.', 'images/rooms/room2.jpg'),
('103', 1, 20000, 2, 'Стандартный двухместный номер с двумя раздельными кроватями (Twin). Светлый и просторный.', 'images/rooms/room3.jpg'),
('104', 1, 18000, 1, 'Специальный одноместный номер для деловых поездок с удобной рабочей зоной и быстрым Wi-Fi.', 'images/rooms/room4.jpg'),
('105', 1, 25000, 3, 'Трехместный стандартный номер для небольшой компании или семьи с ребенком.', 'images/rooms/room5.jpg'),
('201', 2, 40000, 2, 'Просторный номер Делюкс с панорамным видом на город, мини-баром и зоной отдыха.', 'images/rooms/room6.jpg'),
('202', 2, 45000, 3, 'Семейный номер Делюкс. Включает двуспальную кровать и комфортный раскладной диван.', 'images/rooms/room7.jpg'),
('203', 2, 40000, 2, 'Улучшенный двухместный номер с эксклюзивным дизайном интерьера и тропическим душем.', 'images/rooms/room8.jpg'),
('204', 2, 55000, 4, 'Просторный семейный Делюкс с двумя смежными комнатами для максимального комфорта.', 'images/rooms/room9.jpg'),
('301', 3, 90000, 2, 'Роскошный люкс с отдельной гостиной зоной, джакузи и премиальной косметикой.', 'images/rooms/room10.jpg'),
('302', 3, 150000, 4, 'Президентский люкс с двумя спальнями, просторной гостиной и потрясающим видом из окна.', 'images/rooms/room11.jpg'),
('303', 3, 100000, 2, 'Романтический люкс для молодоженов с кроватью с балдахином и комплиментом от отеля.', 'images/rooms/room12.jpg');
