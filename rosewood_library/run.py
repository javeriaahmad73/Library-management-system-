"""Entry point for running Rosewood Library Flask server locally."""

import os

from app import create_app, db

app = create_app(os.environ.get("FLASK_ENV", "development"))


@app.shell_context_processor
def make_shell_context():
    from app import models

    return {
        "db": db,
        "Role": models.Role,
        "User": models.User,
        "Category": models.Category,
        "Author": models.Author,
        "Publisher": models.Publisher,
        "Book": models.Book,
        "BookCopy": models.BookCopy,
        "Member": models.Member,
        "BorrowRecord": models.BorrowRecord,
        "Reservation": models.Reservation,
        "Fine": models.Fine,
        "Payment": models.Payment,
        "ActivityLog": models.ActivityLog,
    }


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=app.config.get("DEBUG", True))
