-- =============================================================================
-- Libra Management System — Sample Data Seed Script for pgAdmin
-- Run AFTER database/schema.sql in pgAdmin Query Tool (F5).
-- Populates all 15 tables with realistic sample records so you can present
-- live tables and rows directly inside pgAdmin / DBeaver.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Users (Staff & Demo Member accounts)
-- NOTE: password_hash uses placeholder strings for pgAdmin table display.
--       For real login passwords, run rosewood_library/scripts/seed_database.py
-- ---------------------------------------------------------------------------
INSERT INTO users (full_name, email, password_hash, role_id, phone) VALUES
    ('Ayesha Siddiqui', 'admin@rosewoodlibrary.org', 'DEMO_HASH_USE_PYTHON_SEED_FOR_LOGIN',
        (SELECT id FROM roles WHERE name = 'Admin'), '+92 300 555 0101'),
    ('Hira Malik', 'librarian@rosewoodlibrary.org', 'DEMO_HASH_USE_PYTHON_SEED_FOR_LOGIN',
        (SELECT id FROM roles WHERE name = 'Librarian'), '+92 301 555 0102'),
    ('Zainab Tariq', 'member@rosewoodlibrary.org', 'DEMO_HASH_USE_PYTHON_SEED_FOR_LOGIN',
        (SELECT id FROM roles WHERE name = 'Member'), '+92 321 555 0103');

-- ---------------------------------------------------------------------------
-- 2. Categories
-- ---------------------------------------------------------------------------
INSERT INTO categories (name, slug, description, shelf_zone) VALUES
    ('Classic Fiction', 'classic-fiction', 'Timeless literary works and canonical novels.', 'Zone A'),
    ('Self-Help', 'self-help', 'Personal development, habits, and productivity.', 'Zone B'),
    ('Fiction', 'fiction', 'Contemporary and inspirational world fiction.', 'Zone A'),
    ('History', 'history', 'World history, civilizations, and cultural studies.', 'Zone C'),
    ('Mystery', 'mystery', 'Psychological thrillers, crime, and detective fiction.', 'Zone D'),
    ('Science Fiction', 'science-fiction', 'Speculative futures, space opera, and technology.', 'Zone E'),
    ('Business', 'business', 'Personal finance, economics, and leadership.', 'Zone B'),
    ('Fantasy', 'fantasy', 'Imaginative worlds, magic, and epic quests.', 'Zone E');

-- ---------------------------------------------------------------------------
-- 3. Authors
-- ---------------------------------------------------------------------------
INSERT INTO authors (full_name, nationality, birth_year, biography) VALUES
    ('Jane Austen', 'British', 1775, 'English novelist celebrated for her sharp social commentary and romantic classics.'),
    ('James Clear', 'American', 1986, 'Author and speaker focused on habits, decision making, and continuous improvement.'),
    ('Paulo Coelho', 'Brazilian', 1947, 'Internationally acclaimed Brazilian lyricist and novelist.'),
    ('Yuval Noah Harari', 'Israeli', 1976, 'Historian and professor exploring the macro-history of humankind.'),
    ('Alex Michaelides', 'British-Cypriot', 1977, 'Bestselling psychological thriller novelist and screenwriter.'),
    ('Frank Herbert', 'American', 1920, 'Science fiction author best known for the Dune saga.'),
    ('Morgan Housel', 'American', 1983, 'Financial writer exploring behavioral economics and wealth.'),
    ('J.K. Rowling', 'British', 1965, 'Author of the globally beloved fantasy series.');

-- ---------------------------------------------------------------------------
-- 4. Publishers
-- ---------------------------------------------------------------------------
INSERT INTO publishers (name, country, contact_email, phone) VALUES
    ('Penguin Classics', 'United Kingdom', 'hello@penguin.example', '+44 20 5550 0110'),
    ('Avery Publishing', 'United States', 'info@avery.example', '+1 212 555 0142'),
    ('HarperOne', 'United States', 'support@harperone.example', '+1 415 555 0199'),
    ('Vintage Books', 'United Kingdom', 'orders@vintage.example', '+44 20 5550 0188'),
    ('Libra Academic Press', 'Pakistan', 'press@libraacademic.example', '+92 51 555 0198');

