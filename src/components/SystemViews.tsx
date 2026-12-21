import React, { useState } from 'react';
import { Copy, Check, RotateCcw } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { FLASK_CONFIG_SNIPPET, POSTGRES_SETUP_COMMANDS, SQLALCHEMY_TABLES } from '../data/schemaDocs';

export const StaffView: React.FC = () => {
  const { db, currentUser, toggleUserActive } = useLibrary();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Staff Management</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">Role-based access accounts for Administrators, Librarians, and Members</p>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {db.users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#34313A]">{u.fullName}</div>
                  <div className="text-xs text-[#6F6976]">{u.email}</div>
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-[#8F4D57]">{u.role}</td>
                <td className="py-3 px-4 font-mono text-xs text-[#6F6976]">{u.phone}</td>
                <td className="py-3 px-4 text-xs font-semibold">
                  <span className={u.isActive ? 'text-[#2D6E4E]' : 'text-[#9E2A42]'}>{u.isActive ? 'Active' : 'Inactive'}</span>
                </td>
                <td className="py-3 px-4 text-right">
                  {u.id !== currentUser?.id && (
                    <button type="button" onClick={() => toggleUserActive(u.id)} className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer">
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {[
          { role: 'Admin', desc: 'Full unrestricted access to catalog, circulation, PKR finances, staff roles, settings, and audit logs.' },
          { role: 'Librarian', desc: 'Manages books, physical copies, members, borrowing, returns, reservations, fines, and reports.' },
          { role: 'Member', desc: 'Browses catalog, checks availability, places reservations, and reviews own borrowing history.' },
        ].map((r) => (
          <div key={r.role} className="bg-white rounded-2xl border border-[#F0DCE5] p-5">
            <h2 className="font-display text-lg font-semibold text-[#34313A]">{r.role}</h2>
            <p className="text-[#6F6976] mt-1 leading-relaxed">{r.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ActivityView: React.FC = () => {
  const { db } = useLibrary();
  const [filter, setFilter] = useState('');
  const logs = db.activityLogs.filter((l) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return l.action.toLowerCase().includes(q) || l.description.toLowerCase().includes(q) || l.actorName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Activity History</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">{logs.length} audit entries recorded</p>
        </div>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter logs..." className="px-3.5 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white max-w-xs w-full" />
      </div>
      <div className="bg-white rounded-2xl border border-[#F0DCE5] divide-y divide-[#F5E8EE]">
        {logs.map((l) => (
          <div key={l.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-[#34313A]">{l.action}</span>
              <span className="mx-2 text-[#D98EAA]">·</span>
              <span className="text-[#6F6976]">{l.actorName} ({l.actorRole})</span>
              <p className="text-[#524D59] mt-0.5">{l.description}</p>
            </div>
            <div className="font-mono text-[11px] text-[#85808A] shrink-0">
              {l.entityType}{l.entityId ? `:${l.entityId}` : ''} · {l.createdAt.slice(0, 10)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { db, updateSettings, resetDemoData } = useLibrary();
  const [form, setForm] = useState(db.settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Settings</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">Configure default circulation rules, PKR fine rates, and library parameters</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-4 text-xs">
        <div>
          <label className="block font-semibold mb-1">Library Name</label>
          <input value={form.libraryName} onChange={(e) => setForm({ ...form, libraryName: e.target.value })} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#F0DCE5]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Default Borrowing Period (Days)</label>
            <input type="number" min={1} max={90} value={form.defaultLoanDays} onChange={(e) => setForm({ ...form, defaultLoanDays: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F0DCE5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Overdue Fine Rate (Rs. / Day)</label>
            <input type="number" min={0} max={500} value={form.dailyFineRatePkr} onChange={(e) => setForm({ ...form, dailyFineRatePkr: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F0DCE5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Reservation Hold Window (Days)</label>
            <input type="number" min={1} max={14} value={form.reservationHoldDays} onChange={(e) => setForm({ ...form, reservationHoldDays: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F0DCE5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Max Renewals per Loan</label>
            <input type="number" min={0} max={5} value={form.maxRenewals} onChange={(e) => setForm({ ...form, maxRenewals: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-[#F0DCE5]" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0DCE5]">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#EAB8C4] text-[#9E2A42] font-semibold hover:bg-[#FDF2F4] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Sample Data
          </button>
          <button type="submit" className="rose-gradient-btn px-5 py-2.5 rounded-xl font-semibold cursor-pointer">
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
};

export const DatabaseModelsView: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Flask-SQLAlchemy &amp; PostgreSQL Models</h1>
        <p className="text-sm text-[#6F6976] mt-0.5">
          Full backend source files are saved under <span className="font-mono text-[#8F4D57]">rosewood_library/</span> — including <span className="font-mono">config.py</span>, <span className="font-mono">app/models.py</span>, <span className="font-mono">app/routes/auth.py</span>, <span className="font-mono">scripts/seed_database.py</span>, and <span className="font-mono">tests/test_models.py</span>.
        </p>
      </div>

      {/* Config + Setup Commands */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#F0DCE5] flex items-center justify-between">
            <span className="text-xs font-semibold font-mono text-[#8F4D57]">rosewood_library/config.py</span>
            <button type="button" onClick={() => copy('cfg', FLASK_CONFIG_SNIPPET)} className="inline-flex items-center gap-1 text-xs font-medium text-[#6F6976] hover:text-[#8F4D57] cursor-pointer">
              {copiedKey === 'cfg' ? <Check className="w-3.5 h-3.5 text-[#2D6E4E]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'cfg' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono bg-[#24181E] text-[#FCEAF1] overflow-x-auto leading-relaxed">
            {FLASK_CONFIG_SNIPPET}
          </pre>
        </div>

        <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#F0DCE5] flex items-center justify-between">
            <span className="text-xs font-semibold font-mono text-[#8F4D57]">PostgreSQL Setup Commands</span>
            <button type="button" onClick={() => copy('setup', POSTGRES_SETUP_COMMANDS)} className="inline-flex items-center gap-1 text-xs font-medium text-[#6F6976] hover:text-[#8F4D57] cursor-pointer">
              {copiedKey === 'setup' ? <Check className="w-3.5 h-3.5 text-[#2D6E4E]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'setup' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono bg-[#24181E] text-[#FCEAF1] overflow-x-auto leading-relaxed">
            {POSTGRES_SETUP_COMMANDS}
          </pre>
        </div>
      </div>

      {/* Normalized Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SQLALCHEMY_TABLES.map((t) => (
          <div key={t.table} className="bg-white rounded-2xl border border-[#F0DCE5] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#34313A]">{t.model}</h2>
              <span className="font-mono text-xs text-[#8F4D57]">{t.table}</span>
            </div>
            <p className="text-xs text-[#6F6976]">{t.summary}</p>
            <div className="border border-[#F5E8EE] rounded-xl overflow-hidden text-[11px]">
              <table className="w-full">
                <tbody className="divide-y divide-[#F5E8EE]">
                  {t.columns.map((col) => (
                    <tr key={col.name}>
                      <td className="py-1.5 px-2.5 font-mono text-[#34313A]">{col.name}</td>
                      <td className="py-1.5 px-2.5 font-mono text-[#8F4D57]">{col.type}</td>
                      <td className="py-1.5 px-2.5 text-[#6F6976]">{col.constraints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] text-[#524D59] space-y-0.5">
              {t.relationships.map((rel) => (
                <div key={rel} className="font-mono">• {rel}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
