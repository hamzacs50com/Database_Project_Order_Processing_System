-- Order Processing System - Sample Seed Data
-- Demo Password for all seeded accounts: password123
USE bookstore_ops;

-- 1. Users (2 Admins + 6 Customers)
INSERT INTO Users (username, password_hash, role, first_name, last_name, email, phone_number, shipping_address) VALUES
('admin',         SHA2('password123', 256), 'Admin',    'Youssef', 'Ibrahim', 'admin@alexbooks.edu.eg',    '+201000000001', '14 El-Horreya Rd, Alexandria'),
('admin_manager', SHA2('password123', 256), 'Admin',    'Salma',   'Nabil',   'salma@alexbooks.edu.eg',    '+201000000002', '22 Fouad St, Alexandria'),
('ahmed_ali',     SHA2('password123', 256), 'Customer', 'Ahmed',   'Ali',     'ahmed.ali@example.com',     '+201112223331', '10 Smouha St, Alexandria'),
('sara_hassan',   SHA2('password123', 256), 'Customer', 'Sara',    'Hassan',  'sara.hassan@example.com',   '+201112223332', '55 Stanley Bridge, Alexandria'),
('omar_khaled',   SHA2('password123', 256), 'Customer', 'Omar',    'Khaled',  'omar.khaled@example.com',   '+201112223333', '8 Sporting Club St, Alexandria'),
('nour_mahmoud',  SHA2('password123', 256), 'Customer', 'Nour',    'Mahmoud', 'nour.mahmoud@example.com',  '+201112223334', '33 Gleem Bay, Alexandria'),
('youssef_adel',  SHA2('password123', 256), 'Customer', 'Youssef', 'Adel',    'youssef.adel@example.com',  '+201112223335', '19 Louran St, Alexandria'),
('mariam_tarek',  SHA2('password123', 256), 'Customer', 'Mariam',  'Tarek',   'mariam.tarek@example.com',  '+201112223336', '41 Miami Corniche, Alexandria');

INSERT INTO Shopping_Carts (user_id)
SELECT user_id FROM Users;

-- 2. Publishers
INSERT INTO Publishers (name, address, phone_number) VALUES
('Dar El-Shorouk',       '8 Sibawayh El-Masry St, Nasr City, Cairo', '+20224023399'),
('O''Reilly Media',      '1005 Gravenstein Hwy N, Sebastopol, CA',   '+17078277000'),
('Penguin Classics',     '80 Strand, London WC2R 0RL, UK',           '+442071393000'),
('MIT Press',            'One Rogers St, Cambridge, MA 02142',       '+16172535646'),
('National Geographic',  '1145 17th St NW, Washington, DC 20036',    '+12028577000');

-- 3. Books (covering all 5 categories: Science, Art, Religion, History, Geography)
INSERT INTO Books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, threshold) VALUES
('978-0-262-03384-8', 'Introduction to Algorithms',           4, 2022, 85.00, 'Science',   25, 10),
('978-1-492-04034-7', 'Designing Data-Intensive Applications',2, 2020, 62.50, 'Science',   18,  8),
('978-0-134-68599-1', 'Database System Concepts',             4, 2021, 78.00, 'Science',   12, 10),
('978-0-140-44913-6', 'The Story of Art',                     3, 2018, 45.00, 'Art',       15,  5),
('978-0-141-19885-9', 'Ways of Seeing',                       3, 2019, 28.00, 'Art',       20,  6),
('978-9-770-93412-1', 'Islamic Art & Architecture',           1, 2021, 52.00, 'Art',        9,  5),
('978-9-770-91102-3', 'History of Islamic Civilization',      1, 2020, 38.00, 'Religion',  22,  8),
('978-0-140-44926-6', 'World Religions: A Short History',     3, 2017, 31.50, 'Religion',  14,  6),
('978-0-143-12755-0', 'Sapiens: A Brief History of Humankind',3, 2018, 35.00, 'History',   30, 10),
('978-9-770-92250-0', 'Modern History of Alexandria',         1, 2023, 42.00, 'History',    7,  5),
('978-1-426-22040-1', 'Atlas of the World',                   5, 2024, 65.00, 'Geography', 16,  6),
('978-1-426-21985-6', 'Physical Geography of the Nile Basin', 5, 2022, 48.00, 'Geography', 11,  5);

