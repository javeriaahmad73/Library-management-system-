import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Plus, UserPlus, ArrowUpRight, ArrowDownLeft, BookOpen } from 'lucide-react';
import { formatPkr, useLibrary } from '../context/LibraryContext';
import { IMAGE_ASSETS } from '../data/seedData';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_INDEX: Record<string, number> = {
  '07': 0,
  '08': 1,
  '09': 2,
  '10': 3,
  '11': 4,
  '12': 5,
};

export const DashboardView: React.FC = () => {
  const { db, currentUser, setActivePage } = useLibrary();
  const isMember = currentUser?.role === 'Member';

  const metrics = useMemo(() => {
    const totalBooks = db.books.filter((b) => !b.isArchived).length;
    const totalCopies = db.copies.length;
    const availableCopies = db.copies.filter((c) => c.status === 'Available').length;
    const borrowedCopies = db.copies.filter((c) => c.status === 'Borrowed').length;
    const reservedCopies = db.copies.filter((c) => c.status === 'Reserved').length;
    const damagedCopies = db.copies.filter((c) => c.status === 'Damaged').length;
    const lostCopies = db.copies.filter((c) => c.status === 'Lost').length;
    const registeredMembers = db.members.length;
    const activeMembers = db.members.filter((m) => m.status === 'Active').length;
    const overdueBooks = db.borrows.filter((b) => b.status === 'Overdue').length;
    const pendingReservations = db.reservations.filter((r) => r.status === 'Pending' || r.status === 'Available').length;
    const totalFinesCollected = db.payments.reduce((sum, p) => sum + p.amountPkr, 0);
    const outstandingFines = db.fines
      .filter((f) => f.status === 'Unpaid' || f.status === 'Partial')
      .reduce((sum, f) => sum + Math.max(0, f.amountPkr - f.paidAmountPkr), 0);

    return {
      totalBooks,
      totalCopies,
      availableCopies,
      borrowedCopies,
      reservedCopies,
      damagedCopies,
      lostCopies,
      registeredMembers,
      activeMembers,
      overdueBooks,
      pendingReservations,
      totalFinesCollected,
      outstandingFines,
    };
  }, [db]);

  // Chart A: Monthly Borrowing
  const monthlyBorrowData = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0];
    db.borrows.forEach((b) => {
      const m = b.borrowDate.slice(5, 7);
      if (m in MONTH_INDEX) counts[MONTH_INDEX[m]] += 1;
    });
    return {
      labels: MONTHS,
      datasets: [
        {
          label: 'Books Borrowed',
          data: counts,
          backgroundColor: '#D98EAA',
          hoverBackgroundColor: '#B76E79',
          borderRadius: 8,
          maxBarThickness: 36,
        },
      ],
    };
  }, [db.borrows]);

  // Chart B: Category Distribution
  const categoryChartData = useMemo(() => {
    const counts = db.categories
      .map((cat) => ({
        name: cat.name,
        count: db.books.filter((b) => b.categoryId === cat.id && !b.isArchived).length,
      }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
    const palette = [
      '#B76E79', '#D98EAA', '#E6A8BF', '#F4C6D7', '#9C5C68',
      '#C89BA6', '#7A4F5A', '#E2BCCB', '#A9717F', '#D4A5B5',
    ];
    return {
      labels: counts.map((c) => c.name),
      datasets: [
        {
          data: counts.map((c) => c.count),
          backgroundColor: counts.map((_, i) => palette[i % palette.length]),
          borderColor: '#FFFFFF',
          borderWidth: 2,
        },
      ],
    };
  }, [db.books, db.categories]);

  // Chart C: Membership Growth (Cumulative Jul-Dec 2026)
  const memberGrowthData = useMemo(() => {
    const monthlyAdds = [0, 0, 0, 0, 0, 0];
    let baseline = 0;
    db.members.forEach((m) => {
      const ym = m.registrationDate.slice(0, 7);
      if (ym < '2026-07') {
        baseline += 1;
      } else {
        const mo = m.registrationDate.slice(5, 7);
        if (mo in MONTH_INDEX) monthlyAdds[MONTH_INDEX[mo]] += 1;
      }
    });
    const cumulative: number[] = [];
    let running = baseline;
    monthlyAdds.forEach((add) => {
      running += add;
      cumulative.push(running);
    });
    return {
      labels: MONTHS,
      datasets: [
        {
          label: 'Total Members',
          data: cumulative,
          borderColor: '#B76E79',
          backgroundColor: 'rgba(244, 198, 215, 0.35)',
          tension: 0.35,
          fill: true,
          pointBackgroundColor: '#8F4D57',
          pointRadius: 4,
        },
      ],
    };
  }, [db.members]);

  // Chart D: Physical Book Availability
  const availabilityData = useMemo(
    () => ({
      labels: ['Available', 'Borrowed', 'Reserved', 'Damaged', 'Lost'],
      datasets: [
        {
          data: [
            metrics.availableCopies,
            metrics.borrowedCopies,
            metrics.reservedCopies,
            metrics.damagedCopies,
            metrics.lostCopies,
          ],
          backgroundColor: ['#4E9A74', '#D98EAA', '#B76E79', '#D99B4E', '#C95A6B'],
          borderColor: '#FFFFFF',
          borderWidth: 2,
        },
      ],
    }),
    [metrics],
  );

  // Chart E: Fine Collection vs Outstanding
  const fineChartData = useMemo(() => {
    const paidByMonth = [0, 0, 0, 0, 0, 0];
    const unpaidByMonth = [0, 0, 0, 0, 0, 0];
    db.payments.forEach((p) => {
      const m = p.paidAt.slice(5, 7);
      if (m in MONTH_INDEX) paidByMonth[MONTH_INDEX[m]] += p.amountPkr;
    });
    db.fines.forEach((f) => {
      const bal = Math.max(0, f.amountPkr - f.paidAmountPkr);
      const m = f.assessedDate.slice(5, 7);
      if (bal > 0 && m in MONTH_INDEX) unpaidByMonth[MONTH_INDEX[m]] += bal;
    });
    return {
      labels: MONTHS,
      datasets: [
        { label: 'Collected (PKR)', data: paidByMonth, backgroundColor: '#B76E79', borderRadius: 6 },
        { label: 'Outstanding (PKR)', data: unpaidByMonth, backgroundColor: '#F4C6D7', borderRadius: 6 },
      ],
    };
  }, [db.fines, db.payments]);

  // Chart F: Most Popular Books
  const popularBooksData = useMemo(() => {
    const map = new Map<number, number>();
    db.borrows.forEach((b) => map.set(b.bookId, (map.get(b.bookId) ?? 0) + 1));
    const top = Array.from(map.entries())
      .map(([bookId, count]) => ({
        title: db.books.find((b) => b.id === bookId)?.title ?? `Book #${bookId}`,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    return {
      labels: top.map((t) => (t.title.length > 22 ? `${t.title.slice(0, 20)}…` : t.title)),
      datasets: [
        {
          label: 'Total Borrows',
          data: top.map((t) => t.count),
          backgroundColor: '#D98EAA',
          borderRadius: 6,
          maxBarThickness: 22,
        },
      ],
    };
  }, [db.books, db.borrows]);

  const baseChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#6F6976', font: { size: 11 } } },
      y: { beginAtZero: true, grid: { color: '#F5E8EE' }, ticks: { color: '#6F6976', font: { size: 11 } } },
    },
  };

  const kpiCards = [
    { label: 'Total Books', value: metrics.totalBooks.toLocaleString(), sub: 'Catalog titles' },
    { label: 'Total Copies', value: metrics.totalCopies.toLocaleString(), sub: 'Barcoded holdings' },
    { label: 'Available Copies', value: metrics.availableCopies.toLocaleString(), sub: 'Ready to issue' },
    { label: 'Borrowed Copies', value: metrics.borrowedCopies.toLocaleString(), sub: 'Active checkouts' },
    { label: 'Registered Members', value: metrics.registeredMembers.toLocaleString(), sub: 'Patron records' },
    { label: 'Active Members', value: metrics.activeMembers.toLocaleString(), sub: 'Eligible to borrow' },
    { label: 'Overdue Books', value: metrics.overdueBooks.toLocaleString(), sub: 'Past 14-day due date', alert: metrics.overdueBooks > 0 },
    { label: 'Pending Reservations', value: metrics.pendingReservations.toLocaleString(), sub: 'Active queue' },
    { label: 'Fines Collected', value: formatPkr(metrics.totalFinesCollected), sub: 'Verified payments' },
    { label: 'Outstanding Fines', value: formatPkr(metrics.outstandingFines), sub: 'Awaiting settlement', alert: metrics.outstandingFines > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial Hero Welcome */}
      <section className="relative rounded-3xl overflow-hidden border border-[#F0DCE5] min-h-[190px] flex flex-col justify-end p-6 sm:p-8 text-white">
        <img
          src={IMAGE_ASSETS.heroLibrary}
          alt="Libra Management System grand reading room"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#24181E]/90 via-[#24181E]/65 to-[#24181E]/30" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="max-w-xl">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Welcome back, {currentUser?.fullName?.split(' ')[0]}
            </h1>
            <p className="text-sm text-white/85 mt-1.5 leading-relaxed">
              Live collection overview for Libra Management System. All statistics and charts reflect your current catalog, physical copies, loans, and PKR fine ledger.
            </p>
          </div>
          {!isMember && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActivePage('books')}
                className="inline-flex items-center gap-1.5 bg-white text-[#34313A] hover:bg-[#FCEAF1] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#B76E79]" />
                Add Book
              </button>
              <button
                type="button"
                onClick={() => setActivePage('members')}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Register Member
              </button>
              <button
                type="button"
                onClick={() => setActivePage('borrow')}
                className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold transition-opacity whitespace-nowrap cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Issue Book
              </button>
              <button
                type="button"
                onClick={() => setActivePage('returns')}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Record Return
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 10 Live Statistical KPI Cards */}
      <section aria-label="Library statistics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-[#F0DCE5] p-4 flex flex-col justify-between hover:border-[#D98EAA] transition-colors"
          >
            <span className="text-xs font-medium text-[#6F6976]">{kpi.label}</span>
            <div className={`font-mono tabular-nums text-xl font-semibold mt-2 ${kpi.alert ? 'text-[#9E2A42]' : 'text-[#34313A]'}`}>
              {kpi.value}
            </div>
            <span className="text-[11px] text-[#85808A] mt-1">{kpi.sub}</span>
          </div>
        ))}
      </section>

      {/* Charts Row 1 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Monthly Borrowing Activity</h2>
            <p className="text-xs text-[#6F6976]">Loan transactions recorded between July and December 2026</p>
          </div>
          <div className="h-64">
            <Bar data={monthlyBorrowData} options={baseChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Category Distribution</h2>
            <p className="text-xs text-[#6F6976]">Share of active catalog titles by literary genre</p>
          </div>
          <div className="h-64 flex items-center justify-center">
            <Doughnut
              data={categoryChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '58%',
                plugins: {
                  legend: { position: 'right', labels: { boxWidth: 10, font: { size: 11 }, color: '#524D59' } },
                },
              }}
            />
          </div>
        </div>
      </section>

      {/* Charts Row 2 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Membership Growth</h2>
            <p className="text-xs text-[#6F6976]">Cumulative registered patrons</p>
          </div>
          <div className="h-56">
            <Line data={memberGrowthData} options={baseChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Copy Availability</h2>
            <p className="text-xs text-[#6F6976]">Physical holding statuses across shelves</p>
          </div>
          <div className="h-56 flex items-center justify-center">
            <Doughnut
              data={availabilityData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 }, color: '#524D59' } },
                },
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Fines &amp; Collections (PKR)</h2>
            <p className="text-xs text-[#6F6976]">Paid settlements vs. outstanding dues</p>
          </div>
          <div className="h-56">
            <Bar
              data={fineChartData}
              options={{
                ...baseChartOptions,
                plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
              }}
            />
          </div>
        </div>
      </section>

      {/* Bottom Row: Popular Books + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#F0DCE5] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">Most Borrowed Titles</h2>
            <p className="text-xs text-[#6F6976]">Top circulating books based on full transaction history</p>
          </div>
          <div className="h-64">
            <Bar
              data={popularBooksData}
              options={{
                ...baseChartOptions,
                indexAxis: 'y' as const,
                scales: {
                  x: { beginAtZero: true, grid: { color: '#F5E8EE' }, ticks: { stepSize: 1, color: '#6F6976', font: { size: 11 } } },
                  y: { grid: { display: false }, ticks: { color: '#34313A', font: { size: 11 } } },
                },
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#F0DCE5] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#34313A]">Recent Activity</h2>
              <p className="text-xs text-[#6F6976]">Latest issues, returns, registrations &amp; payments</p>
            </div>
            {!isMember && (
              <button
                type="button"
                onClick={() => setActivePage('activity')}
                className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>
          <div className="divide-y divide-[#F5E8EE] flex-1">
            {db.activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FCEAF1] text-[#8F4D57] flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#34313A] truncate">{log.action}</span>
                    <span className="text-[11px] text-[#85808A] font-mono shrink-0">{log.entityId ?? log.entityType}</span>
                  </div>
                  <p className="text-xs text-[#6F6976] mt-0.5 line-clamp-2">{log.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
