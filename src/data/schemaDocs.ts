export interface SchemaTableDoc {
  model: string;
  table: string;
  summary: string;
  columns: Array<{ name: string; type: string; constraints: string }>;
  relationships: string[];
}

export const SQLALCHEMY_TABLES: SchemaTableDoc[] = [
  {
    model: 'Role',
    table: 'roles',
    summary: 'Role-based access control definitions (Admin, Librarian, Member).',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'name', type: 'role_name_enum', constraints: 'NOT NULL, UNIQUE' },
      { name: 'description', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'NOT NULL, DEFAULT now()' },
    ],
    relationships: ['1 : N → users (back_populates="role")'],
  },
  {
    model: 'User',
    table: 'users',
    summary: 'Authenticated accounts with Flask-Login UserMixin & scrypt password hashes.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'full_name', type: 'VARCHAR(120)', constraints: 'NOT NULL' },
      { name: 'email', type: 'VARCHAR(160)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'password_hash', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
      { name: 'role_id', type: 'INTEGER', constraints: 'FK → roles.id (RESTRICT)' },
      { name: 'is_active', type: 'BOOLEAN', constraints: 'NOT NULL, DEFAULT true' },
      { name: 'last_login_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE' },
    ],
    relationships: [
      'N : 1 → roles',
      '1 : 1 → members (optional profile)',
      '1 : N → borrow_records (issued_by / returned_by)',
      '1 : N → payments (received_by)',
      '1 : N → activity_logs',
    ],
  },
  {
    model: 'Category',
    table: 'categories',
    summary: 'Book classification taxonomy and physical floor shelf zones.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'name', type: 'VARCHAR(80)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'slug', type: 'VARCHAR(100)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'shelf_zone', type: 'VARCHAR(40)', constraints: 'NULLABLE' },
      { name: 'description', type: 'TEXT', constraints: 'NULLABLE' },
    ],
    relationships: ['1 : N → books'],
  },
  {
    model: 'Author',
    table: 'authors',
    summary: 'Author metadata supporting many-to-many co-authorship via book_authors.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'full_name', type: 'VARCHAR(140)', constraints: 'NOT NULL, INDEX' },
      { name: 'nationality', type: 'VARCHAR(80)', constraints: 'NULLABLE' },
      { name: 'birth_year', type: 'INTEGER', constraints: 'CHECK (-3000..2100)' },
      { name: 'biography', type: 'TEXT', constraints: 'NULLABLE' },
    ],
    relationships: ['M : N ↔ books via book_authors'],
  },
  {
    model: 'Publisher',
    table: 'publishers',
    summary: 'Publishing house directory linked to catalog editions.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'country', type: 'VARCHAR(80)', constraints: 'NULLABLE' },
      { name: 'contact_email', type: 'VARCHAR(160)', constraints: 'NULLABLE' },
      { name: 'phone', type: 'VARCHAR(40)', constraints: 'NULLABLE' },
    ],
    relationships: ['1 : N → books'],
  },
  {
    model: 'Book',
    table: 'books',
    summary: 'Master catalog records with unique ISBN enforcement and copy count checks.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'book_code', type: 'VARCHAR(30)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'isbn', type: 'VARCHAR(20)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'is_demo_isbn', type: 'BOOLEAN', constraints: 'NOT NULL, DEFAULT false' },
      { name: 'title', type: 'VARCHAR(220)', constraints: 'NOT NULL, INDEX' },
      { name: 'category_id', type: 'INTEGER', constraints: 'FK → categories.id (RESTRICT)' },
      { name: 'publisher_id', type: 'INTEGER', constraints: 'FK → publishers.id (RESTRICT)' },
      { name: 'total_copies', type: 'INTEGER', constraints: 'CHECK >= 0' },
      { name: 'available_copies', type: 'INTEGER', constraints: 'CHECK 0 <= avail <= total' },
      { name: 'status', type: 'book_status_enum', constraints: 'NOT NULL, INDEX' },
    ],
    relationships: [
      'N : 1 → categories, publishers',
      'M : N ↔ authors via book_authors',
      '1 : N → book_copies (CASCADE)',
      '1 : N → borrow_records, reservations',
    ],
  },
  {
    model: 'BookCopy',
    table: 'book_copies',
    summary: 'Individually barcoded physical copies enabling exact shelf & circulation tracking.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'book_id', type: 'INTEGER', constraints: 'FK → books.id (CASCADE)' },
      { name: 'barcode', type: 'VARCHAR(40)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'copy_number', type: 'INTEGER', constraints: 'UNIQUE(book_id, copy_number)' },
      { name: 'status', type: 'copy_status_enum', constraints: 'Available/Borrowed/Reserved/Damaged/Lost' },
      { name: 'condition', type: 'copy_condition_enum', constraints: 'New/Good/Fair/Worn/Damaged' },
    ],
    relationships: ['N : 1 → books', '1 : N → borrow_records'],
  },
  {
    model: 'Member',
    table: 'members',
    summary: 'Patron profiles with tier-based borrowing limits and expiry validation.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'member_code', type: 'VARCHAR(30)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'email', type: 'VARCHAR(160)', constraints: 'NOT NULL, UNIQUE, INDEX' },
      { name: 'membership_type', type: 'membership_type_enum', constraints: 'Student/Regular/Premium/Faculty' },
      { name: 'borrowing_limit', type: 'INTEGER', constraints: 'CHECK (1..50)' },
      { name: 'expiry_date', type: 'DATE', constraints: 'CHECK >= registration_date' },
      { name: 'status', type: 'member_status_enum', constraints: 'Active/Inactive/Expired/Suspended' },
    ],
    relationships: ['1 : N → borrow_records, reservations, fines, payments'],
  },
  {
    model: 'BorrowRecord',
    table: 'borrow_records',
    summary: 'Loan ledger protected by PostgreSQL partial unique index preventing double-lending.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'transaction_code', type: 'VARCHAR(32)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'member_id', type: 'INTEGER', constraints: 'FK → members.id (RESTRICT)' },
      { name: 'book_id', type: 'INTEGER', constraints: 'FK → books.id (RESTRICT)' },
      { name: 'book_copy_id', type: 'INTEGER', constraints: 'FK → book_copies.id, PARTIAL UNIQUE (active)' },
      { name: 'borrow_date / due_date', type: 'DATE', constraints: 'CHECK due_date >= borrow_date' },
      { name: 'return_date', type: 'DATE', constraints: 'NULLABLE, CHECK >= borrow_date' },
      { name: 'status', type: 'borrow_status_enum', constraints: 'Borrowed/Returned/Overdue/Lost' },
    ],
    relationships: ['N : 1 → members, books, book_copies, users', '1 : 1 → fines'],
  },
  {
    model: 'Reservation',
    table: 'reservations',
    summary: 'FIFO reservation queue auto-promoted when returned copies arrive.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'reservation_code', type: 'VARCHAR(32)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'member_id', type: 'INTEGER', constraints: 'FK → members.id (CASCADE)' },
      { name: 'book_id', type: 'INTEGER', constraints: 'FK → books.id (CASCADE)' },
      { name: 'assigned_copy_id', type: 'INTEGER', constraints: 'FK → book_copies.id (SET NULL)' },
      { name: 'status', type: 'reservation_status_enum', constraints: 'Pending/Available/Collected/Cancelled/Expired' },
    ],
    relationships: ['N : 1 → members, books, book_copies (optional)'],
  },
  {
    model: 'Fine',
    table: 'fines',
    summary: 'Overdue assessments calculated in Pakistani Rupees (PKR / Rs.).',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'fine_code', type: 'VARCHAR(32)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'borrow_record_id', type: 'INTEGER', constraints: 'FK → borrow_records.id, UNIQUE' },
      { name: 'overdue_days', type: 'INTEGER', constraints: 'CHECK >= 0' },
      { name: 'daily_rate_pkr', type: 'NUMERIC(10,2)', constraints: 'DEFAULT 20.00' },
      { name: 'amount_pkr / paid_amount_pkr', type: 'NUMERIC(10,2)', constraints: 'CHECK 0 <= paid <= amount' },
      { name: 'status', type: 'fine_status_enum', constraints: 'Unpaid/Partial/Paid/Waived' },
    ],
    relationships: ['1 : 1 → borrow_records', 'N : 1 → members', '1 : N → payments'],
  },
  {
    model: 'Payment',
    table: 'payments',
    summary: 'Individual payment receipts supporting partial and full PKR settlements.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'receipt_no', type: 'VARCHAR(36)', constraints: 'NOT NULL, UNIQUE' },
      { name: 'fine_id', type: 'INTEGER', constraints: 'FK → fines.id (RESTRICT)' },
      { name: 'member_id', type: 'INTEGER', constraints: 'FK → members.id (RESTRICT)' },
      { name: 'amount_pkr', type: 'NUMERIC(10,2)', constraints: 'CHECK > 0' },
      { name: 'payment_method', type: 'payment_method_enum', constraints: 'Cash/Card/Bank Transfer/Online' },
    ],
    relationships: ['N : 1 → fines, members, users (received_by)'],
  },
  {
    model: 'ActivityLog',
    table: 'activity_logs',
    summary: 'Immutable audit trail covering logins, catalog edits, loans, returns, and payments.',
    columns: [
      { name: 'id', type: 'INTEGER', constraints: 'PRIMARY KEY' },
      { name: 'user_id', type: 'INTEGER', constraints: 'FK → users.id (SET NULL)' },
      { name: 'action', type: 'VARCHAR(80)', constraints: 'NOT NULL, INDEX' },
      { name: 'entity_type / entity_id', type: 'VARCHAR', constraints: 'COMPOSITE INDEX' },
      { name: 'description', type: 'TEXT', constraints: 'NOT NULL' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'NOT NULL, INDEX' },
    ],
    relationships: ['N : 1 → users (optional)'],
  },
];

export const FLASK_CONFIG_SNIPPET = `class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY") or os.urandom(32).hex()
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        "postgresql+psycopg://postgres:postgres@localhost:5432/rosewood_library",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
        "pool_size": 10,
        "max_overflow": 20,
    }
    DEFAULT_LOAN_DAYS = 14
    DEFAULT_FINE_RATE_PKR = 20
    WTF_CSRF_ENABLED = True`;

export const POSTGRES_SETUP_COMMANDS = `# 1. Install Python dependencies
cd rosewood_library
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 2. Create PostgreSQL database
psql -U postgres -c "CREATE DATABASE rosewood_library;"

# 3. Configure environment
cp .env.example .env

# 4. Run Flask-Migrate schema setup
flask db init
flask db migrate -m "Initial Rosewood Library schema"
flask db upgrade

# 5. Seed roles, books, physical copies, members & sample loans
python scripts/seed_database.py

# 6. Start the Flask server
python run.py`;
