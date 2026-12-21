import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { formatPkr, useLibrary } from '../context/LibraryContext';
import type { Member, MembershipType } from '../types/library';

export const MembersView: React.FC = () => {
  const { db, getMemberStats, addMember, updateMember, setMemberStatus } = useLibrary();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MembershipType>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    membershipType: 'Regular' as MembershipType,
    borrowingLimit: 5,
    expiryDate: '2027-12-21',
    status: 'Active' as Member['status'],
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.members.filter((m) => {
      if (typeFilter !== 'all' && m.membershipType !== typeFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [db.members, query, typeFilter]);

  const selectedMember = selectedMemberId ? db.members.find((m) => m.id === selectedMemberId) ?? null : null;
  const memberLoans = selectedMember ? db.borrows.filter((b) => b.memberId === selectedMember.id) : [];
  const memberFines = selectedMember ? db.fines.filter((f) => f.memberId === selectedMember.id) : [];
  const memberRes = selectedMember ? db.reservations.filter((r) => r.memberId === selectedMember.id) : [];

  const openNew = () => {
    setEditing(null);
    setErr(null);
    setForm({ fullName: '', email: '', phone: '', address: '', membershipType: 'Regular', borrowingLimit: 5, expiryDate: '2027-12-21', status: 'Active' });
    setModalOpen(true);
  };

  const openEdit = (m: Member) => {
    setEditing(m);
    setErr(null);
    setForm({
      fullName: m.fullName,
      email: m.email,
      phone: m.phone,
      address: m.address,
      membershipType: m.membershipType,
      borrowingLimit: m.borrowingLimit,
      expiryDate: m.expiryDate,
      status: m.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = editing ? updateMember(editing.id, form) : addMember(form);
    if (!res.ok) {
      setErr(res.error ?? 'Could not save member.');
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Members</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">
            {db.members.length} registered patrons · {db.members.filter((m) => m.status === 'Active').length} active accounts
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer">
          <Plus className="w-4 h-4" /> Register Member
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by member name, ID, or email..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#FCEAF1] rounded-xl overflow-x-auto">
          {(['all', 'Student', 'Regular', 'Premium', 'Faculty'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                typeFilter === t ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976]'
              }`}
            >
              {t === 'all' ? 'All Tiers' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Tier</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Active Loans</th>
              <th className="py-3 px-4 text-right">Fines Due</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {filtered.map((m) => {
              const stats = getMemberStats(m.id);
              return (
                <tr key={m.id} className="hover:bg-[#FFF9FB]">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#34313A]">{m.fullName}</div>
                    <div className="text-[11px] font-mono text-[#85808A]">{m.memberCode} · {m.email}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#524D59]">{m.membershipType} (max {m.borrowingLimit})</td>
                  <td className="py-3 px-4 text-xs">
                    <span className={m.status === 'Active' ? 'text-[#2D6E4E] font-semibold' : 'text-[#9E2A42] font-semibold'}>
                      {m.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{stats.activeLoans} / {m.borrowingLimit}</td>
                  <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums ${stats.outstandingFinePkr > 0 ? 'text-[#9E2A42] font-semibold' : 'text-[#6F6976]'}`}>
                    {formatPkr(stats.outstandingFinePkr)}
                  </td>
                  <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                    <button type="button" onClick={() => setSelectedMemberId(m.id)} className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer">
                      Profile
                    </button>
                    <button type="button" onClick={() => openEdit(m)} className="text-xs font-medium text-[#524D59] hover:underline cursor-pointer">
                      Edit
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Member Profile Modal */}
      {selectedMember && (() => {
        const stats = getMemberStats(selectedMember.id);
        return (
          <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl border border-[#F0DCE5] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-[#F0DCE5] pb-4">
                <div>
                  <div className="text-xs font-mono text-[#8F4D57]">{selectedMember.memberCode} · {selectedMember.membershipType}</div>
                  <h2 className="font-display text-2xl font-semibold text-[#34313A] mt-0.5">{selectedMember.fullName}</h2>
                  <p className="text-xs text-[#6F6976] mt-0.5">{selectedMember.email} · {selectedMember.phone}</p>
                  <p className="text-xs text-[#85808A] mt-0.5">{selectedMember.address}</p>
                </div>
                <button type="button" onClick={() => setSelectedMemberId(null)} className="p-1.5 rounded-lg hover:bg-[#FCEAF1] cursor-pointer">
                  <X className="w-5 h-5 text-[#6F6976]" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FFF5F9]"><span className="text-[#6F6976]">Active Loans</span><div className="font-mono text-lg font-semibold mt-1">{stats.activeLoans}/{selectedMember.borrowingLimit}</div></div>
                <div className="p-3 rounded-xl bg-[#FFF5F9]"><span className="text-[#6F6976]">Total Borrows</span><div className="font-mono text-lg font-semibold mt-1">{stats.totalLoans}</div></div>
                <div className="p-3 rounded-xl bg-[#FFF5F9]"><span className="text-[#6F6976]">Outstanding</span><div className="font-mono text-lg font-semibold text-[#9E2A42] mt-1">{formatPkr(stats.outstandingFinePkr)}</div></div>
                <div className="p-3 rounded-xl bg-[#FFF5F9]"><span className="text-[#6F6976]">Reservations</span><div className="font-mono text-lg font-semibold mt-1">{stats.activeReservations}</div></div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#6F6976]">Expires: <strong className="font-mono text-[#34313A]">{selectedMember.expiryDate}</strong> · Status: <strong>{selectedMember.status}</strong></span>
                <button
                  type="button"
                  onClick={() => setMemberStatus(selectedMember.id, selectedMember.status === 'Active' ? 'Inactive' : 'Active')}
                  className="px-3 py-1.5 rounded-lg border border-[#F0DCE5] hover:bg-[#FCEAF1] font-semibold text-[#8F4D57] cursor-pointer"
                >
                  {selectedMember.status === 'Active' ? 'Deactivate Account' : 'Activate Account'}
                </button>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold mb-2">Borrowing History ({memberLoans.length})</h3>
                {memberLoans.length === 0 ? (
                  <p className="text-xs text-[#6F6976]">No loans recorded for this member yet.</p>
                ) : (
                  <div className="divide-y divide-[#F5E8EE] border border-[#F0DCE5] rounded-xl text-xs">
                    {memberLoans.map((l) => (
                      <div key={l.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-[#34313A]">{db.books.find((b) => b.id === l.bookId)?.title}</div>
                          <div className="font-mono text-[11px] text-[#85808A]">{l.transactionCode} · Due {l.dueDate}</div>
                        </div>
                        <span className={l.status === 'Overdue' ? 'font-semibold text-[#9E2A42]' : 'font-medium text-[#524D59]'}>{l.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(memberFines.length > 0 || memberRes.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <h4 className="font-semibold mb-1.5">Fines ({memberFines.length})</h4>
                    {memberFines.map((f) => (
                      <div key={f.id} className="py-1.5 border-b border-[#F5E8EE] flex justify-between">
                        <span className="font-mono">{f.fineCode}</span>
                        <span>{formatPkr(f.amountPkr)} · {f.status}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1.5">Reservations ({memberRes.length})</h4>
                    {memberRes.map((r) => (
                      <div key={r.id} className="py-1.5 border-b border-[#F5E8EE] flex justify-between">
                        <span className="truncate pr-2">{db.books.find((b) => b.id === r.bookId)?.title}</span>
                        <span className="shrink-0">{r.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Register / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{editing ? 'Edit Member' : 'Register New Member'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-5 h-5 text-[#6F6976]" /></button>
            </div>
            {err && <div className="text-xs text-[#9E2A42] bg-[#FDF2F4] px-3 py-2 rounded-xl">{err}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Full Name</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Email</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Phone</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Address</label><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div>
                <label className="block font-semibold mb-1">Membership Type</label>
                <select
                  value={form.membershipType}
                  onChange={(e) => {
                    const t = e.target.value as MembershipType;
                    const limits = { Student: 4, Regular: 5, Premium: 8, Faculty: 12 };
                    setForm({ ...form, membershipType: t, borrowingLimit: limits[t] });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]"
                >
                  {(['Student', 'Regular', 'Premium', 'Faculty'] as MembershipType[]).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Borrowing Limit</label><input type="number" min={1} max={30} value={form.borrowingLimit} onChange={(e) => setForm({ ...form, borrowingLimit: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Expiry Date</label><input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div>
                <label className="block font-semibold mb-1">Account Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Member['status'] })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]">
                  {(['Active', 'Inactive', 'Expired', 'Suspended'] as Member['status'][]).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="rose-gradient-btn px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save Member</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
