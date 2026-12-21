"""Authentication routes for Rosewood Library (Flask-Login + Role-Based Access)."""

from __future__ import annotations

from datetime import datetime, timezone
from functools import wraps

from flask import Blueprint, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required, login_user, logout_user
from sqlalchemy import select

from app import db
from app.models import Member, MemberStatus, MembershipType, Role, RoleName, User
from app.services.library_service import log_activity

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


def roles_required(*allowed_roles: RoleName):
    """Restrict route access to users holding one of the specified roles."""

    def decorator(fn):
        @wraps(fn)
        @login_required
        def wrapper(*args, **kwargs):
            if not current_user.has_role(*allowed_roles):
                flash("You do not have permission to access that section.", "error")
                return redirect(url_for("auth.login"))
            return fn(*args, **kwargs)

        return wrapper

    return decorator


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard.index"))

    if request.method == "POST":
        email = (request.form.get("email") or "").strip().lower()
        password = request.form.get("password") or ""
        remember = request.form.get("remember") == "on"

        if not email or not password:
            flash("Please enter both your email address and password.", "error")
            return render_template("auth/login.html", email=email), 400

        user = db.session.scalar(select(User).where(User.email == email))
        if not user or not user.check_password(password):
            flash("Invalid email or password. Please check your credentials.", "error")
            return render_template("auth/login.html", email=email), 401

        if not user.is_active:
            flash("This account has been deactivated. Contact the administrator.", "error")
            return render_template("auth/login.html", email=email), 403

        user.last_login_at = datetime.now(timezone.utc)
        login_user(user, remember=remember)
        log_activity(
            "User Signed In",
            "User",
            f"{user.full_name} signed in ({user.role_name}).",
            entity_id=str(user.id),
            actor=user,
            ip_address=request.remote_addr,
        )
        db.session.commit()

        next_page = request.args.get("next")
        if next_page and next_page.startswith("/") and not next_page.startswith("//"):
            return redirect(next_page)
        return redirect(url_for("dashboard.index"))

    return render_template("auth/login.html")


@auth_bp.route("/register", methods=["POST"])
def register():
    full_name = (request.form.get("full_name") or "").strip()
    email = (request.form.get("email") or "").strip().lower()
    password = request.form.get("password") or ""
    phone = (request.form.get("phone") or "").strip()
    address = (request.form.get("address") or "").strip()

    if not full_name or not email or len(password) < 8:
        flash("Please provide your name, email, and a password of at least 8 characters.", "error")
        return redirect(url_for("auth.login"))

    if db.session.scalar(select(User).where(User.email == email)):
        flash("An account with that email address already exists.", "error")
        return redirect(url_for("auth.login"))

    member_role = db.session.scalar(select(Role).where(Role.name == RoleName.MEMBER))
    user = User(full_name=full_name, email=email, role_id=member_role.id, phone=phone)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    from datetime import date, timedelta

    today = date.today()
    member = Member(
        member_code=f"RW-MB-{user.id:04d}",
        user_id=user.id,
        full_name=full_name,
        email=email,
        phone=phone or "Not provided",
        address=address or "Not provided",
        membership_type=MembershipType.REGULAR,
        borrowing_limit=5,
        registration_date=today,
        expiry_date=today + timedelta(days=365),
        status=MemberStatus.ACTIVE,
    )
    db.session.add(member)
    log_activity(
        "Member Registered",
        "Member",
        f"New member account created for {full_name}.",
        entity_id=member.member_code,
        actor=user,
        ip_address=request.remote_addr,
    )
    db.session.commit()

    flash("Welcome to Rosewood Library! You can now sign in.", "success")
    return redirect(url_for("auth.login"))


@auth_bp.route("/logout", methods=["POST"])
@login_required
def logout():
    log_activity(
        "User Signed Out",
        "User",
        f"{current_user.full_name} signed out.",
        entity_id=str(current_user.id),
        actor=current_user,
        ip_address=request.remote_addr,
    )
    db.session.commit()
    logout_user()
    flash("You have been signed out securely.", "success")
    return redirect(url_for("auth.login"))