-- ---------------------------------------------------------------------------
-- 5. Books (counts match physical rows inserted into book_copies below)
-- ---------------------------------------------------------------------------
INSERT INTO books (
    book_code, isbn, title, category_id, publisher_id, publication_year,
    language, description, page_count, edition, shelf_number, section_location,
    total_copies, available_copies, status
) VALUES
    ('LM-BK-0001', '978-0-141-43951-8', 'Pride and Prejudice',
        (SELECT id FROM categories WHERE slug = 'classic-fiction'),
        (SELECT id FROM publishers WHERE name = 'Penguin Classics'),
        1813, 'English', 'A sparkling comedy of manners following Elizabeth Bennet and Mr. Darcy.',
        432, 'Annotated Classics', 'A-101', 'Zone A - Classics', 3, 2, 'Low Stock'),

    ('LM-BK-0002', '978-0-735-21129-2', 'Atomic Habits',
        (SELECT id FROM categories WHERE slug = 'self-help'),
        (SELECT id FROM publishers WHERE name = 'Avery Publishing'),
        2018, 'English', 'A practical guide to building good habits and breaking bad ones.',
        320, 'Hardcover First', 'B-204', 'Zone B - Growth', 3, 1, 'Low Stock'),

    ('LM-BK-0003', '978-0-062-31500-7', 'The Alchemist',
        (SELECT id FROM categories WHERE slug = 'fiction'),
        (SELECT id FROM publishers WHERE name = 'HarperOne'),
        1988, 'English', 'Santiago journeys across the desert in search of his Personal Legend.',
        208, '25th Anniversary', 'A-112', 'Zone A - World Fiction', 2, 2, 'Available'),

    ('LM-BK-0004', '978-0-062-31609-7', 'Sapiens: A Brief History of Humankind',
        (SELECT id FROM categories WHERE slug = 'history'),
        (SELECT id FROM publishers WHERE name = 'Vintage Books'),
        2011, 'English', 'A sweeping narrative of how Homo sapiens shaped the modern world.',
        464, 'Illustrated Paperback', 'C-301', 'Zone C - History', 2, 1, 'Low Stock'),

    ('LM-BK-0005', '978-1-250-30169-7', 'The Silent Patient',
        (SELECT id FROM categories WHERE slug = 'mystery'),
        (SELECT id FROM publishers WHERE name = 'Penguin Classics'),
        2019, 'English', 'A psychotherapist investigates a painter who stopped speaking.',
        336, 'Standard Edition', 'D-405', 'Zone D - Mystery', 2, 2, 'Available'),

    ('LM-BK-0006', '978-0-441-17271-9', 'Dune',
        (SELECT id FROM categories WHERE slug = 'science-fiction'),
        (SELECT id FROM publishers WHERE name = 'Vintage Books'),
        1965, 'English', 'Political intrigue and ecological survival on the desert planet Arrakis.',
        688, 'Deluxe Hardcover', 'E-502', 'Zone E - Sci-Fi', 2, 1, 'Low Stock'),

    ('LM-BK-0007', '978-0-857-19768-9', 'The Psychology of Money',
        (SELECT id FROM categories WHERE slug = 'business'),
        (SELECT id FROM publishers WHERE name = 'Libra Academic Press'),
        2020, 'English', 'Nineteen short stories on the habits and biases behind wealth.',
        256, 'Hardcover Print', 'B-210', 'Zone B - Finance', 2, 2, 'Available'),

    ('LM-BK-0008', '978-0-590-35342-7', 'Harry Potter and the Sorcerer''s Stone',
        (SELECT id FROM categories WHERE slug = 'fantasy'),
        (SELECT id FROM publishers WHERE name = 'HarperOne'),
        1997, 'English', 'A young boy discovers his magical heritage at Hogwarts.',
        309, 'Collector Edition', 'E-515', 'Zone E - Fantasy', 2, 1, 'Low Stock');

