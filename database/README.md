# Database Files — Libra Management System

This folder makes the relational PostgreSQL database easy to find, inspect, and present:

- **`schema.sql`** — Complete PostgreSQL `CREATE TABLE` script for all **15 normalized tables**, enums, foreign keys, check constraints, indexes, and default settings.
- **`seed_data.sql`** — Ready-to-run sample `INSERT` script that fills all 15 tables with books, copies, members, loans, reservations, fines (PKR), payments, and audit logs.
- **`sample_queries.sql`** — Ready-to-run SQL queries for dashboard KPIs, overdue books, fines in PKR, and top borrowed titles.

## How to Open & Show the Database

### Option 1: Open in pgAdmin (Recommended for presenting tables)
1. Open **pgAdmin**, expand **Servers → PostgreSQL**, right-click **Databases → Create → Database...**, name it `libra_management`, and click **Save**.
2. Right-click `libra_management` → **Query Tool**.
3. Click the **Open File** (folder) icon, select **`database/schema.sql`**, and click **Execute (F5)** to create all 15 tables.
4. Click the **Open File** icon again, select **`database/seed_data.sql`**, and click **Execute (F5)** to fill the tables with sample records.
5. In the left panel, expand **`libra_management` → Schemas → public → Tables**. Right-click any table (e.g. `books`, `members`, `fines`) → **View/Edit Data → All Rows** to present the data!
6. Optional: Run **`database/sample_queries.sql`** in the Query Tool to show live SQL reports (joins, overdue fines, top borrowed books).

### Option 2: View in the Running Website
Log in and click **Database & Models** in the left sidebar to inspect all 15 tables visually.

### Option 3: View the Live Cloud Database (Firebase Firestore)
1. Open [console.firebase.google.com](https://console.firebase.google.com).
2. Select project **`gen-lang-client-0027985833`**.
3. Click **Build → Firestore Database** in the left menu.
4. At the top database selector dropdown, switch to **`ai-studio-rosewoodlibrary-eeef0bcb-0757-4599-a59b-a33a6c85f1df`**.

*(Note: The Python SQLAlchemy ORM models matching `schema.sql` live in `rosewood_library/app/models.py`.)*
