# Database Files — Libra Management System

This folder makes the relational PostgreSQL database easy to find, inspect, and present:

- **`schema.sql`** — Complete PostgreSQL `CREATE TABLE` script for all **15 normalized tables**, enums, foreign keys, check constraints, indexes, and default settings.
- **`sample_queries.sql`** — Ready-to-run SQL queries for dashboard KPIs, overdue books, fines in PKR, and top borrowed titles.

## How to Open & Show the Database

### Option 1: Open in pgAdmin / DBeaver (PostgreSQL)
1. Create a new database named `rosewood_library` (or `libra_management`).
2. Open the **Query Tool**, load **`database/schema.sql`**, and click **Execute** to create all 15 tables immediately.
3. Optional: Run **`rosewood_library/scripts/seed_database.py`** to insert sample books, copies, members, and transactions, then run **`database/sample_queries.sql`**.

### Option 2: View in the Running Website
Log in and click **Database & Models** in the left sidebar to inspect all 15 tables visually.

### Option 3: View the Live Cloud Database (Firebase Firestore)
1. Open [console.firebase.google.com](https://console.firebase.google.com).
2. Select project **`gen-lang-client-0027985833`**.
3. Click **Build → Firestore Database** in the left menu.
4. At the top database selector dropdown, switch to **`ai-studio-rosewoodlibrary-eeef0bcb-0757-4599-a59b-a33a6c85f1df`**.

*(Note: The Python SQLAlchemy ORM models matching `schema.sql` live in `rosewood_library/app/models.py`.)*
