import React, { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { formatPkr, useLibrary } from '../context/LibraryContext';
import type { Fine, PaymentMethod } from '../types/library';

export const FinesView: React.FC = () => {
  const { db, recordPayment, waiveFine, exportCsv } = useLibrary();
  const [statusFilter, setStatusFilter] = useState<'all' | Fine['status']>('all');
  const [payingFine, setPayingFine] = useState<Fine | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(
    () => db.fines.filter((f) => statusFilter === 'all' || f.status === statusFilter),
    [db.fines, statusFilter],
  );

  const totalAssessed = db.fines.reduce((sum, f) => sum + f.amountPkr, 0);
  const totalCollected = db.payments.reduce((sum, p) => sum + p.amountPkr, 0);
  const totalOutstanding = db.fines
    .filter((f) => f.status === 'Unpaid' || f.status === 'Partial')
    .reduce((sum, f) => sum + Math.max(0, f.amountPkr - f.paidAmountPkr), 0);

  const openPay = (f: Fine) => {
    setPayingFine(f);
    setAmount(String(Math.max(0, f.amountPkr - f.paidAmountPkr)));
    setMethod('Cash');
    setNote('');
    setErr(null);
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingFine) return;
    const res = recordPayment(payingFine.id, Number(amount), method, note);
    if (!res.ok) {
      setErr(res.error ?? 'Payment failed.');
      return;
    }
    setPayingFine(null);
  };

  const exportLedger = () => {
    exportCsv(
      'rosewood-fines-ledger-pkr.csv',
      ['Fine ID', 'Member', 'Book', 'Overdue Days', 'Amount (PKR)', 'Paid (PKR)', 'Status'],
      filtered.map((f) => {
        const borrow = db.borrows.find((b) => b.id === f.borrowRecordId);
        return [
          f.fineCode,
          db.members.find((m) => m.id === f.memberId)?.fullName ?? '',
          db.books.find((b) => b.id === borrow?.bookId)?.title ?? '',
          f.overdueDays,
          f.amountPkr,
          f.paidAmountPkr,
          f.status,
        ];
      }),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Fines &amp; Payments</h1>
          <p className="text-sm text-[#6F6976] mt-0.5">All financial assessments tracked in Pakistani Rupees (PKR / Rs.)</p>
        </div>
        <button type="button" onClick={exportLedger} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D98EAA] text-xs font-semibold text-[#8F4D57] bg-white hover:bg-[#FCEAF1] cursor-pointer">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4">
          <span className="text-xs text-[#6F6976]">Total Fines Assessed</span>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">{formatPkr(totalAssessed)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4">
          <span className="text-xs text-[#6F6976]">Collected Payments</span>
          <div className="font-mono text-2xl font-semibold text-[#2D6E4E] tabular-nums mt-1">{formatPkr(totalCollected)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4">
          <span className="text-xs text-[#6F6976]">Outstanding Balance</span>
          <div className="font-mono text-2xl font-semibold text-[#9E2A42] tabular-nums mt-1">{formatPkr(totalOutstanding)}</div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="inline-flex p-1 bg-[#FCEAF1] rounded-xl">
        {(['all', 'Unpaid', 'Partial', 'Paid', 'Waived'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${statusFilter === s ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976]'}`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {/* Fines Table */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">Fine ID</th>
              <th className="py-3 px-4">Member / Book</th>
              <th className="py-3 px-4 text-right">Days</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-right">Paid</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {filtered.map((f) => {
              const tx = db.borrows.find((b) => b.id === f.borrowRecordId);
              const bal = Math.max(0, f.amountPkr - f.paidAmountPkr);
              return (
                <tr key={f.id} className="hover:bg-[#FFF9FB]">
                  <td className="py-3 px-4 font-mono text-xs text-[#8F4D57]">{f.fineCode}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#34313A]">{db.members.find((m) => m.id === f.memberId)?.fullName}</div>
                    <div className="text-xs text-[#6F6976]">{db.books.find((b) => b.id === tx?.bookId)?.title} · {tx?.transactionCode}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{f.overdueDays}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatPkr(f.amountPkr)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#2D6E4E]">{formatPkr(f.paidAmountPkr)}</td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span className={f.status === 'Paid' ? 'text-[#2D6E4E]' : f.status === 'Waived' ? 'text-[#85808A]' : 'text-[#9E2A42]'}>
                      {f.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    {bal > 0 && f.status !== 'Waived' && (
                      <>
                        <button type="button" onClick={() => openPay(f)} className="rose-gradient-btn px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">
                          Record Payment
                        </button>
                        <button type="button" onClick={() => waiveFine(f.id)} className="text-xs text-[#6F6976] hover:underline cursor-pointer">
                          Waive
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Payment History */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] p-5">
        <h2 className="font-display text-lg font-semibold mb-3">Payment Receipt History</h2>
        <div className="divide-y divide-[#F5E8EE] text-xs">
          {db.payments.slice(0, 10).map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[#8F4D57]">{p.receiptNo}</span>
                <span className="mx-2 text-[#D98EAA]">·</span>
                <span className="font-medium text-[#34313A]">{db.members.find((m) => m.id === p.memberId)?.fullName}</span>
                <span className="ml-2 text-[#6F6976]">({p.paymentMethod})</span>
              </div>
              <div className="font-mono tabular-nums">
                <strong className="text-[#2D6E4E]">{formatPkr(p.amountPkr)}</strong> · {p.paidAt}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Record Payment Modal */}
      {payingFine && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4">
          <form onSubmit={handlePaySubmit} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Record Fine Payment</h2>
              <button type="button" onClick={() => setPayingFine(null)} className="cursor-pointer"><X className="w-5 h-5 text-[#6F6976]" /></button>
            </div>
            <p className="text-xs text-[#6F6976]">
              Fine <strong className="font-mono text-[#8F4D57]">{payingFine.fineCode}</strong> · Remaining balance:{' '}
              <strong className="font-mono text-[#9E2A42]">{formatPkr(Math.max(0, payingFine.amountPkr - payingFine.paidAmountPkr))}</strong>
            </p>
            {err && <div className="px-3 py-2 rounded-lg bg-[#FDF2F4] text-xs text-[#9E2A42]">{err}</div>}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Amount (PKR)</label>
                <input type="number" step="0.01" min={1} required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5] font-mono" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Payment Method</label>
                <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]">
                  {(['Cash', 'Card', 'Bank Transfer', 'Online'] as PaymentMethod[]).map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Reference Note (Optional)</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Receipt reference or bank slip" className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayingFine(null)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="rose-gradient-btn px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer">Confirm Payment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
