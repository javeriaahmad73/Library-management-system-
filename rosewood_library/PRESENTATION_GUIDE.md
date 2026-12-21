# Rosewood Library Management System — Submission & Presentation Guide

## 1. Executive Summary
**Rosewood Library** is a full-stack Library Management System built for modern, large-scale library operations. It unites a refined blush-pink user interface, live Chart.js analytics, secure role-based authentication, transactional circulation logic, and a normalized relational PostgreSQL schema (`rosewood_library/`) alongside live Cloud Firestore persistence in the web preview.

---

## 2. Project Architecture Breakdown

### A. Frontend & Interface (`src/`)
- **Visual Design**: Soft white (`#FFF9FB`), Blush Pink (`#F4C6D7`), Dusty Rose (`#D98EAA`), Rose Gold (`#B76E79`), Deep Rose (`#8F4D57`), and Charcoal (`#34313A`) paired with *Playfair Display* (editorial headings), *Plus Jakarta Sans* (body), and *JetBrains Mono* (tabular numerals, ISBNs, barcodes, PKR ledger figures).
- **16 Interactive Pages**: Login/Register, Dashboard (10 KPIs + 6 Chart.js charts), Books Collection (53 curated titles, grid/table views, pagination, copy inventory), Categories, Authors, Publishers, Members (32 fictional patrons), Borrow Books, Return Books, Reservations, Overdue Books, Fines & Payments (PKR/Rs.), Reports & Analytics (10 CSV-exportable reports), Staff Management, Activity History, Database & Models Explorer, Settings, and Presentation Slides.

### B. Backend Logic (`rosewood_library/`)
- **`config.py`**: Environment-driven PostgreSQL URI (`psycopg3`), connection pooling, `HttpOnly` sessions, Flask-WTF CSRF, default loan duration (14 days), and fine rate (Rs. 20/day).
- **`app/__init__.py`**: Application factory registering SQLAlchemy, Flask-Migrate, Flask-Login, and CSRF protection.
- **`app/routes/auth.py`**: Login, Member registration, Logout, safe redirect check, and `@roles_required(...)` RBAC decorator.
- **`app/services/library_service.py`**: Atomic transactional operations using row locking (`SELECT ... FOR UPDATE`) for `issue_book()`, `return_book()` (overdue fine calculation + FIFO reservation queue promotion), and `record_fine_payment()` (partial & full PKR payments).
- **`scripts/seed_database.py` & `tests/test_models.py`**: Repeatable seed data and automated pytest checks for ISBN uniqueness, overdue fines, and double-return prevention.

### C. Database Layer (`rosewood_library/app/models.py` + `firestore.rules`)
- **PostgreSQL Tables (15)**: `roles`, `users`, `categories`, `authors`, `publishers`, `books`, `book_authors`, `book_copies`, `members`, `borrow_records`, `reservations`, `fines`, `payments`, `activity_logs`, `library_settings`.
- **Integrity Rules**: Unique ISBN/barcode/email constraints, check constraints (`0 <= available_copies <= total_copies`, `paid_amount_pkr <= amount_pkr`), and a PostgreSQL partial unique index preventing a physical copy from having two active loans simultaneously.
- **Cloud Firestore (Live Preview)**: Provisioned with strict `firestore.rules` (default-deny, verified email check, PII isolation on `/members`, append-only `/activity_logs`, and server timestamps).

---

## 3. Demonstration Credentials
- **Live Web App (Google Auth Admin):** `javeriaahmad1237@gmail.com`
- **Local Demo Roles:**
  - Admin: `admin@rosewoodlibrary.org` / `RosewoodAdmin#2026`
  - Librarian: `librarian@rosewoodlibrary.org` / `RosewoodStaff#2026`
  - Member: `member@rosewoodlibrary.org` / `RosewoodMember#2026`

---

## 4. 4-Minute Live Demo Script
1. **Login Page** — Show the split-screen design, Google Sign-In button, and role-based login.
2. **Dashboard** — Walk through the 10 live KPI cards and 6 Chart.js charts.
3. **Add a Book** — Open *Books Collection → Add New Book* and verify barcoded copies appear under *Details*.
4. **Borrow & Return** — Issue a book to an active member, return an overdue title, and point out the automatic Rs. 20/day fine calculation.
5. **Fines & Reports** — Record a partial PKR payment and download a CSV report.
6. **Database & Slides** — Show the *Database & Models* tab and present directly from *Presentation Slides* (use **Print / Save PDF** to export handouts).

---

## 5. Common Viva Questions & Short Answers
- **Q: Why separate `books` and `book_copies`?**  
  *A:* One book title (e.g., Pride and Prejudice) can have 8 physical copies. Separating them tracks each copy’s unique barcode, condition, and loan status individually.
- **Q: How do you prevent double-lending or negative available counts?**  
  *A:* PostgreSQL enforces a check constraint (`available_copies >= 0`), a partial unique index on active loans per copy, and row-level locking inside transactions.
- **Q: Why use `NUMERIC(10, 2)` for fines instead of `FLOAT`?**  
  *A:* Floating-point types introduce rounding errors; `NUMERIC` stores exact Pakistani Rupee currency values.
- **Q: How are passwords protected?**  
  *A:* Using `scrypt` hashing via Werkzeug — plaintext passwords are never saved in the database.
