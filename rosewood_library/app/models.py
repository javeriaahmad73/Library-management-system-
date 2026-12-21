"""SQLAlchemy ORM models for Rosewood Library (PostgreSQL).

Implements normalized relational tables with strict primary keys, foreign keys,
unique constraints, check constraints, indexes, and ORM relationships:

  1. Role              (roles)
  2. User              (users)
  3. Category          (categories)
  4. Author            (authors)
  5. Publisher         (publishers)
  6. Book              (books)
  7. book_authors      (book_authors association table)
  8. BookCopy          (book_copies)
  9. Member            (members)
 10. BorrowRecord      (borrow_records)
 11. Reservation       (reservations)
 12. Fine              (fines)
 13. Payment           (payments)
 14. ActivityLog       (activity_logs)
 15. LibrarySetting    (library_settings)
"""

from __future__ import annotations

from datetime import date, datetime, timezone
from decimal import Decimal
import enum

from flask_login import UserMixin
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Table,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import relationship
from werkzeug.security import check_password_hash, generate_password_hash

from app import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Enumerations
# ---------------------------------------------------------------------------

class RoleName(str, enum.Enum):
    ADMIN = "Admin"
    LIBRARIAN = "Librarian"
    MEMBER = "Member"


class BookStatus(str, enum.Enum):
    AVAILABLE = "Available"
    LOW_STOCK = "Low Stock"
    UNAVAILABLE = "Unavailable"
    ARCHIVED = "Archived"


class CopyStatus(str, enum.Enum):
    AVAILABLE = "Available"
    BORROWED = "Borrowed"
    RESERVED = "Reserved"
    DAMAGED = "Damaged"
    LOST = "Lost"


class CopyCondition(str, enum.Enum):
    NEW = "New"
    GOOD = "Good"
    FAIR = "Fair"
    WORN = "Worn"
    DAMAGED = "Damaged"


class MembershipType(str, enum.Enum):
    STUDENT = "Student"
    REGULAR = "Regular"
    PREMIUM = "Premium"
    FACULTY = "Faculty"


class MemberStatus(str, enum.Enum):
    ACTIVE = "Active"
    INACTIVE = "Inactive"
    EXPIRED = "Expired"
    SUSPENDED = "Suspended"


class BorrowStatus(str, enum.Enum):
    BORROWED = "Borrowed"
    RETURNED = "Returned"
    OVERDUE = "Overdue"
    LOST = "Lost"


class ReservationStatus(str, enum.Enum):
    PENDING = "Pending"
    AVAILABLE = "Available"
    COLLECTED = "Collected"
    CANCELLED = "Cancelled"
    EXPIRED = "Expired"


class FineStatus(str, enum.Enum):
    UNPAID = "Unpaid"
    PARTIAL = "Partial"
    PAID = "Paid"
    WAIVED = "Waived"


class PaymentMethod(str, enum.Enum):
    CASH = "Cash"
    CARD = "Card"
    BANK_TRANSFER = "Bank Transfer"
    ONLINE = "Online"


# ---------------------------------------------------------------------------
# Association Table: Books <-> Authors (Many-to-Many)
# ---------------------------------------------------------------------------

book_authors = Table(
    "book_authors",
    db.Model.metadata,
    Column("book_id", Integer, ForeignKey("books.id", ondelete="CASCADE"), primary_key=True),
    Column("author_id", Integer, ForeignKey("authors.id", ondelete="CASCADE"), primary_key=True),
    Column("author_order", Integer, nullable=False, server_default="1"),
    CheckConstraint("author_order >= 1", name="ck_book_authors_order_positive"),
    Index("ix_book_authors_author_id", "author_id"),
)


# ---------------------------------------------------------------------------
# 1. Roles
# ---------------------------------------------------------------------------

class Role(db.Model):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True)
    name = Column(
        SAEnum(RoleName, name="role_name_enum", native_enum=True),
        nullable=False,
        unique=True,
    )
    description = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    users = relationship("User", back_populates="role", lazy="dynamic")

    def __repr__(self) -> str:
        return f"<Role {self.name.value}>"


# ---------------------------------------------------------------------------
# 2. Users (Authentication & RBAC)
# ---------------------------------------------------------------------------

