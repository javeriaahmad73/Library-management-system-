-- =============================================================================
-- Libra Management System — Complete PostgreSQL Database Schema (DDL)
-- Matches SQLAlchemy models in rosewood_library/app/models.py
-- Tables (15):
--   1. roles              6. books            11. reservations
--   2. users              7. book_authors     12. fines
--   3. categories         8. book_copies      13. payments
--   4. authors            9. members          14. activity_logs
--   5. publishers        10. borrow_records   15. library_settings
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enumerated Types
-- ---------------------------------------------------------------------------

CREATE TYPE role_name_enum AS ENUM ('Admin', 'Librarian', 'Member');
CREATE TYPE book_status_enum AS ENUM ('Available', 'Low Stock', 'Unavailable', 'Archived');
CREATE TYPE copy_status_enum AS ENUM ('Available', 'Borrowed', 'Reserved', 'Damaged', 'Lost');
CREATE TYPE copy_condition_enum AS ENUM ('New', 'Good', 'Fair', 'Worn', 'Damaged');
CREATE TYPE membership_type_enum AS ENUM ('Student', 'Regular', 'Premium', 'Faculty');
CREATE TYPE member_status_enum AS ENUM ('Active', 'Inactive', 'Expired', 'Suspended');
CREATE TYPE borrow_status_enum AS ENUM ('Borrowed', 'Returned', 'Overdue', 'Lost');
CREATE TYPE reservation_status_enum AS ENUM ('Pending', 'Available', 'Collected', 'Cancelled', 'Expired');
CREATE TYPE fine_status_enum AS ENUM ('Unpaid', 'Partial', 'Paid', 'Waived');
CREATE TYPE payment_method_enum AS ENUM ('Cash', 'Card', 'Bank Transfer', 'Online');

-- ---------------------------------------------------------------------------
-- 1. Roles
-- ---------------------------------------------------------------------------

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name role_name_enum NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Users (Authentication & Role-Based Access Control)
-- ---------------------------------------------------------------------------

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    avatar_url VARCHAR(300),
    phone VARCHAR(32),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_users_role_id ON users (role_id);

-- ---------------------------------------------------------------------------
-- 3. Categories
-- ---------------------------------------------------------------------------

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    shelf_zone VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 4. Authors
-- ---------------------------------------------------------------------------

CREATE TABLE authors (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(140) NOT NULL,
    nationality VARCHAR(80),
    birth_year INTEGER,
    biography TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_authors_birth_year_valid CHECK (
        birth_year IS NULL OR (birth_year >= -3000 AND birth_year <= 2100)
    ),
    CONSTRAINT uq_authors_name_birth_year UNIQUE (full_name, birth_year)
);

CREATE INDEX ix_authors_full_name ON authors (full_name);

-- ---------------------------------------------------------------------------
-- 5. Publishers
-- ---------------------------------------------------------------------------

CREATE TABLE publishers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    country VARCHAR(80),
    contact_email VARCHAR(160),
    phone VARCHAR(40),
    website VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 6. Books
-- ---------------------------------------------------------------------------

CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    book_code VARCHAR(30) NOT NULL UNIQUE,
    isbn VARCHAR(20) NOT NULL UNIQUE,
    is_demo_isbn BOOLEAN NOT NULL DEFAULT FALSE,
    title VARCHAR(220) NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    publisher_id INTEGER NOT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
    publication_year INTEGER NOT NULL,
    language VARCHAR(50) NOT NULL DEFAULT 'English',
    description TEXT,
    page_count INTEGER NOT NULL,
    edition VARCHAR(50) DEFAULT 'Standard Edition',
    cover_image_url VARCHAR(300),
    shelf_number VARCHAR(30) NOT NULL,
    section_location VARCHAR(80) NOT NULL,
    total_copies INTEGER NOT NULL DEFAULT 0,
    available_copies INTEGER NOT NULL DEFAULT 0,
    status book_status_enum NOT NULL DEFAULT 'Available',
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    date_added TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_books_page_count_positive CHECK (page_count > 0),
    CONSTRAINT ck_books_pub_year_valid CHECK (publication_year >= 1400 AND publication_year <= 2100),
    CONSTRAINT ck_books_total_copies_non_negative CHECK (total_copies >= 0),
    CONSTRAINT ck_books_available_copies_non_negative CHECK (available_copies >= 0),
    CONSTRAINT ck_books_available_lte_total CHECK (available_copies <= total_copies)
);

CREATE INDEX ix_books_title ON books (title);
CREATE INDEX ix_books_category_id ON books (category_id);
CREATE INDEX ix_books_publisher_id ON books (publisher_id);
CREATE INDEX ix_books_publication_year ON books (publication_year);
CREATE INDEX ix_books_status ON books (status);
CREATE INDEX ix_books_title_category ON books (title, category_id);

