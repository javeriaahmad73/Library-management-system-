# Rosewood Library — Firestore Security Specification

## 1. Data Invariants
- All writes require an authenticated user (`request.auth != null`) with `request.auth.token.email_verified == true`.
- Administrator access is checked exclusively via verified email (`javeriaahmad1237@gmail.com`) or existence of `/admins/{request.auth.uid}` — never client claims.
- Users creating `/users/{uid}` cannot assign themselves `Admin` or `Librarian` roles (`role == 'Member'`).
- Member PII records (`/members/{memberId}`) are strictly restricted to administrators (`isAdmin()`).
- Borrow records, reservations, fines, and payments enforce `ownerId == request.auth.uid || isAdmin()` on reads and list queries.
- Terminal states (`Returned` loans, `Paid`/`Waived` fines, `Collected`/`Cancelled`/`Expired` reservations) cannot be mutated by non-admins.
- Activity logs (`/activity_logs/{logId}`) are append-only and cannot be updated or deleted from client SDKs.
- All document IDs are checked against `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
- All timestamps (`createdAt`, `updatedAt`) must equal `request.time` on write and `createdAt` is immutable on update.

## 2. Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Self-Role Escalation**: `SET /users/attacker { uid: "attacker", fullName: "Mallory", email: "m@x.com", role: "Admin", createdAt: NOW, updatedAt: NOW }`
2. **Shadow Field Injection**: `SET /books/bk_1 { ...validBook, isVerified: true }`
3. **Spoofed Email (unverified)**: Auth email `javeriaahmad1237@gmail.com` with `email_verified: false` reading `/members/mb_1`
4. **Cross-User PII Read**: Non-admin reading `/users/other_uid`
5. **Non-Admin Member Scrape**: Non-admin calling `LIST /members`
6. **Oversized Document ID Poisoning**: `SET /books/<130-char-id>`
7. **Forged Owner ID**: `SET /reservations/res_1 { ..., ownerId: "someone_else" }`
8. **Fake Timestamp**: `SET /activity_logs/log_1 { ..., createdAt: "2020-01-01T00:00:00Z" }`
9. **Terminal Fine Tampering**: Non-admin updating `/fines/fn_1` where existing `status == "Paid"`
10. **Negative Payment Amount**: `SET /payments/pay_1 { ..., amountPkr: -50 }`
11. **Activity Log Deletion**: `DELETE /activity_logs/log_1`
12. **Blanket List Query**: Unscoped `LIST /borrows` without `where("ownerId", "==", uid)` by a non-admin
