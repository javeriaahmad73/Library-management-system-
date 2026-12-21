import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ArrowDownLeft, Search, Plus } from 'lucide-react';
import { daysBetween, formatPkr, useLibrary } from '../context/LibraryContext';

export const BorrowView: React.FC = () => {
  const { db, getMemberStats, borrowBook, today } = useLibrary();
  const [memberId, setMemberId] = useState<number>(db.members[0]?.id ?? 1);
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<number>(db.books[0]?.id ?? 1);
  const [selectedCopyId, setSelectedCopyId] = useState<number | null>(null);
  const [loanDays, setLoanDays] = useState<number>(db.settings.defaultLoanDays);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedMember = db.members.find((m) => m.id === memberId);
  const memberStats = selectedMember ? getMemberStats(selectedMember.id) : null;

  const matchingBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return db.books
      .filter((b) => !b.isArchived)
      .filter((b) => !q || b.title.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q))
      .slice(0, 12);
  }, [bookSearch, db.books]);

  const availableCopies = useMemo(
    () => db.copies.filter((c) => c.bookId === selectedBookId && c.status === 'Available'),
    [db.copies, selectedBookId],
  );

  const dueDatePreview = useMemo(() => {
    const d = new Date(`${today}T10:00:00Z`);
    d.setUTCDate(d.getUTCDate() + Math.max(1, loanDays));
    return d.toISOString().slice(0, 10);
  }, [loanDays, today]);

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const copyId = selectedCopyId && availableCopies.some((c) => c.id === selectedCopyId)
      ? selectedCopyId
      : availableCopies[0]?.id;
    if (!copyId) {
      setError('No available physical copy exists for the selected title.');
      return;
    }
    const res = borrowBook(memberId, copyId, loanDays, notes);
    if (!res.ok) {
      setError(res.error ?? 'Could not issue book.');
      return;
    }
    setNotes('');
    setSelectedCopyId(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Borrow Books</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">Transactional loan issuing with eligibility, borrowing-limit, and physical copy checks</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleIssue} className="lg:col-span-7 bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-5">
          {error && <div className="px-4 py-3 rounded-xl bg-[#FDF2F4] border border-[#EAB8C4] text-xs text-[#9E2A42]">{error}</div>}

          <div>
            <label className="block text-xs font-semibold text-[#34313A] mb-1.5">1. Select Member</label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB]"
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.memberCode}) — {m.membershipType} · {m.status}
                </option>
              ))}
            </select>
            {selectedMember && memberStats && (
              <p className="text-xs text-[#6F6976] mt-1.5 tabular-nums">
                Active loans: <strong>{memberStats.activeLoans}/{selectedMember.borrowingLimit}</strong> · Expires: <span className="font-mono">{selectedMember.expiryDate}</span> · Fines: {formatPkr(memberStats.outstandingFinePkr)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#34313A] mb-1.5">2. Search &amp; Select Book</label>
            <input
              value={bookSearch}
              onChange={(e) => setBookSearch(e.target.value)}
              placeholder="Filter books by title or ISBN..."
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white mb-2"
            />
            <select
              value={selectedBookId}
              onChange={(e) => { setSelectedBookId(Number(e.target.value)); setSelectedCopyId(null); }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB]"
            >
              {matchingBooks.map((b) => {
                const avail = db.copies.filter((c) => c.bookId === b.id && c.status === 'Available').length;
                return (
                  <option key={b.id} value={b.id}>
                    {b.title} ({avail} available)
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#34313A] mb-1.5">3. Select Available Physical Copy</label>
            {availableCopies.length === 0 ? (
              <div className="p-3 rounded-xl bg-[#FDF2F4] text-xs text-[#9E2A42]">
                All copies are currently unavailable. Place a reservation under Reservations instead.
              </div>
            ) : (
              <select
                value={selectedCopyId ?? availableCopies[0].id}
                onChange={(e) => setSelectedCopyId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F0DCE5] bg-[#FFF9FB]"
              >
                {availableCopies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.barcode} · {c.condition} · {c.shelfLocation}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#34313A] mb-1.5">Loan Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={loanDays}
                onChange={(e) => setLoanDays(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-[#F0DCE5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#34313A] mb-1.5">Calculated Due Date</label>
              <div className="px-3.5 py-2 text-sm font-mono rounded-xl border border-[#F0DCE5] bg-[#FFF5F9] text-[#8F4D57]">
                {dueDatePreview}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#34313A] mb-1.5">Transaction Notes (Optional)</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Verified student ID card" className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#F0DCE5]" />
          </div>

          <button
            type="submit"
            disabled={availableCopies.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rose-gradient-btn py-3 rounded-xl text-sm font-semibold disabled:opacity-45 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" /> Confirm Book Issue
          </button>
        </form>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <h2 className="font-display text-lg font-semibold mb-3">Recent Active Loans</h2>
          <div className="divide-y divide-[#F5E8EE] text-xs">
            {db.borrows.filter((b) => b.status === 'Borrowed' || b.status === 'Overdue').slice(0, 8).map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-[#34313A] truncate">{db.books.find((b) => b.id === tx.bookId)?.title}</div>
                  <div className="text-[#6F6976] truncate">{db.members.find((m) => m.id === tx.memberId)?.fullName} · <span className="font-mono">{tx.transactionCode}</span></div>
                </div>
                <span className={`font-mono shrink-0 ${tx.status === 'Overdue' ? 'text-[#9E2A42] font-semibold' : 'text-[#6F6976]'}`}>
                  Due {tx.dueDate}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ReturnView: React.FC = () => {
  const { db, returnBook, today } = useLibrary();
  const [query, setQuery] = useState('');

  const activeLoans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.borrows.filter((tx) => {
      if (tx.status === 'Returned') return false;
      if (!q) return true;
      const memberName = db.members.find((m) => m.id === tx.memberId)?.fullName.toLowerCase() ?? '';
      const memberCode = db.members.find((m) => m.id === tx.memberId)?.memberCode.toLowerCase() ?? '';
      const bookTitle = db.books.find((b) => b.id === tx.bookId)?.title.toLowerCase() ?? '';
      return tx.transactionCode.toLowerCase().includes(q) || memberName.includes(q) || memberCode.includes(q) || bookTitle.includes(q);
    });
  }, [db.books, db.borrows, db.members, query]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Return Books</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">
          Check in borrowed copies · Default fine rate: <strong className="font-mono text-[#8F4D57]">{formatPkr(db.settings.dailyFineRatePkr)}/day</strong> · Double returns prevented
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by TX ID, member ID/name, or book title..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">Transaction / Copy</th>
              <th className="py-3 px-4">Book &amp; Member</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4 text-right">Overdue Days</th>
              <th className="py-3 px-4 text-right">Est. Fine (PKR)</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {activeLoans.map((tx) => {
              const overdueDays = Math.max(0, daysBetween(tx.dueDate, today));
              const fineAmt = overdueDays * db.settings.dailyFineRatePkr;
              const copy = db.copies.find((c) => c.id === tx.bookCopyId);
              return (
                <tr key={tx.id} className="hover:bg-[#FFF9FB]">
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs font-semibold text-[#8F4D57]">{tx.transactionCode}</div>
                    <div className="font-mono text-[11px] text-[#85808A]">{copy?.barcode}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#34313A]">{db.books.find((b) => b.id === tx.bookId)?.title}</div>
                    <div className="text-xs text-[#6F6976]">{db.members.find((m) => m.id === tx.memberId)?.fullName}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#524D59]">{tx.dueDate}</td>
                  <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums ${overdueDays > 0 ? 'text-[#9E2A42] font-semibold' : 'text-[#6F6976]'}`}>
                    {overdueDays}
                  </td>
                  <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums ${fineAmt > 0 ? 'text-[#9E2A42] font-semibold' : 'text-[#6F6976]'}`}>
                    {formatPkr(fineAmt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => returnBook(tx.id)}
                      className="inline-flex items-center gap-1 rose-gradient-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" /> Return
                    </button>
                  </td>
                </tr>
              );
            })}
            {activeLoans.length === 0 && (
              <tr><td colSpan={6} className="py-10 text-center text-sm text-[#6F6976]">No matching open loans found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ReservationsView: React.FC = () => {
  const { db, currentUser, createReservation, updateReservationStatus } = useLibrary();
  const isMember = currentUser?.role === 'Member';
  const [memberId, setMemberId] = useState(currentUser?.memberId ?? db.members[0]?.id ?? 1);
  const [bookId, setBookId] = useState(db.books[0]?.id ?? 1);

  const visibleRes = isMember && currentUser?.memberId
    ? db.reservations.filter((r) => r.memberId === currentUser.memberId)
    : db.reservations;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Reservations</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">FIFO reservation queue auto-promoted when returned copies arrive</p>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4 flex flex-col sm:flex-row gap-3 items-end">
        {!isMember && (
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold mb-1">Member</label>
            <select value={memberId} onChange={(e) => setMemberId(Number(e.target.value))} className="w-full px-3 py-2 text-xs rounded-xl border border-[#F0DCE5]">
              {db.members.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.memberCode})</option>)}
            </select>
          </div>
        )}
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold mb-1">Book Title</label>
          <select value={bookId} onChange={(e) => setBookId(Number(e.target.value))} className="w-full px-3 py-2 text-xs rounded-xl border border-[#F0DCE5]">
            {db.books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
        </div>
        <button
          type="button"
          onClick={() => createReservation(isMember && currentUser?.memberId ? currentUser.memberId : memberId, bookId)}
          className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Reserve Book
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">Reservation ID</th>
              <th className="py-3 px-4">Book Title</th>
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Reserved / Expiry</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {visibleRes.map((r) => (
              <tr key={r.id} className="hover:bg-[#FFF9FB]">
                <td className="py-3 px-4 font-mono text-xs text-[#8F4D57]">{r.reservationCode}</td>
                <td className="py-3 px-4 font-medium text-[#34313A]">{db.books.find((b) => b.id === r.bookId)?.title}</td>
                <td className="py-3 px-4 text-xs text-[#524D59]">{db.members.find((m) => m.id === r.memberId)?.fullName}</td>
                <td className="py-3 px-4 font-mono text-xs text-[#6F6976]">{r.reservationDate} → {r.expiryDate}</td>
                <td className="py-3 px-4 text-xs font-semibold text-[#524D59]">{r.status}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  {(r.status === 'Pending' || r.status === 'Available') && (
                    <>
                      {!isMember && r.status === 'Available' && (
                        <button type="button" onClick={() => updateReservationStatus(r.id, 'Collected')} className="text-xs font-semibold text-[#2D6E4E] hover:underline cursor-pointer">
                          Mark Collected
                        </button>
                      )}
                      <button type="button" onClick={() => updateReservationStatus(r.id, 'Cancelled')} className="text-xs font-semibold text-[#9E2A42] hover:underline cursor-pointer">
                        Cancel
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const OverdueView: React.FC = () => {
  const { db, returnBook, today } = useLibrary();
  const overdueLoans = db.borrows.filter((b) => b.status === 'Overdue');
  const totalEstimated = overdueLoans.reduce(
    (sum, b) => sum + Math.max(0, daysBetween(b.dueDate, today)) * db.settings.dailyFineRatePkr,
    0,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Overdue Books</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">
            {overdueLoans.length} overdue items · Estimated accruing total: <strong className="text-[#9E2A42]">{formatPkr(totalEstimated)}</strong>
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FDF2F4] border-b border-[#EAB8C4] text-left text-xs text-[#9E2A42]">
            <tr>
              <th className="py-3 px-4">Transaction</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4 text-right">Days Late</th>
              <th className="py-3 px-4 text-right">Fine Due</th>
              <th className="py-3 px-4 text-right">Quick Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {overdueLoans.map((tx) => {
              const daysLate = Math.max(0, daysBetween(tx.dueDate, today));
              return (
                <tr key={tx.id}>
                  <td className="py-3 px-4 font-mono text-xs text-[#8F4D57]">{tx.transactionCode}</td>
                  <td className="py-3 px-4 font-medium text-[#34313A]">{db.books.find((b) => b.id === tx.bookId)?.title}</td>
                  <td className="py-3 px-4 text-xs text-[#524D59]">{db.members.find((m) => m.id === tx.memberId)?.fullName}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#9E2A42]">{tx.dueDate}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#9E2A42]">{daysLate}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#9E2A42]">{formatPkr(daysLate * db.settings.dailyFineRatePkr)}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => returnBook(tx.id)} className="rose-gradient-btn px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">
                      Process Return
                    </button>
                  </td>
                </tr>
              );
            })}
            {overdueLoans.length === 0 && (
              <tr><td colSpan={7} className="py-10 text-center text-sm text-[#6F6976]">All borrowed titles are currently on schedule.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