-- 4. Authors & Book_Authors (including multi-author books)
INSERT INTO Authors (name) VALUES
('Thomas H. Cormen'),
('Charles E. Leiserson'),
('Ronald L. Rivest'),
('Martin Kleppmann'),
('Abraham Silberschatz'),
('Henry F. Korth'),
('E. H. Gombrich'),
('John Berger'),
('Tarek El-Behairy'),
('Karen Armstrong'),
('Yuval Noah Harari'),
('Khaled Fahmy'),
('National Geographic Society'),
('Hossam El-Din');

INSERT INTO Book_Authors (isbn, author_id) VALUES
('978-0-262-03384-8', 1),
('978-0-262-03384-8', 2),
('978-0-262-03384-8', 3),
('978-1-492-04034-7', 4),
('978-0-134-68599-1', 5),
('978-0-134-68599-1', 6),
('978-0-140-44913-6', 7),
('978-0-141-19885-9', 8),
('978-9-770-93412-1', 9),
('978-9-770-91102-3', 9),
('978-0-140-44926-6', 10),
('978-0-143-12755-0', 11),
('978-9-770-92250-0', 12),
('978-1-426-22040-1', 13),
('978-1-426-21985-6', 14);

-- 5. Customer Orders (mix of last 3 months and older than 3 months)
INSERT INTO Customer_Orders (user_id, order_date, total_price, card_last4, card_expiry) VALUES
(4, DATE_SUB(NOW(), INTERVAL 5 DAY),   255.00, '4242', '08/28'), -- sara_hassan
(4, DATE_SUB(NOW(), INTERVAL 25 DAY),  195.00, '4242', '08/28'), -- sara_hassan
(3, DATE_SUB(NOW(), INTERVAL 12 DAY),  170.00, '1111', '11/27'), -- ahmed_ali
(5, DATE_SUB(NOW(), INTERVAL 18 DAY),  140.00, '5555', '05/29'), -- omar_khaled
(6, DATE_SUB(NOW(), INTERVAL 40 DAY),  125.00, '8888', '03/28'), -- nour_mahmoud
(7, DATE_SUB(NOW(), INTERVAL 60 DAY),   90.00, '9999', '12/27'), -- youssef_adel
(8, DATE_SUB(NOW(), INTERVAL 15 DAY),   73.00, '7777', '09/28'), -- mariam_tarek
(3, DATE_SUB(NOW(), INTERVAL 140 DAY), 300.00, '1111', '11/27'); -- ahmed_ali (> 3 months ago)

INSERT INTO Customer_Order_Items (order_id, isbn, quantity, unit_price) VALUES
(1, '978-0-262-03384-8', 3, 85.00),
(2, '978-1-426-22040-1', 3, 65.00),
(3, '978-0-262-03384-8', 2, 85.00),
(4, '978-0-143-12755-0', 4, 35.00),
(5, '978-1-492-04034-7', 2, 62.50),
(6, '978-0-140-44913-6', 2, 45.00),
(7, '978-0-140-44913-6', 1, 45.00),
(7, '978-0-141-19885-9', 1, 28.00),
(8, '978-0-134-68599-1', 3, 78.00),
(8, '978-1-426-22040-1', 1, 66.00);

-- 6. Publisher Orders (Replenishment history: both Confirmed and Pending)
INSERT INTO Publisher_Orders (isbn, quantity, order_date, status, confirmed_at) VALUES
('978-0-262-03384-8', 20, DATE_SUB(NOW(), INTERVAL 45 DAY), 'Confirmed', DATE_SUB(NOW(), INTERVAL 42 DAY)),
('978-0-262-03384-8', 20, DATE_SUB(NOW(), INTERVAL 10 DAY), 'Confirmed', DATE_SUB(NOW(), INTERVAL 8 DAY)),
('978-0-134-68599-1', 20, DATE_SUB(NOW(), INTERVAL 3 DAY),  'Pending',   NULL),
('978-9-770-92250-0', 20, DATE_SUB(NOW(), INTERVAL 1 DAY),  'Pending',   NULL);