class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="RESTRICT"), nullable=False, index=True)
    avatar_url = Column(String(300), nullable=True)
    phone = Column(String(32), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    role = relationship("Role", back_populates="users")
    member_profile = relationship("Member", back_populates="user", uselist=False)
    issued_loans = relationship(
        "BorrowRecord",
        foreign_keys="BorrowRecord.issued_by_id",
        back_populates="issued_by",
    )
    returned_loans = relationship(
        "BorrowRecord",
        foreign_keys="BorrowRecord.returned_by_id",
        back_populates="returned_by",
    )
    received_payments = relationship("Payment", back_populates="received_by")
    activity_logs = relationship("ActivityLog", back_populates="user")

    def set_password(self, raw_password: str) -> None:
        if len(raw_password) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        self.password_hash = generate_password_hash(raw_password, method="scrypt")

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    @property
    def role_name(self) -> str:
        return self.role.name.value if self.role else ""

    def has_role(self, *roles: RoleName) -> bool:
        return self.role is not None and self.role.name in roles

    def __repr__(self) -> str:
        return f"<User {self.email} ({self.role_name})>"


# ---------------------------------------------------------------------------
# 3. Categories
# ---------------------------------------------------------------------------

class Category(db.Model):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True)
    name = Column(String(80), nullable=False, unique=True, index=True)
    slug = Column(String(100), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    shelf_zone = Column(String(40), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    books = relationship("Book", back_populates="category", lazy="dynamic")

    def __repr__(self) -> str:
        return f"<Category {self.name}>"


# ---------------------------------------------------------------------------
# 4. Authors
# ---------------------------------------------------------------------------

class Author(db.Model):
    __tablename__ = "authors"

    id = Column(Integer, primary_key=True)
    full_name = Column(String(140), nullable=False, index=True)
    nationality = Column(String(80), nullable=True)
    birth_year = Column(Integer, nullable=True)
    biography = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    books = relationship("Book", secondary=book_authors, back_populates="authors")

    __table_args__ = (
        CheckConstraint(
            "birth_year IS NULL OR (birth_year >= -3000 AND birth_year <= 2100)",
            name="ck_authors_birth_year_valid",
        ),
        UniqueConstraint("full_name", "birth_year", name="uq_authors_name_birth_year"),
    )

    def __repr__(self) -> str:
        return f"<Author {self.full_name}>"


# ---------------------------------------------------------------------------
# 5. Publishers
# ---------------------------------------------------------------------------

class Publisher(db.Model):
    __tablename__ = "publishers"

    id = Column(Integer, primary_key=True)
    name = Column(String(150), nullable=False, unique=True, index=True)
    country = Column(String(80), nullable=True)
    contact_email = Column(String(160), nullable=True)
    phone = Column(String(40), nullable=True)
    website = Column(String(200), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    books = relationship("Book", back_populates="publisher", lazy="dynamic")

    def __repr__(self) -> str:
        return f"<Publisher {self.name}>"


# ---------------------------------------------------------------------------
# 6. Books
# ---------------------------------------------------------------------------

class Book(db.Model):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True)
    book_code = Column(String(30), nullable=False, unique=True, index=True)  # e.g. RW-BK-0001
    isbn = Column(String(20), nullable=False, unique=True, index=True)
    is_demo_isbn = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    title = Column(String(220), nullable=False, index=True)
    category_id = Column(
        Integer,
        ForeignKey("categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    publisher_id = Column(
        Integer,
        ForeignKey("publishers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    publication_year = Column(Integer, nullable=False, index=True)
    language = Column(String(50), nullable=False, default="English")
    description = Column(Text, nullable=True)
    page_count = Column(Integer, nullable=False)
    edition = Column(String(50), nullable=True, default="Standard Edition")
    cover_image_url = Column(String(300), nullable=True)
    shelf_number = Column(String(30), nullable=False)
    section_location = Column(String(80), nullable=False)
    total_copies = Column(Integer, nullable=False, default=0, server_default="0")
    available_copies = Column(Integer, nullable=False, default=0, server_default="0")
    status = Column(
        SAEnum(BookStatus, name="book_status_enum", native_enum=True),
        nullable=False,
        default=BookStatus.AVAILABLE,
        index=True,
    )
    is_archived = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    date_added = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    category = relationship("Category", back_populates="books")
    publisher = relationship("Publisher", back_populates="books")
    authors = relationship(
        "Author",
        secondary=book_authors,
        back_populates="books",
        order_by="book_authors.c.author_order",
    )
    copies = relationship(
        "BookCopy",
        back_populates="book",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    borrow_records = relationship("BorrowRecord", back_populates="book", lazy="dynamic")
    reservations = relationship("Reservation", back_populates="book", lazy="dynamic")

    __table_args__ = (
        CheckConstraint("page_count > 0", name="ck_books_page_count_positive"),
        CheckConstraint(
            "publication_year >= 1400 AND publication_year <= 2100",
            name="ck_books_pub_year_valid",
        ),
        CheckConstraint("total_copies >= 0", name="ck_books_total_copies_non_negative"),
        CheckConstraint("available_copies >= 0", name="ck_books_available_copies_non_negative"),
        CheckConstraint(
            "available_copies <= total_copies",
            name="ck_books_available_lte_total",
        ),
        Index("ix_books_title_category", "title", "category_id"),
    )

    def sync_copy_counts(self) -> None:
        """Recalculate cached total/available copy counts from physical copy rows."""
        all_copies = self.copies.all()
        self.total_copies = len(all_copies)
        self.available_copies = sum(1 for c in all_copies if c.status == CopyStatus.AVAILABLE)
        if self.is_archived:
            self.status = BookStatus.ARCHIVED
        elif self.available_copies == 0:
            self.status = BookStatus.UNAVAILABLE
        elif self.available_copies <= 2:
            self.status = BookStatus.LOW_STOCK
        else:
            self.status = BookStatus.AVAILABLE

    def __repr__(self) -> str:
        return f"<Book {self.book_code} {self.title!r}>"


# ---------------------------------------------------------------------------
# 7. Physical Book Copies
# ---------------------------------------------------------------------------

class BookCopy(db.Model):
    __tablename__ = "book_copies"

    id = Column(Integer, primary_key=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True)
    barcode = Column(String(40), nullable=False, unique=True, index=True)  # e.g. RW-CP-0001-01
    copy_number = Column(Integer, nullable=False)
    status = Column(
        SAEnum(CopyStatus, name="copy_status_enum", native_enum=True),
        nullable=False,
        default=CopyStatus.AVAILABLE,
        index=True,
    )
    condition = Column(
        SAEnum(CopyCondition, name="copy_condition_enum", native_enum=True),
        nullable=False,
        default=CopyCondition.GOOD,
    )
    shelf_location = Column(String(60), nullable=False)
    acquired_date = Column(Date, nullable=False, default=date.today)
    notes = Column(String(255), nullable=True)

    book = relationship("Book", back_populates="copies")
    borrow_records = relationship("BorrowRecord", back_populates="copy", lazy="dynamic")
    reservations = relationship("Reservation", back_populates="assigned_copy")

    __table_args__ = (
        UniqueConstraint("book_id", "copy_number", name="uq_book_copies_book_copy_no"),
        CheckConstraint("copy_number >= 1", name="ck_book_copies_number_positive"),
        Index("ix_book_copies_book_status", "book_id", "status"),
    )

    def __repr__(self) -> str:
        return f"<BookCopy {self.barcode} ({self.status.value})>"


# ---------------------------------------------------------------------------
# 8. Members
# ---------------------------------------------------------------------------

class Member(db.Model):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True)
    member_code = Column(String(30), nullable=False, unique=True, index=True)  # e.g. RW-MB-0001
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, unique=True)
    full_name = Column(String(120), nullable=False, index=True)
    email = Column(String(160), nullable=False, unique=True, index=True)
    phone = Column(String(32), nullable=False)
    address = Column(String(255), nullable=False)
    membership_type = Column(
        SAEnum(MembershipType, name="membership_type_enum", native_enum=True),
        nullable=False,
        default=MembershipType.REGULAR,
        index=True,
    )
    borrowing_limit = Column(Integer, nullable=False, default=5)
    registration_date = Column(Date, nullable=False, default=date.today)
    expiry_date = Column(Date, nullable=False, index=True)
    status = Column(
        SAEnum(MemberStatus, name="member_status_enum", native_enum=True),
        nullable=False,
        default=MemberStatus.ACTIVE,
        index=True,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="member_profile")
    borrow_records = relationship("BorrowRecord", back_populates="member", lazy="dynamic")
    reservations = relationship("Reservation", back_populates="member", lazy="dynamic")
    fines = relationship("Fine", back_populates="member", lazy="dynamic")
    payments = relationship("Payment", back_populates="member", lazy="dynamic")

    __table_args__ = (
        CheckConstraint("borrowing_limit >= 1 AND borrowing_limit <= 50", name="ck_members_limit_range"),
        CheckConstraint("expiry_date >= registration_date", name="ck_members_expiry_after_reg"),
    )

    @property
    def is_eligible_to_borrow(self) -> bool:
        return self.status == MemberStatus.ACTIVE and self.expiry_date >= date.today()

    def __repr__(self) -> str:
        return f"<Member {self.member_code} {self.full_name!r}>"


# ---------------------------------------------------------------------------
# 9. Borrow Records
# ---------------------------------------------------------------------------

class BorrowRecord(db.Model):
    __tablename__ = "borrow_records"

    id = Column(Integer, primary_key=True)
    transaction_code = Column(String(32), nullable=False, unique=True, index=True)  # e.g. RW-TX-00001
    member_id = Column(Integer, ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="RESTRICT"), nullable=False, index=True)
    book_copy_id = Column(
        Integer,
        ForeignKey("book_copies.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    issued_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    returned_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    borrow_date = Column(Date, nullable=False, default=date.today, index=True)
    due_date = Column(Date, nullable=False, index=True)
    return_date = Column(Date, nullable=True)
    status = Column(
        SAEnum(BorrowStatus, name="borrow_status_enum", native_enum=True),
        nullable=False,
        default=BorrowStatus.BORROWED,
        index=True,
    )
    renewal_count = Column(Integer, nullable=False, default=0, server_default="0")
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    member = relationship("Member", back_populates="borrow_records")
    book = relationship("Book", back_populates="borrow_records")
    copy = relationship("BookCopy", back_populates="borrow_records")
    issued_by = relationship("User", foreign_keys=[issued_by_id], back_populates="issued_loans")
    returned_by = relationship("User", foreign_keys=[returned_by_id], back_populates="returned_loans")
    fine = relationship("Fine", back_populates="borrow_record", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("due_date >= borrow_date", name="ck_borrow_due_after_borrow"),
        CheckConstraint(
            "return_date IS NULL OR return_date >= borrow_date",
            name="ck_borrow_return_after_borrow",
        ),
        CheckConstraint("renewal_count >= 0", name="ck_borrow_renewal_non_negative"),
        # PostgreSQL partial unique index: a physical copy cannot have two open loans simultaneously
        Index(
            "uq_active_loan_per_copy",
            "book_copy_id",
            unique=True,
            postgresql_where=text("status IN ('Borrowed', 'Overdue')"),
        ),
        Index("ix_borrow_member_status", "member_id", "status"),
    )

    def __repr__(self) -> str:
        return f"<BorrowRecord {self.transaction_code} ({self.status.value})>"


# ---------------------------------------------------------------------------
# 10. Reservations
# ---------------------------------------------------------------------------

class Reservation(db.Model):
    __tablename__ = "reservations"

    id = Column(Integer, primary_key=True)
    reservation_code = Column(String(32), nullable=False, unique=True, index=True)  # e.g. RW-RS-0001
    member_id = Column(Integer, ForeignKey("members.id", ondelete="CASCADE"), nullable=False, index=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_copy_id = Column(
        Integer,
        ForeignKey("book_copies.id", ondelete="SET NULL"),
        nullable=True,
    )
    reservation_date = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    expiry_date = Column(Date, nullable=False, index=True)
    status = Column(
        SAEnum(ReservationStatus, name="reservation_status_enum", native_enum=True),
        nullable=False,
        default=ReservationStatus.PENDING,
        index=True,
    )
    notified_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(String(255), nullable=True)

    member = relationship("Member", back_populates="reservations")
    book = relationship("Book", back_populates="reservations")
    assigned_copy = relationship("BookCopy", back_populates="reservations")

    __table_args__ = (
        Index("ix_reservations_book_queue", "book_id", "status", "reservation_date"),
    )

    def __repr__(self) -> str:
        return f"<Reservation {self.reservation_code} ({self.status.value})>"


# ---------------------------------------------------------------------------
# 11. Fines (PKR / Rs.)
# ---------------------------------------------------------------------------

class Fine(db.Model):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True)
    fine_code = Column(String(32), nullable=False, unique=True, index=True)  # e.g. RW-FN-0001
    borrow_record_id = Column(
        Integer,
        ForeignKey("borrow_records.id", ondelete="RESTRICT"),
        nullable=False,
        unique=True,
    )
    member_id = Column(Integer, ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    overdue_days = Column(Integer, nullable=False)
    daily_rate_pkr = Column(Numeric(10, 2), nullable=False, default=Decimal("20.00"))
    amount_pkr = Column(Numeric(10, 2), nullable=False)
    paid_amount_pkr = Column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    status = Column(
        SAEnum(FineStatus, name="fine_status_enum", native_enum=True),
        nullable=False,
        default=FineStatus.UNPAID,
        index=True,
    )
    assessed_date = Column(Date, nullable=False, default=date.today)
    settled_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(String(255), nullable=True)

    borrow_record = relationship("BorrowRecord", back_populates="fine")
    member = relationship("Member", back_populates="fines")
    payments = relationship("Payment", back_populates="fine", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("overdue_days >= 0", name="ck_fines_overdue_days_non_negative"),
        CheckConstraint("daily_rate_pkr >= 0", name="ck_fines_rate_non_negative"),
        CheckConstraint("amount_pkr >= 0", name="ck_fines_amount_non_negative"),
        CheckConstraint("paid_amount_pkr >= 0", name="ck_fines_paid_non_negative"),
        CheckConstraint(
            "paid_amount_pkr <= amount_pkr",
            name="ck_fines_paid_lte_amount",
        ),
    )

    @property
    def balance_pkr(self) -> Decimal:
        return max(Decimal("0.00"), Decimal(self.amount_pkr) - Decimal(self.paid_amount_pkr))

    def __repr__(self) -> str:
        return f"<Fine {self.fine_code} Rs.{self.amount_pkr} ({self.status.value})>"


# ---------------------------------------------------------------------------
# 12. Payments (Supports Partial & Full Fine Payments in PKR)
# ---------------------------------------------------------------------------

class Payment(db.Model):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True)
    receipt_no = Column(String(36), nullable=False, unique=True, index=True)  # e.g. RW-PAY-0001
    fine_id = Column(Integer, ForeignKey("fines.id", ondelete="RESTRICT"), nullable=False, index=True)
    member_id = Column(Integer, ForeignKey("members.id", ondelete="RESTRICT"), nullable=False, index=True)
    received_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    amount_pkr = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(
        SAEnum(PaymentMethod, name="payment_method_enum", native_enum=True),
        nullable=False,
        default=PaymentMethod.CASH,
    )
    reference_note = Column(String(160), nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    fine = relationship("Fine", back_populates="payments")
    member = relationship("Member", back_populates="payments")
    received_by = relationship("User", back_populates="received_payments")

    __table_args__ = (
        CheckConstraint("amount_pkr > 0", name="ck_payments_amount_positive"),
    )

    def __repr__(self) -> str:
        return f"<Payment {self.receipt_no} Rs.{self.amount_pkr}>"


# ---------------------------------------------------------------------------
# 13. Activity Logs (Audit Trail)
# ---------------------------------------------------------------------------

class ActivityLog(db.Model):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_name = Column(String(120), nullable=False)
    actor_role = Column(String(40), nullable=False, default="System")
    action = Column(String(80), nullable=False, index=True)
    entity_type = Column(String(60), nullable=False, index=True)
    entity_id = Column(String(60), nullable=True)
    description = Column(Text, nullable=False)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)

    user = relationship("User", back_populates="activity_logs")

    __table_args__ = (
        Index("ix_activity_logs_entity_lookup", "entity_type", "entity_id"),
    )

    def __repr__(self) -> str:
        return f"<ActivityLog {self.action} on {self.entity_type}:{self.entity_id}>"


# ---------------------------------------------------------------------------
# 14. Library Settings (Configurable Operational Parameters)
# ---------------------------------------------------------------------------

class LibrarySetting(db.Model):
    __tablename__ = "library_settings"

    id = Column(Integer, primary_key=True)
    key = Column(String(80), nullable=False, unique=True, index=True)
    value = Column(String(255), nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    def __repr__(self) -> str:
        return f"<LibrarySetting {self.key}={self.value!r}>"
