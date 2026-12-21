import React, { useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { Download } from 'lucide-react';
import { formatPkr, useLibrary } from '../context/LibraryContext';

type ReportKey =
  | 'inventory'
  | 'available'
  | 'borrowing'
  | 'returning'
  | 'overdue'
  | 'members'
  | 'popular'
  | 'categories'
  | 'fines'
  | 'performance';

const REPORT_TABS: Array<{ id: ReportKey; label: string }> = [
  { id: 'inventory', label: 'Total Inventory' },
  { id: 'available', label: 'Available Books' },
  { id: 'borrowing', label: 'Borrowing Report' },
  { id: 'returning', label: 'Returning Report' },
  { id: 'overdue', label: 'Overdue Report' },
  { id: 'members', label: 'Member Activity' },
  { id: 'popular', label: 'Popular Books' },
  { id: 'categories', label: 'Category Distribution' },
  { id: 'fines', label: 'Fine Collection (PKR)' },
  { id: 'performance', label: 'Monthly Performance' },
];

export const ReportsView: React.FC = () => {
  const { db, getBookCounts, getMemberStats, exportCsv } = useLibrary();
  const [activeReport, setActiveReport] = useState<ReportKey>('inventory');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredBooks = useMemo(
    () => db.books.filter((b) => categoryFilter === 'all' || String(b.categoryId) === categoryFilter),
    [categoryFilter, db.books],
  );

  const reportTable = useMemo((): { headers: string[]; rows: Array<Array<string | number>> } => {
    switch (activeReport) {
      case 'inventory':
        return {
          headers: ['Book ID', 'Title', 'ISBN', 'Category', 'Total Copies', 'Available', 'Borrowed'],
          rows: filteredBooks.map((b) => {
            const c = getBookCounts(b.id);
            return [b.bookCode, b.title, b.isbn, db.categories.find((x) => x.id === b.categoryId)?.name ?? '', c.total, c.available, c.borrowed];
          }),
        };
      case 'available':
        return {
          headers: ['Book ID', 'Title', 'Category', 'Shelf', 'Available Copies'],
          rows: filteredBooks
            .filter((b) => getBookCounts(b.id).available > 0)
            .map((b) => [b.bookCode, b.title, db.categories.find((x) => x.id === b.categoryId)?.name ?? '', b.shelfNumber, getBookCounts(b.id).available]),
        };
      case 'borrowing':
        return {
          headers: ['TX Code', 'Book', 'Member', 'Borrow Date', 'Due Date', 'Status'],
          rows: db.borrows.map((t) => [t.transactionCode, db.books.find((b) => b.id === t.bookId)?.title ?? '', db.members.find((m) => m.id === t.memberId)?.fullName ?? '', t.borrowDate, t.dueDate, t.status]),
        };
      case 'returning':
        return {
          headers: ['TX Code', 'Book', 'Member', 'Return Date', 'Handled By'],
          rows: db.borrows.filter((t) => t.status === 'Returned').map((t) => [t.transactionCode, db.books.find((b) => b.id === t.bookId)?.title ?? '', db.members.find((m) => m.id === t.memberId)?.fullName ?? '', t.returnDate ?? '', t.returnedByName ?? '']),
        };
      case 'overdue':
        return {
          headers: ['TX Code', 'Book', 'Member', 'Due Date', 'Status'],
          rows: db.borrows.filter((t) => t.status === 'Overdue').map((t) => [t.transactionCode, db.books.find((b) => b.id === t.bookId)?.title ?? '', db.members.find((m) => m.id === t.memberId)?.fullName ?? '', t.dueDate, t.status]),
        };
      case 'members':
        return {
          headers: ['Member ID', 'Name', 'Tier', 'Status', 'Active Loans', 'Total Borrows', 'Outstanding PKR'],
          rows: db.members.map((m) => {
            const s = getMemberStats(m.id);
            return [m.memberCode, m.fullName, m.membershipType, m.status, s.activeLoans, s.totalLoans, s.outstandingFinePkr];
          }),
        };
      case 'popular': {
        const counts = new Map<number, number>();
        db.borrows.forEach((b) => counts.set(b.bookId, (counts.get(b.bookId) ?? 0) + 1));
        return {
          headers: ['Title', 'Category', 'Total Borrows'],
          rows: Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([bookId, cnt]) => {
              const bk = db.books.find((b) => b.id === bookId);
              return [bk?.title ?? '', db.categories.find((c) => c.id === bk?.categoryId)?.name ?? '', cnt];
            }),
        };
      }
      case 'categories':
        return {
          headers: ['Category', 'Zone', 'Book Titles', 'Physical Copies'],
          rows: db.categories.map((c) => {
            const catBooks = db.books.filter((b) => b.categoryId === c.id);
            const copySum = catBooks.reduce((sum, b) => sum + getBookCounts(b.id).total, 0);
            return [c.name, c.shelfZone, catBooks.length, copySum];
          }),
        };
      case 'fines':
        return {
          headers: ['Fine ID', 'Member', 'Days Late', 'Assessed (PKR)', 'Paid (PKR)', 'Status'],
          rows: db.fines.map((f) => [f.fineCode, db.members.find((m) => m.id === f.memberId)?.fullName ?? '', f.overdueDays, f.amountPkr, f.paidAmountPkr, f.status]),
        };
      case 'performance': {
        const months = ['07', '08', '09', '10', '11', '12'];
        const labels = ['July', 'August', 'September', 'October', 'November', 'December'];
        return {
          headers: ['Month (2026)', 'Books Borrowed', 'Returns Completed', 'Fines Collected (PKR)'],
          rows: months.map((m, idx) => [
            labels[idx],
            db.borrows.filter((b) => b.borrowDate.slice(5, 7) === m).length,
            db.borrows.filter((b) => b.returnDate?.slice(5, 7) === m).length,
            db.payments.filter((p) => p.paidAt.slice(5, 7) === m).reduce((s, p) => s + p.amountPkr, 0),
          ]),
        };
      }
    }
  }, [activeReport, db, filteredBooks, getBookCounts, getMemberStats]);

  const catBarData = useMemo(
    () => ({
      labels: db.categories.slice(0, 8).map((c) => c.name),
      datasets: [
        {
          label: 'Titles',
          data: db.categories.slice(0, 8).map((c) => db.books.filter((b) => b.categoryId === c.id).length),
          backgroundColor: '#D98EAA',
          borderRadius: 6,
        },
      ],
    }),
    [db.books, db.categories],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Reports &amp; Analytics</h1>
          <p className="text-sm text-[#6F6976] mt-0.5">Live exportable operational reports built directly from active database records</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white">
            <option value="all">All Categories</option>
            {db.categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
          </select>
          <button
            type="button"
            onClick={() => exportCsv(`rosewood-${activeReport}-report.csv`, reportTable.headers, reportTable.rows)}
            className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white border border-[#F0DCE5] p-2 rounded-2xl">
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveReport(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeReport === t.id ? 'bg-[#FCEAF1] text-[#8F4D57]' : 'text-[#6F6976] hover:bg-[#FFF5F9]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Quick Summary + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F0DCE5] p-5 space-y-3 text-xs">
          <h2 className="font-display text-lg font-semibold text-[#34313A]">Snapshot</h2>
          <div className="flex justify-between py-2 border-b border-[#F5E8EE]">
            <span className="text-[#6F6976]">Rows in report</span>
            <strong className="font-mono">{reportTable.rows.length}</strong>
          </div>
          <div className="flex justify-between py-2 border-b border-[#F5E8EE]">
            <span className="text-[#6F6976]">Total catalog titles</span>
            <strong className="font-mono">{db.books.length}</strong>
          </div>
          <div className="flex justify-between py-2 border-b border-[#F5E8EE]">
            <span className="text-[#6F6976]">Total physical copies</span>
            <strong className="font-mono">{db.copies.length}</strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#6F6976]">Fines collected</span>
            <strong className="font-mono text-[#2D6E4E]">{formatPkr(db.payments.reduce((s, p) => s + p.amountPkr, 0))}</strong>
          </div>
        </div>
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="h-52">
            <Bar
              data={catBarData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#F5E8EE' } } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Report Data Table */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              {reportTable.headers.map((h) => <th key={h} className="py-3 px-4 font-semibold whitespace-nowrap">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE] text-xs">
            {reportTable.rows.slice(0, 60).map((row, idx) => (
              <tr key={idx} className="hover:bg-[#FFF9FB]">
                {row.map((cell, ci) => (
                  <td key={ci} className="py-2.5 px-4 text-[#34313A] tabular-nums">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
