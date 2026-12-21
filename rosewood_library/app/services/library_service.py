"""Transactional business logic services for Rosewood Library."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from flask import current_app
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app import db
from app.models import (
    ActivityLog,
    Book,
    BookCopy,
    BorrowRecord,
    BorrowStatus,
    CopyStatus,
    Fine,
    FineStatus,
    Member,
    Payment,
    PaymentMethod,
    Reservation,
    ReservationStatus,
    User,
)


class LibraryError(ValueError):
    """Domain-level error presented cleanly to users."""


def _next_code(model, column, prefix: str, width: int = 4) -> str:
    count = db.session.scalar(select(func.count(model.id))) or 0
    return f"{prefix}-{count + 1:0{width}d}"


def log_activity(
    action: str,
    entity_type: str,
    description: str,
    *,
    entity_id: str | None = None,
    actor: User | None = None,
    ip_address: str | None = None,
) -> ActivityLog:
    entry = ActivityLog(
        user_id=actor.id if actor else None,
        actor_name=actor.full_name if actor else "System",
        actor_role=actor.role_name if actor else "System",
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        ip_address=ip_address,
    )
    db.session.add(entry)
    return entry


def issue_book(
    *,
    member_id: int,
    book_copy_id: int,
    issued_by: User | None = None,
    loan_days: int | None = None,
    notes: str | None = None,
) -> BorrowRecord:
    """Safely issue a physical copy to an eligible member inside one DB transaction."""
    effective_days = loan_days or current_app.config.get("DEFAULT_LOAN_DAYS", 14)

    with db.session.begin_nested():
        member = db.session.execute(
            select(Member).where(Member.id == member_id).with_for_update()
        ).scalar_one_or_none()
        if not member:
            raise LibraryError("Selected member could not be found.")
        if not member.is_eligible_to_borrow:
            raise LibraryError("Member account is inactive, suspended, or expired.")

        active_count = db.session.scalar(
            select(func.count(BorrowRecord.id)).where(
                BorrowRecord.member_id == member.id,
                BorrowRecord.status.in_([BorrowStatus.BORROWED, BorrowStatus.OVERDUE]),
            )
        ) or 0
        if active_count >= member.borrowing_limit:
            raise LibraryError(
                f"{member.full_name} has reached their borrowing limit ({member.borrowing_limit} books)."
            )

        copy = db.session.execute(
            select(BookCopy).where(BookCopy.id == book_copy_id).with_for_update()
        ).scalar_one_or_none()
        if not copy:
            raise LibraryError("Selected physical copy was not found.")
        if copy.status != CopyStatus.AVAILABLE:
            raise LibraryError(f"Copy {copy.barcode} is currently {copy.status.value} and cannot be borrowed.")

        book = db.session.execute(
            select(Book).where(Book.id == copy.book_id).with_for_update()
        ).scalar_one()
        if book.available_copies <= 0:
            raise LibraryError(f"No available copies remain for '{book.title}'.")

        today = date.today()
        record = BorrowRecord(
            transaction_code=_next_code(BorrowRecord, BorrowRecord.transaction_code, "RW-TX", 5),
            member_id=member.id,
            book_id=book.id,
            book_copy_id=copy.id,
            issued_by_id=issued_by.id if issued_by else None,
            borrow_date=today,
            due_date=today + timedelta(days=effective_days),
            status=BorrowStatus.BORROWED,
            notes=notes,
        )
        copy.status = CopyStatus.BORROWED
        book.available_copies = max(0, book.available_copies - 1)
        db.session.add(record)

        log_activity(
            "Book Issued",
            "BorrowRecord",
            f"Issued '{book.title}' ({copy.barcode}) to {member.full_name}.",
            entity_id=record.transaction_code,
            actor=issued_by,
        )

    db.session.commit()
    return record


def return_book(
    *,
    borrow_record_id: int,
    returned_by: User | None = None,
    return_date: date | None = None,
    fine_rate_pkr: Decimal | None = None,
) -> tuple[BorrowRecord, Fine | None, Reservation | None]:
    """Process a book return safely, assess PKR overdue fines, and advance reservations."""
    actual_return = return_date or date.today()
    rate = fine_rate_pkr if fine_rate_pkr is not None else Decimal(
        str(current_app.config.get("DEFAULT_FINE_RATE_PKR", 20))
    )

    created_fine: Fine | None = None
    promoted_reservation: Reservation | None = None

    with db.session.begin_nested():
        record = db.session.execute(
            select(BorrowRecord).where(BorrowRecord.id == borrow_record_id).with_for_update()
        ).scalar_one_or_none()
        if not record:
            raise LibraryError("Borrowing transaction not found.")
        if record.status == BorrowStatus.RETURNED:
            raise LibraryError(f"Transaction {record.transaction_code} has already been returned.")

        copy = db.session.execute(
            select(BookCopy).where(BookCopy.id == record.book_copy_id).with_for_update()
        ).scalar_one()
        book = db.session.execute(
            select(Book).where(Book.id == record.book_id).with_for_update()
        ).scalar_one()

        record.return_date = actual_return
        record.status = BorrowStatus.RETURNED
        record.returned_by_id = returned_by.id if returned_by else None

        overdue_days = max(0, (actual_return - record.due_date).days)
        if overdue_days > 0 and rate > 0:
            fine_amount = (rate * Decimal(overdue_days)).quantize(Decimal("0.01"))
            created_fine = Fine(
                fine_code=_next_code(Fine, Fine.fine_code, "RW-FN", 4),
                borrow_record_id=record.id,
                member_id=record.member_id,
                overdue_days=overdue_days,
                daily_rate_pkr=rate,
                amount_pkr=fine_amount,
                paid_amount_pkr=Decimal("0.00"),
                status=FineStatus.UNPAID,
                assessed_date=actual_return,
                notes=f"Auto-assessed for {overdue_days} overdue day(s) at Rs. {rate}/day.",
            )
            db.session.add(created_fine)

        # Promote oldest pending reservation for this book if one exists
        next_res = db.session.execute(
            select(Reservation)
            .where(
                Reservation.book_id == book.id,
                Reservation.status == ReservationStatus.PENDING,
            )
            .order_by(Reservation.reservation_date.asc())
            .limit(1)
            .with_for_update()
        ).scalar_one_or_none()

        if next_res:
            copy.status = CopyStatus.RESERVED
            next_res.status = ReservationStatus.AVAILABLE
            next_res.assigned_copy_id = copy.id
            next_res.notified_at = datetime.now(timezone.utc)
            next_res.expiry_date = actual_return + timedelta(
                days=current_app.config.get("RESERVATION_HOLD_DAYS", 3)
            )
            promoted_reservation = next_res
        else:
            copy.status = CopyStatus.AVAILABLE
            book.available_copies = min(book.total_copies, book.available_copies + 1)

        log_activity(
            "Book Returned",
            "BorrowRecord",
            f"Returned '{book.title}' ({copy.barcode}); overdue days: {overdue_days}.",
            entity_id=record.transaction_code,
            actor=returned_by,
        )

    db.session.commit()
    return record, created_fine, promoted_reservation


def record_fine_payment(
    *,
    fine_id: int,
    amount_pkr: Decimal,
    method: PaymentMethod = PaymentMethod.CASH,
    received_by: User | None = None,
    reference_note: str | None = None,
) -> Payment:
    """Record a full or partial payment against an outstanding fine."""
    if amount_pkr <= 0:
        raise LibraryError("Payment amount must be greater than Rs. 0.")

    with db.session.begin_nested():
        fine = db.session.execute(
            select(Fine).where(Fine.id == fine_id).with_for_update()
        ).scalar_one_or_none()
        if not fine:
            raise LibraryError("Fine record not found.")
        if fine.status in (FineStatus.PAID, FineStatus.WAIVED):
            raise LibraryError(f"Fine {fine.fine_code} is already {fine.status.value}.")

        remaining = fine.balance_pkr
        if amount_pkr > remaining:
            raise LibraryError(f"Payment exceeds remaining balance of Rs. {remaining:.2f}.")

        payment = Payment(
            receipt_no=_next_code(Payment, Payment.receipt_no, "RW-PAY", 5),
            fine_id=fine.id,
            member_id=fine.member_id,
            received_by_id=received_by.id if received_by else None,
            amount_pkr=amount_pkr.quantize(Decimal("0.01")),
            payment_method=method,
            reference_note=reference_note,
        )
        db.session.add(payment)

        fine.paid_amount_pkr = (Decimal(fine.paid_amount_pkr) + payment.amount_pkr).quantize(Decimal("0.01"))
        if fine.paid_amount_pkr >= Decimal(fine.amount_pkr):
            fine.status = FineStatus.PAID
            fine.settled_at = datetime.now(timezone.utc)
        else:
            fine.status = FineStatus.PARTIAL

        log_activity(
            "Fine Payment",
            "Payment",
            f"Collected Rs. {payment.amount_pkr:.2f} for fine {fine.fine_code} via {method.value}.",
            entity_id=payment.receipt_no,
            actor=received_by,
        )

    try:
        db.session.commit()
    except IntegrityError as exc:
        db.session.rollback()
        raise LibraryError("Could not record payment due to a database constraint conflict.") from exc
    return payment