-- ---------------------------------------------------------------------------
-- 6. Book Authors (Many-to-Many)
-- ---------------------------------------------------------------------------
INSERT INTO book_authors (book_id, author_id, author_order) VALUES
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0001'), (SELECT id FROM authors WHERE full_name = 'Jane Austen'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0002'), (SELECT id FROM authors WHERE full_name = 'James Clear'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0003'), (SELECT id FROM authors WHERE full_name = 'Paulo Coelho'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0004'), (SELECT id FROM authors WHERE full_name = 'Yuval Noah Harari'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0005'), (SELECT id FROM authors WHERE full_name = 'Alex Michaelides'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0006'), (SELECT id FROM authors WHERE full_name = 'Frank Herbert'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0007'), (SELECT id FROM authors WHERE full_name = 'Morgan Housel'), 1),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0008'), (SELECT id FROM authors WHERE full_name = 'J.K. Rowling'), 1);

-- ---------------------------------------------------------------------------
-- 7. Physical Book Copies (18 barcoded copies)
-- ---------------------------------------------------------------------------
INSERT INTO book_copies (book_id, barcode, copy_number, status, condition, shelf_location, notes) VALUES
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0001'), 'LM-CP-0001-01', 1, 'Available', 'New', 'A-101', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0001'), 'LM-CP-0001-02', 2, 'Available', 'Good', 'A-101', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0001'), 'LM-CP-0001-03', 3, 'Borrowed', 'Good', 'A-101', 'Checked out'),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0002'), 'LM-CP-0002-01', 1, 'Available', 'New', 'B-204', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0002'), 'LM-CP-0002-02', 2, 'Borrowed', 'Good', 'B-204', 'Overdue loan'),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0002'), 'LM-CP-0002-03', 3, 'Reserved', 'Good', 'B-204', 'Held on desk'),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0003'), 'LM-CP-0003-01', 1, 'Available', 'Good', 'A-112', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0003'), 'LM-CP-0003-02', 2, 'Available', 'New', 'A-112', NULL),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0004'), 'LM-CP-0004-01', 1, 'Available', 'Good', 'C-301', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0004'), 'LM-CP-0004-02', 2, 'Borrowed', 'Fair', 'C-301', 'Overdue loan'),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0005'), 'LM-CP-0005-01', 1, 'Available', 'New', 'D-405', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0005'), 'LM-CP-0005-02', 2, 'Available', 'Good', 'D-405', NULL),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0006'), 'LM-CP-0006-01', 1, 'Available', 'New', 'E-502', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0006'), 'LM-CP-0006-02', 2, 'Damaged', 'Damaged', 'E-502', 'Spine repair'),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0007'), 'LM-CP-0007-01', 1, 'Available', 'Good', 'B-210', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0007'), 'LM-CP-0007-02', 2, 'Available', 'New', 'B-210', NULL),

    ((SELECT id FROM books WHERE book_code = 'LM-BK-0008'), 'LM-CP-0008-01', 1, 'Available', 'New', 'E-515', NULL),
    ((SELECT id FROM books WHERE book_code = 'LM-BK-0008'), 'LM-CP-0008-02', 2, 'Borrowed', 'Good', 'E-515', 'Checked out');