-- ---------------------------------------------------------------------------
-- 7. Book Authors (Many-to-Many Join Table)
-- ---------------------------------------------------------------------------

CREATE TABLE book_authors (
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
    author_order INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (book_id, author_id),
    CONSTRAINT ck_book_authors_order_positive CHECK (author_order >= 1)
);

CREATE INDEX ix_book_authors_author_id ON book_authors (author_id);

-- ---------------------------------------------------------------------------
-- 8. Physical Book Copies (Barcoded Inventory)
-- ---------------------------------------------------------------------------

CREATE TABLE book_copies (
    id SERIAL PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    barcode VARCHAR(40) NOT NULL UNIQUE,
    copy_number INTEGER NOT NULL,
    status copy_status_enum NOT NULL DEFAULT 'Available',
    condition copy_condition_enum NOT NULL DEFAULT 'Good',
    shelf_location VARCHAR(60) NOT NULL,
    acquired_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes VARCHAR(255),
    CONSTRAINT uq_book_copies_book_copy_no UNIQUE (book_id, copy_number),
    CONSTRAINT ck_book_copies_number_positive CHECK (copy_number >= 1)
);

CREATE INDEX ix_book_copies_book_id ON book_copies (book_id);
CREATE INDEX ix_book_copies_status ON book_copies (status);
CREATE INDEX ix_book_copies_book_status ON book_copies (book_id, status);

-- ---------------------------------------------------------------------------
-- 9. Members
-- ---------------------------------------------------------------------------

CREATE TABLE members (
    id SERIAL PRIMARY KEY,
    member_code VARCHAR(30) NOT NULL UNIQUE,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(32) NOT NULL,
    address VARCHAR(255) NOT NULL,
    membership_type membership_type_enum NOT NULL DEFAULT 'Regular',
    borrowing_limit INTEGER NOT NULL DEFAULT 5,
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE NOT NULL,
    status member_status_enum NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_members_limit_range CHECK (borrowing_limit >= 1 AND borrowing_limit <= 50),
    CONSTRAINT ck_members_expiry_after_reg CHECK (expiry_date >= registration_date)
);

CREATE INDEX ix_members_full_name ON members (full_name);
CREATE INDEX ix_members_membership_type ON members (membership_type);
CREATE INDEX ix_members_expiry_date ON members (expiry_date);
CREATE INDEX ix_members_status ON members (status);

-- ---------------------------------------------------------------------------
-- 10. Borrow Records
-- ---------------------------------------------------------------------------

CREATE TABLE borrow_records (
    id SERIAL PRIMARY KEY,
    transaction_code VARCHAR(32) NOT NULL UNIQUE,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
    book_copy_id INTEGER NOT NULL REFERENCES book_copies(id) ON DELETE RESTRICT,
    issued_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    returned_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    borrow_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    return_date DATE,
    status borrow_status_enum NOT NULL DEFAULT 'Borrowed',
    renewal_count INTEGER NOT NULL DEFAULT 0,
    notes VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_borrow_due_after_borrow CHECK (due_date >= borrow_date),
    CONSTRAINT ck_borrow_return_after_borrow CHECK (return_date IS NULL OR return_date >= borrow_date),
    CONSTRAINT ck_borrow_renewal_non_negative CHECK (renewal_count >= 0)
);

-- Prevent the same physical copy from having two active loans at once
CREATE UNIQUE INDEX uq_active_loan_per_copy
    ON borrow_records (book_copy_id)
    WHERE status IN ('Borrowed', 'Overdue');

CREATE INDEX ix_borrow_records_member_id ON borrow_records (member_id);
CREATE INDEX ix_borrow_records_book_id ON borrow_records (book_id);
CREATE INDEX ix_borrow_records_book_copy_id ON borrow_records (book_copy_id);
CREATE INDEX ix_borrow_records_borrow_date ON borrow_records (borrow_date);
CREATE INDEX ix_borrow_records_due_date ON borrow_records (due_date);
CREATE INDEX ix_borrow_records_status ON borrow_records (status);
CREATE INDEX ix_borrow_member_status ON borrow_records (member_id, status);

-- ---------------------------------------------------------------------------
-- 11. Reservations (FIFO Queue)
-- ---------------------------------------------------------------------------

CREATE TABLE reservations (
    id SERIAL PRIMARY KEY,
    reservation_code VARCHAR(32) NOT NULL UNIQUE,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    assigned_copy_id INTEGER REFERENCES book_copies(id) ON DELETE SET NULL,
    reservation_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expiry_date DATE NOT NULL,
    status reservation_status_enum NOT NULL DEFAULT 'Pending',
    notified_at TIMESTAMPTZ,
    notes VARCHAR(255)
);

