-- =============================================================================
-- Libra Management System — Sample Analytical & Demo SQL Queries
-- Run these in pgAdmin or DBeaver after loading database/schema.sql
-- =============================================================================

-- 1. Dashboard Summary KPIs
SELECT
    (SELECT COUNT(*) FROM books WHERE is_archived = FALSE) AS total_books,
    (SELECT COUNT(*) FROM book_copies) AS total_physical_copies,
    (SELECT COUNT(*) FROM book_copies WHERE status = 'Available') AS available_copies,
    (SELECT COUNT(*) FROM book_copies WHERE status = 'Borrowed') AS borrowed_copies,
    (SELECT COUNT(*) FROM members) AS total_members,
    (SELECT COUNT(*) FROM members WHERE status = 'Active') AS active_members,
    (SELECT COUNT(*) FROM borrow_records WHERE status = 'Overdue') AS overdue_books,
    (SELECT COUNT(*) FROM reservations WHERE status = 'Pending') AS pending_reservations,
    COALESCE((SELECT SUM(amount_pkr) FROM payments), 0) AS total_fines_collected_pkr,
    COALESCE((SELECT SUM(amount_pkr - paid_amount_pkr) FROM fines WHERE status IN ('Unpaid', 'Partial')), 0) AS outstanding_fines_pkr;

-- 2. Books with Category, Publisher, and Authors
SELECT
    b.book_code,
    b.title,
    b.isbn,
    c.name AS category,
    p.name AS publisher,
    STRING_AGG(a.full_name, ', ' ORDER BY ba.author_order) AS authors,
    b.available_copies,
    b.total_copies,
    b.status
FROM books b
JOIN categories c ON c.id = b.category_id
JOIN publishers p ON p.id = b.publisher_id
LEFT JOIN book_authors ba ON ba.book_id = b.id
LEFT JOIN authors a ON a.id = ba.author_id
GROUP BY b.id, c.name, p.name
ORDER BY b.title;

-- 3. Currently Overdue Books with Calculated Fine (Rs. 20/day)
SELECT
    br.transaction_code,
    m.full_name AS member_name,
    b.title AS book_title,
    bc.barcode AS copy_barcode,
    br.due_date,
    GREATEST(0, CURRENT_DATE - br.due_date) AS overdue_days,
    GREATEST(0, CURRENT_DATE - br.due_date) * 20 AS estimated_fine_pkr
FROM borrow_records br
JOIN members m ON m.id = br.member_id
JOIN books b ON b.id = br.book_id
JOIN book_copies bc ON bc.id = br.book_copy_id
WHERE br.status = 'Overdue'
ORDER BY overdue_days DESC;

-- 4. Most Borrowed Books (Top 10)
SELECT
    b.title,
    c.name AS category,
    COUNT(br.id) AS total_borrows
FROM books b
JOIN categories c ON c.id = b.category_id
LEFT JOIN borrow_records br ON br.book_id = b.id
GROUP BY b.id, c.name
ORDER BY total_borrows DESC
LIMIT 10;

-- 5. Members with Outstanding Fine Balances
SELECT
    m.member_code,
    m.full_name,
    m.membership_type,
    SUM(f.amount_pkr) AS total_fined_pkr,
    SUM(f.paid_amount_pkr) AS total_paid_pkr,
    SUM(f.amount_pkr - f.paid_amount_pkr) AS balance_due_pkr
FROM members m
JOIN fines f ON f.member_id = m.id
WHERE f.status IN ('Unpaid', 'Partial')
GROUP BY m.id
HAVING SUM(f.amount_pkr - f.paid_amount_pkr) > 0
ORDER BY balance_due_pkr DESC;