-- ---------------------------------------------------------------------------
-- 8. Members
-- ---------------------------------------------------------------------------
INSERT INTO members (
    member_code, user_id, full_name, email, phone, address,
    membership_type, borrowing_limit, registration_date, expiry_date, status
) VALUES
    ('LM-MB-0001', (SELECT id FROM users WHERE email = 'member@rosewoodlibrary.org'),
        'Zainab Tariq', 'zainab.tariq@example.com', '+92 321 555 0103', 'F-7/2, Islamabad',
        'Regular', 5, '2026-01-15', '2027-01-15', 'Active'),
    ('LM-MB-0002', NULL,
        'Usman Raza', 'usman.raza@example.com', '+92 300 555 0211', 'Model Town, Lahore',
        'Student', 4, '2026-02-10', '2027-02-10', 'Active'),
    ('LM-MB-0003', NULL,
        'Fatima Noor', 'fatima.noor@example.com', '+92 333 555 0314', 'Clifton Block 5, Karachi',
        'Premium', 10, '2026-03-05', '2027-03-05', 'Active'),
    ('LM-MB-0004', NULL,
        'Bilal Ahmed', 'bilal.ahmed@example.com', '+92 302 555 0422', 'Gulberg III, Lahore',
        'Regular', 5, '2026-04-01', '2027-04-01', 'Active'),
    ('LM-MB-0005', NULL,
        'Mariam Khan', 'mariam.khan@example.com', '+92 345 555 0588', 'G-9/4, Islamabad',
        'Faculty', 12, '2025-11-20', '2027-11-20', 'Active'),
    ('LM-MB-0006', NULL,
        'Hassan Ali', 'hassan.ali@example.com', '+92 315 555 0690', 'University Town, Peshawar',
        'Student', 4, '2025-05-01', '2026-05-01', 'Expired');