CREATE INDEX ix_reservations_member_id ON reservations (member_id);
CREATE INDEX ix_reservations_book_id ON reservations (book_id);
CREATE INDEX ix_reservations_date ON reservations (reservation_date);
CREATE INDEX ix_reservations_expiry ON reservations (expiry_date);
CREATE INDEX ix_reservations_status ON reservations (status);
CREATE INDEX ix_reservations_book_queue ON reservations (book_id, status, reservation_date);

-- ---------------------------------------------------------------------------
-- 12. Fines (PKR / Rs.)
-- ---------------------------------------------------------------------------

CREATE TABLE fines (
    id SERIAL PRIMARY KEY,
    fine_code VARCHAR(32) NOT NULL UNIQUE,
    borrow_record_id INTEGER NOT NULL UNIQUE REFERENCES borrow_records(id) ON DELETE RESTRICT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    overdue_days INTEGER NOT NULL,
    daily_rate_pkr NUMERIC(10, 2) NOT NULL DEFAULT 20.00,
    amount_pkr NUMERIC(10, 2) NOT NULL,
    paid_amount_pkr NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status fine_status_enum NOT NULL DEFAULT 'Unpaid',
    assessed_date DATE NOT NULL DEFAULT CURRENT_DATE,
    settled_at TIMESTAMPTZ,
    notes VARCHAR(255),
    CONSTRAINT ck_fines_overdue_days_non_negative CHECK (overdue_days >= 0),
    CONSTRAINT ck_fines_rate_non_negative CHECK (daily_rate_pkr >= 0),
    CONSTRAINT ck_fines_amount_non_negative CHECK (amount_pkr >= 0),
    CONSTRAINT ck_fines_paid_non_negative CHECK (paid_amount_pkr >= 0),
    CONSTRAINT ck_fines_paid_lte_amount CHECK (paid_amount_pkr <= amount_pkr)
);

CREATE INDEX ix_fines_member_id ON fines (member_id);
CREATE INDEX ix_fines_status ON fines (status);

-- ---------------------------------------------------------------------------
-- 13. Payments (Supports Partial & Full Payments in PKR)
-- ---------------------------------------------------------------------------

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    receipt_no VARCHAR(36) NOT NULL UNIQUE,
    fine_id INTEGER NOT NULL REFERENCES fines(id) ON DELETE RESTRICT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    received_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    amount_pkr NUMERIC(10, 2) NOT NULL,
    payment_method payment_method_enum NOT NULL DEFAULT 'Cash',
    reference_note VARCHAR(160),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_payments_amount_positive CHECK (amount_pkr > 0)
);

CREATE INDEX ix_payments_fine_id ON payments (fine_id);
CREATE INDEX ix_payments_member_id ON payments (member_id);
CREATE INDEX ix_payments_paid_at ON payments (paid_at);

-- ---------------------------------------------------------------------------
-- 14. Activity Logs (Audit Trail)
-- ---------------------------------------------------------------------------

CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor_name VARCHAR(120) NOT NULL,
    actor_role VARCHAR(40) NOT NULL DEFAULT 'System',
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(60),
    description TEXT NOT NULL,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ix_activity_logs_user_id ON activity_logs (user_id);
CREATE INDEX ix_activity_logs_action ON activity_logs (action);
CREATE INDEX ix_activity_logs_entity_type ON activity_logs (entity_type);
CREATE INDEX ix_activity_logs_created_at ON activity_logs (created_at);
CREATE INDEX ix_activity_logs_entity_lookup ON activity_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 15. Library Settings
-- ---------------------------------------------------------------------------

CREATE TABLE library_settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(80) NOT NULL UNIQUE,
    value VARCHAR(255) NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Default configuration values
INSERT INTO roles (name, description) VALUES
    ('Admin', 'Full administrative access to catalog, circulation, fines, staff, and settings.'),
    ('Librarian', 'Operational access to catalog, members, borrowing, returns, reservations, and fines.'),
    ('Member', 'Self-service access to browse books and place reservations.');

INSERT INTO library_settings (key, value, description) VALUES
    ('library_name', 'Libra Management System', 'Display name of the library'),
    ('default_loan_days', '14', 'Default borrowing period in days'),
    ('daily_fine_rate_pkr', '20', 'Overdue fine per day in Pakistani Rupees (PKR)'),
    ('reservation_hold_days', '3', 'Days to hold a returned book for the next queued member'),
    ('max_renewals', '2', 'Maximum loan renewals allowed per borrow record'),
    ('currency_symbol', 'Rs.', 'Currency prefix for fine amounts');
