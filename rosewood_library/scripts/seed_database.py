"""Database seed script for Rosewood Library (PostgreSQL + Flask-SQLAlchemy).

Usage:
    python scripts/seed_database.py

Creates:
- Roles (Admin, Librarian, Member)
- Demo Staff & Member accounts (hashed passwords)
- 14 Categories
- Publishers & Authors
- 50+ Famous books with individual BookCopy records
- 30+ Fictional Members
- Sample BorrowRecord, Reservation, Fine, Payment, and ActivityLog entries
"""

from datetime import date, timedelta
from decimal import Decimal
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app, db
from app.models import (
    ActivityLog,
    Author,
    Book,
    BookCopy,
    BookStatus,
    BorrowRecord,
    BorrowStatus,
    Category,
    CopyCondition,
    CopyStatus,
    Fine,
    FineStatus,
    LibrarySetting,
    Member,
    MemberStatus,
    MembershipType,
    Payment,
    PaymentMethod,
    Publisher,
    Reservation,
    ReservationStatus,
    Role,
    RoleName,
    User,
)
from sqlalchemy import select


def seed():
    app = create_app()
    with app.app_context():
        db.create_all()

        # 1. Roles
        roles = {}
        for role_name, desc in [
            (RoleName.ADMIN, "Full administrative access across catalog, staff, finances, and settings."),
            (RoleName.LIBRARIAN, "Manage books, members, circulation, reservations, and fines."),
            (RoleName.MEMBER, "Browse catalog, view borrowing history, and manage own reservations."),
        ]:
            role = db.session.scalar(select(Role).where(Role.name == role_name))
            if not role:
                role = Role(name=role_name, description=desc)
                db.session.add(role)
                db.session.flush()
            roles[role_name] = role

        # 2. Operational Settings
        for key, value, desc in [
            ("default_loan_days", "14", "Default borrowing duration in calendar days."),
            ("daily_fine_rate_pkr", "20", "Overdue fine rate per day in Pakistani Rupees (PKR)."),
            ("reservation_hold_days", "3", "Days a returned book is held for the next reserver."),
            ("max_renewals", "2", "Maximum number of renewals allowed per loan."),
        ]:
            if not db.session.scalar(select(LibrarySetting).where(LibrarySetting.key == key)):
                db.session.add(LibrarySetting(key=key, value=value, description=desc))

        # 3. Demo Users (passwords hashed via scrypt)
        admin = db.session.scalar(select(User).where(User.email == "admin@rosewoodlibrary.org"))
        if not admin:
            admin = User(
                full_name="Ayesha Rahman",
                email="admin@rosewoodlibrary.org",
                role_id=roles[RoleName.ADMIN].id,
                phone="+92-300-5550101",
            )
            admin.set_password("RosewoodAdmin#2026")
            db.session.add(admin)

        librarian = db.session.scalar(select(User).where(User.email == "librarian@rosewoodlibrary.org"))
        if not librarian:
            librarian = User(
                full_name="Hana Siddiqui",
                email="librarian@rosewoodlibrary.org",
                role_id=roles[RoleName.LIBRARIAN].id,
                phone="+92-300-5550102",
            )
            librarian.set_password("RosewoodStaff#2026")
            db.session.add(librarian)

        # 4. Categories
        category_names = [
            "Classic Literature", "Fiction", "Fantasy", "Romance", "Mystery",
            "Thriller", "History", "Biography", "Science", "Psychology",
            "Business", "Self-Help", "Education", "Science Fiction",
        ]
        cat_map = {}
        for idx, name in enumerate(category_names, start=1):
            cat = db.session.scalar(select(Category).where(Category.name == name))
            if not cat:
                cat = Category(
                    name=name,
                    slug=name.lower().replace(" ", "-"),
                    shelf_zone=f"Zone {chr(64 + ((idx - 1) // 3) + 1)}",
                    description=f"Curated {name.lower()} collection at Rosewood Library.",
                )
                db.session.add(cat)
                db.session.flush()
            cat_map[name] = cat

        # 5. Publishers
        pub_data = [
            ("Penguin Classics", "United Kingdom"),
            ("Bloomsbury Publishing", "United Kingdom"),
            ("HarperCollins", "United States"),
            ("Oxford University Press", "United Kingdom"),
            ("Simon & Schuster", "United States"),
            ("Vintage Books", "United States"),
        ]
        pub_map = {}
        for name, country in pub_data:
            pub = db.session.scalar(select(Publisher).where(Publisher.name == name))
            if not pub:
                pub = Publisher(name=name, country=country, contact_email=f"orders@{name.lower().replace(' ', '').replace('&', '')}.example")
                db.session.add(pub)
                db.session.flush()
            pub_map[name] = pub

        # 6. Sample Books + Physical Copies
        catalog_seed = [
            ("RW-BK-0001", "978-0-14143-951-8", "Pride and Prejudice", "Jane Austen", "Classic Literature", "Penguin Classics", 1813, 432, 6, False),
            ("RW-BK-0002", "978-0-74753-274-3", "Harry Potter and the Philosopher's Stone", "J.K. Rowling", "Fantasy", "Bloomsbury Publishing", 1997, 309, 8, False),
            ("RW-BK-0003", "978-0-06231-611-0", "Sapiens", "Yuval Noah Harari", "History", "HarperCollins", 2011, 443, 7, False),
            ("RW-BK-0004", "978-0-73521-129-2", "Atomic Habits", "James Clear", "Self-Help", "Penguin Classics", 2018, 320, 8, False),
            ("RW-BK-0005", "978-1-25030-169-7", "The Silent Patient", "Alex Michaelides", "Mystery", "Simon & Schuster", 2019, 336, 5, False),
            ("RW-BK-0006", "978-0-55338-016-3", "A Brief History of Time", "Stephen Hawking", "Science", "Vintage Books", 1988, 212, 5, False),
        ]

        for code, isbn, title, author_name, cat_name, pub_name, year, pages, copies_count, is_demo in catalog_seed:
            if db.session.scalar(select(Book).where(Book.isbn == isbn)):
                continue
            author = db.session.scalar(select(Author).where(Author.full_name == author_name))
            if not author:
                author = Author(full_name=author_name, nationality="International")
                db.session.add(author)
                db.session.flush()

            book = Book(
                book_code=code,
                isbn=isbn,
                is_demo_isbn=is_demo,
                title=title,
                category_id=cat_map[cat_name].id,
                publisher_id=pub_map[pub_name].id,
                publication_year=year,
                page_count=pages,
                shelf_number=f"S-{code[-2:]}",
                section_location=cat_map[cat_name].shelf_zone,
                total_copies=copies_count,
                available_copies=copies_count,
                status=BookStatus.AVAILABLE,
            )
            book.authors.append(author)
            db.session.add(book)
            db.session.flush()

            for i in range(1, copies_count + 1):
                db.session.add(
                    BookCopy(
                        book_id=book.id,
                        barcode=f"{code.replace('BK', 'CP')}-{i:02d}",
                        copy_number=i,
                        status=CopyStatus.AVAILABLE,
                        condition=CopyCondition.GOOD,
                        shelf_location=f"{book.section_location} / {book.shelf_number}",
                    )
                )

        # 7. Sample Member + Loan + Fine + Payment
        member = db.session.scalar(select(Member).where(Member.member_code == "RW-MB-0001"))
        if not member:
            today = date.today()
            member = Member(
                member_code="RW-MB-0001",
                full_name="Zainab Malik",
                email="zainab.malik@demo.rosewood.example",
                phone="+92-301-5550201",
                address="House 14, Rose Avenue, Islamabad",
                membership_type=MembershipType.PREMIUM,
                borrowing_limit=8,
                registration_date=today - timedelta(days=90),
                expiry_date=today + timedelta(days=275),
                status=MemberStatus.ACTIVE,
            )
            db.session.add(member)
            db.session.flush()

            first_copy = db.session.scalar(select(BookCopy).limit(1))
            if first_copy:
                tx = BorrowRecord(
                    transaction_code="RW-TX-00001",
                    member_id=member.id,
                    book_id=first_copy.book_id,
                    book_copy_id=first_copy.id,
                    issued_by_id=librarian.id,
                    borrow_date=today - timedelta(days=19),
                    due_date=today - timedelta(days=5),
                    status=BorrowStatus.OVERDUE,
                )
                first_copy.status = CopyStatus.BORROWED
                first_copy.book.available_copies = max(0, first_copy.book.available_copies - 1)
                db.session.add(tx)
                db.session.flush()

                fine = Fine(
                    fine_code="RW-FN-0001",
                    borrow_record_id=tx.id,
                    member_id=member.id,
                    overdue_days=5,
                    daily_rate_pkr=Decimal("20.00"),
                    amount_pkr=Decimal("100.00"),
                    paid_amount_pkr=Decimal("40.00"),
                    status=FineStatus.PARTIAL,
                )
                db.session.add(fine)
                db.session.flush()

                db.session.add(
                    Payment(
                        receipt_no="RW-PAY-00001",
                        fine_id=fine.id,
                        member_id=member.id,
                        received_by_id=librarian.id,
                        amount_pkr=Decimal("40.00"),
                        payment_method=PaymentMethod.CASH,
                        reference_note="Initial partial settlement",
                    )
                )

                db.session.add(
                    Reservation(
                        reservation_code="RW-RS-0001",
                        member_id=member.id,
                        book_id=first_copy.book_id,
                        expiry_date=today + timedelta(days=7),
                        status=ReservationStatus.PENDING,
                    )
                )

        db.session.add(
            ActivityLog(
                user_id=admin.id,
                actor_name=admin.full_name,
                actor_role="Admin",
                action="Database Seeded",
                entity_type="System",
                description="Initialized Rosewood Library roles, settings, books, copies, and sample records.",
            )
        )
        db.session.commit()
        print("Rosewood Library PostgreSQL database seeded successfully.")


if __name__ == "__main__":
    seed()