-- ---------------------------------------------------------------------------
-- 9. Borrow Records (unique active loan per physical copy enforced)
-- ---------------------------------------------------------------------------
INSERT INTO borrow_records (
    transaction_code, member_id, book_id, book_copy_id,
    issued_by_id, returned_by_id, borrow_date, due_date, return_date, status, renewal_count, notes
) VALUES
    -- Active on-time loan
    ('LM-TX-00001',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0001'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0001'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0001-03'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        NULL, CURRENT_DATE - 5, CURRENT_DATE + 9, NULL, 'Borrowed', 0, 'Issued at front desk'),

    -- Overdue loan (10 days late -> Rs. 200 unpaid fine)
    ('LM-TX-00002',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0002'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0002'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0002-02'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        NULL, CURRENT_DATE - 24, CURRENT_DATE - 10, NULL, 'Overdue', 1, 'Reminder sent'),

    -- Returned on time
    ('LM-TX-00003',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0003'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0003'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0003-01'),
        (SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        CURRENT_DATE - 20, CURRENT_DATE - 6, CURRENT_DATE - 8, 'Returned', 0, 'Returned in great condition'),

    -- Overdue loan (6 days late -> Rs. 120 partial fine)
    ('LM-TX-00004',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0004'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0004'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0004-02'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        NULL, CURRENT_DATE - 20, CURRENT_DATE - 6, NULL, 'Overdue', 0, 'Awaiting return'),

    -- Returned late (5 days late -> Rs. 100 paid fine)
    ('LM-TX-00005',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0005'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0007'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0007-01'),
        (SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        (SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        CURRENT_DATE - 30, CURRENT_DATE - 16, CURRENT_DATE - 11, 'Returned', 0, 'Late fee settled'),

    -- Active loan
    ('LM-TX-00006',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0003'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0008'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0008-02'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        NULL, CURRENT_DATE - 2, CURRENT_DATE + 12, NULL, 'Borrowed', 0, 'Weekend pickup');

-- ---------------------------------------------------------------------------
-- 10. Reservations
-- ---------------------------------------------------------------------------
INSERT INTO reservations (
    reservation_code, member_id, book_id, assigned_copy_id, expiry_date, status, notes
) VALUES
    ('LM-RS-0001',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0001'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0002'),
        (SELECT id FROM book_copies WHERE barcode = 'LM-CP-0002-03'),
        CURRENT_DATE + 3, 'Available', 'Ready at circulation desk'),
    ('LM-RS-0002',
        (SELECT id FROM members WHERE member_code = 'LM-MB-0005'),
        (SELECT id FROM books WHERE book_code = 'LM-BK-0004'),
        NULL,
        CURRENT_DATE + 7, 'Pending', 'Waiting for next copy return');

-- ---------------------------------------------------------------------------
-- 11. Fines (PKR at Rs. 20/day)
-- ---------------------------------------------------------------------------
INSERT INTO fines (
    fine_code, borrow_record_id, member_id, overdue_days, daily_rate_pkr,
    amount_pkr, paid_amount_pkr, status, assessed_date, settled_at, notes
) VALUES
    ('LM-FN-0001',
        (SELECT id FROM borrow_records WHERE transaction_code = 'LM-TX-00002'),
        (SELECT id FROM members WHERE member_code = 'LM-MB-0002'),
        10, 20.00, 200.00, 0.00, 'Unpaid', CURRENT_DATE, NULL, 'Accruing overdue fee'),
    ('LM-FN-0002',
        (SELECT id FROM borrow_records WHERE transaction_code = 'LM-TX-00004'),
        (SELECT id FROM members WHERE member_code = 'LM-MB-0004'),
        6, 20.00, 120.00, 60.00, 'Partial', CURRENT_DATE, NULL, 'Partial deposit received'),
    ('LM-FN-0003',
        (SELECT id FROM borrow_records WHERE transaction_code = 'LM-TX-00005'),
        (SELECT id FROM members WHERE member_code = 'LM-MB-0005'),
        5, 20.00, 100.00, 100.00, 'Paid', CURRENT_DATE - 11, NOW() - INTERVAL '11 days', 'Settled in full');

-- ---------------------------------------------------------------------------
-- 12. Payments (PKR Receipts)
-- ---------------------------------------------------------------------------
INSERT INTO payments (
    receipt_no, fine_id, member_id, received_by_id, amount_pkr, payment_method, reference_note
) VALUES
    ('LM-PAY-0001',
        (SELECT id FROM fines WHERE fine_code = 'LM-FN-0002'),
        (SELECT id FROM members WHERE member_code = 'LM-MB-0004'),
        (SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        60.00, 'Cash', 'Partial counter payment'),
    ('LM-PAY-0002',
        (SELECT id FROM fines WHERE fine_code = 'LM-FN-0003'),
        (SELECT id FROM members WHERE member_code = 'LM-MB-0005'),
        (SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        100.00, 'Card', 'POS terminal receipt #4821');

-- ---------------------------------------------------------------------------
-- 13. Activity Logs (Audit Trail)
-- ---------------------------------------------------------------------------
INSERT INTO activity_logs (user_id, actor_name, actor_role, action, entity_type, entity_id, description) VALUES
    ((SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        'Ayesha Siddiqui', 'Admin', 'Catalog Initialized', 'Book', 'LM-BK-0001',
        'Imported core curated catalog and generated barcoded physical copies.'),
    ((SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        'Hira Malik', 'Librarian', 'Book Issued', 'BorrowRecord', 'LM-TX-00001',
        'Issued Pride and Prejudice (LM-CP-0001-03) to Zainab Tariq.'),
    ((SELECT id FROM users WHERE email = 'librarian@rosewoodlibrary.org'),
        'Hira Malik', 'Librarian', 'Fine Payment Recorded', 'Payment', 'LM-PAY-0001',
        'Recorded Rs. 60.00 partial cash payment toward LM-FN-0002.'),
    ((SELECT id FROM users WHERE email = 'admin@rosewoodlibrary.org'),
        'Ayesha Siddiqui', 'Admin', 'Fine Payment Recorded', 'Payment', 'LM-PAY-0002',
        'Recorded Rs. 100.00 card payment settling LM-FN-0003.');

COMMIT;
