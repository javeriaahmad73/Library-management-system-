"""Core relational integrity and borrowing workflow tests for Rosewood Library."""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app import create_app, db
from app.models import (
    Author,
    Book,
    BookCopy,
    Category,
    CopyStatus,
    Member,
    MembershipType,
    Publisher,
    Role,
    RoleName,
    User,
)
from app.services.library_service import LibraryError, issue_book, return_book


@pytest.fixture()
def app():
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        role = Role(name=RoleName.LIBRARIAN, description="Librarian")
        cat = Category(name="Fiction", slug="fiction", shelf_zone="Zone A")
        pub = Publisher(name="Rosewood Press", country="UK")
        author = Author(full_name="Jane Austen")
        db.session.add_all([role, cat, pub, author])
        db.session.flush()

        staff = User(full_name="Test Staff", email="staff@test.local", role_id=role.id)
        staff.set_password("StrongPass123!")
        book = Book(
            book_code="RW-BK-T01",
            isbn="978-0-00000-001-1",
            is_demo_isbn=True,
            title="Test Classic",
            category_id=cat.id,
            publisher_id=pub.id,
            publication_year=1813,
            page_count=300,
            shelf_number="S-01",
            section_location="Zone A",
            total_copies=1,
            available_copies=1,
        )
        book.authors.append(author)
        db.session.add_all([staff, book])
        db.session.flush()

        copy = BookCopy(
            book_id=book.id,
            barcode="RW-CP-T01-01",
            copy_number=1,
            status=CopyStatus.AVAILABLE,
            shelf_location="Zone A / S-01",
        )
        member = Member(
            member_code="RW-MB-T01",
            full_name="Test Member",
            email="member@test.local",
            phone="+92-300-0000000",
            address="Test Address",
            membership_type=MembershipType.REGULAR,
            borrowing_limit=2,
            registration_date=date.today(),
            expiry_date=date.today() + timedelta(days=365),
        )
        db.session.add_all([copy, member])
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


def test_duplicate_isbn_blocked(app):
    with app.app_context():
        cat = db.session.query(Category).first()
        pub = db.session.query(Publisher).first()
        dup = Book(
            book_code="RW-BK-T02",
            isbn="978-0-00000-001-1",
            title="Duplicate ISBN",
            category_id=cat.id,
            publisher_id=pub.id,
            publication_year=2020,
            page_count=100,
            shelf_number="S-02",
            section_location="Zone A",
        )
        db.session.add(dup)
        with pytest.raises(IntegrityError):
            db.session.commit()
        db.session.rollback()


def test_borrow_return_and_prevent_double_return(app):
    with app.app_context():
        member = db.session.query(Member).first()
        copy = db.session.query(BookCopy).first()
        staff = db.session.query(User).first()

        tx = issue_book(member_id=member.id, book_copy_id=copy.id, issued_by=staff, loan_days=7)
        assert copy.status == CopyStatus.BORROWED
        assert copy.book.available_copies == 0

        # Return 3 days late -> fine should be Rs. 60.00 (3 * Rs. 20)
        _, fine, _ = return_book(
            borrow_record_id=tx.id,
            returned_by=staff,
            return_date=tx.due_date + timedelta(days=3),
            fine_rate_pkr=Decimal("20.00"),
        )
        assert copy.status == CopyStatus.AVAILABLE
        assert copy.book.available_copies == 1
        assert fine is not None and fine.amount_pkr == Decimal("60.00")

        # Double return must raise LibraryError
        with pytest.raises(LibraryError):
            return_book(borrow_record_id=tx.id, returned_by=staff)
