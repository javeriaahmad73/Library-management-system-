# Rosewood Library — Flask-SQLAlchemy & PostgreSQL Backend

Complete relational database configuration, normalized SQLAlchemy models, Flask-Login authentication, transactional circulation services, seed scripts, and tests for **Rosewood Library**.

## Quick Setup (Local VS Code)

1. **Create a virtual environment & install dependencies**
   ```bash
   cd rosewood_library
   python -m venv .venv
   source .venv/bin/activate   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Create PostgreSQL databases**
   ```sql
   CREATE DATABASE rosewood_library;
   CREATE DATABASE rosewood_library_test;
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Update DATABASE_URL and SECRET_KEY inside .env
   ```

4. **Initialize schema & migrations**
   ```bash
   flask db init
   flask db migrate -m "Initial Rosewood Library schema"
   flask db upgrade
   ```

5. **Seed sample books, physical copies, members & transactions**
   ```bash
   python scripts/seed_database.py
   ```

6. **Run the Flask server & tests**
   ```bash
   python run.py
   pytest
   ```

## Demonstration Credentials (Seeded)
- **Administrator:** `admin@rosewoodlibrary.org` / `RosewoodAdmin#2026`
- **Librarian:** `librarian@rosewoodlibrary.org` / `RosewoodStaff#2026`
*(Change credentials immediately before deploying outside local development.)*
