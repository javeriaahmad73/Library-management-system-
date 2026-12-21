import React, { useState } from 'react';
import { Plus, Trash2, Edit3, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { Author, Category, Publisher } from '../types/library';

export const CategoriesView: React.FC = () => {
  const { db, currentUser, addCategory, updateCategory, deleteCategory } = useLibrary();
  const isMember = currentUser?.role === 'Member';
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [shelfZone, setShelfZone] = useState('Zone A');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null); setName(''); setShelfZone('Zone A'); setDescription(''); setErr(null); setOpen(true);
  };
  const openEdit = (cat: Category) => {
    setEditing(cat); setName(cat.name); setShelfZone(cat.shelfZone); setDescription(cat.description); setErr(null); setOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = editing ? updateCategory(editing.id, { name, shelfZone, description }) : addCategory({ name, shelfZone, description });
    if (!res.ok) { setErr(res.error ?? 'Error'); return; }
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Categories</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">{db.categories.length} literary classifications across library zones</p>
        </div>
        {!isMember && (
          <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.categories.map((cat) => {
          const count = db.books.filter((b) => b.categoryId === cat.id).length;
          return (
            <div key={cat.id} className="bg-white rounded-2xl border border-[#F0DCE5] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#8F4D57] mb-1">
                  <span>{cat.shelfZone}</span>
                  <span className="font-mono tabular-nums">{count} titles</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#34313A]">{cat.name}</h2>
                <p className="text-xs text-[#6F6976] mt-1.5 leading-relaxed">{cat.description}</p>
              </div>
              {!isMember && (
                <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-[#F5E8EE]">
                  <button type="button" onClick={() => openEdit(cat)} className="text-xs font-medium text-[#524D59] hover:text-[#8F4D57] inline-flex items-center gap-1 cursor-pointer">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => deleteCategory(cat.id)} className="text-xs font-medium text-[#9E2A42] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{editing ? 'Edit Category' : 'Add Category'}</h2>
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer"><X className="w-5 h-5 text-[#6F6976]" /></button>
            </div>
            {err && <div className="text-xs text-[#9E2A42] bg-[#FDF2F4] px-3 py-2 rounded-lg">{err}</div>}
            <div className="space-y-3 text-xs">
              <div><label className="block font-semibold mb-1">Name</label><input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Shelf Zone</label><input required value={shelfZone} onChange={(e) => setShelfZone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Description</label><textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AuthorsView: React.FC = () => {
  const { db, currentUser, addAuthor, updateAuthor, deleteAuthor } = useLibrary();
  const isMember = currentUser?.role === 'Member';
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Author | null>(null);
  const [form, setForm] = useState({ fullName: '', nationality: '', birthYear: '', biography: '' });

  const filtered = db.authors.filter((a) => a.fullName.toLowerCase().includes(search.toLowerCase()));

  const openNew = () => {
    setEditing(null); setForm({ fullName: '', nationality: '', birthYear: '', biography: '' }); setOpen(true);
  };
  const openEdit = (a: Author) => {
    setEditing(a);
    setForm({ fullName: a.fullName, nationality: a.nationality, birthYear: a.birthYear ? String(a.birthYear) : '', biography: a.biography });
    setOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { fullName: form.fullName, nationality: form.nationality || 'International', birthYear: form.birthYear ? Number(form.birthYear) : null, biography: form.biography };
    if (editing) updateAuthor(editing.id, payload);
    else addAuthor(payload);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Authors</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">{db.authors.length} authors linked via many-to-many book_authors</p>
        </div>
        <div className="flex items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter authors..." className="px-3.5 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white" />
          {!isMember && (
            <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
              <Plus className="w-4 h-4" /> Add Author
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
            <tr>
              <th className="py-3 px-4">Author Name</th>
              <th className="py-3 px-4">Nationality</th>
              <th className="py-3 px-4">Associated Titles</th>
              {!isMember && <th className="py-3 px-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5E8EE]">
            {filtered.map((a) => {
              const titles = db.books.filter((b) => b.authorIds.includes(a.id)).map((b) => b.title);
              return (
                <tr key={a.id} className="hover:bg-[#FFF9FB]">
                  <td className="py-3 px-4 font-medium text-[#34313A]">{a.fullName}</td>
                  <td className="py-3 px-4 text-xs text-[#6F6976]">{a.nationality}{a.birthYear ? ` · b. ${a.birthYear}` : ''}</td>
                  <td className="py-3 px-4 text-xs text-[#524D59]">{titles.join(', ') || 'None'}</td>
                  {!isMember && (
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button type="button" onClick={() => openEdit(a)} className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer">Edit</button>
                      <button type="button" onClick={() => deleteAuthor(a.id)} className="text-xs font-semibold text-[#9E2A42] hover:underline cursor-pointer">Delete</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{editing ? 'Edit Author' : 'Add Author'}</h2>
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer"><X className="w-5 h-5 text-[#6F6976]" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div><label className="block font-semibold mb-1">Full Name</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-semibold mb-1">Nationality</label><input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
                <div><label className="block font-semibold mb-1">Birth Year</label><input type="number" value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              </div>
              <div><label className="block font-semibold mb-1">Biography</label><textarea rows={3} value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const PublishersView: React.FC = () => {
  const { db, currentUser, addPublisher, updatePublisher, deletePublisher } = useLibrary();
  const isMember = currentUser?.role === 'Member';
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Publisher | null>(null);
  const [form, setForm] = useState({ name: '', country: '', contactEmail: '', phone: '', website: '' });

  const openNew = () => {
    setEditing(null); setForm({ name: '', country: '', contactEmail: '', phone: '', website: '' }); setOpen(true);
  };
  const openEdit = (p: Publisher) => {
    setEditing(p); setForm({ name: p.name, country: p.country, contactEmail: p.contactEmail, phone: p.phone, website: p.website }); setOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updatePublisher(editing.id, form);
    else addPublisher(form);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Publishers</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">{db.publishers.length} publishing houses connected to catalog editions</p>
        </div>
        {!isMember && (
          <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> Add Publisher
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {db.publishers.map((p) => {
          const count = db.books.filter((b) => b.publisherId === p.id).length;
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-[#F0DCE5] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#8F4D57] mb-1">
                  <span>{p.country}</span>
                  <span className="font-mono tabular-nums">{count} titles</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#34313A]">{p.name}</h2>
                <div className="text-xs text-[#6F6976] mt-2 space-y-1">
                  <div>{p.contactEmail}</div>
                  <div className="font-mono">{p.phone}</div>
                </div>
              </div>
              {!isMember && (
                <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-[#F5E8EE]">
                  <button type="button" onClick={() => openEdit(p)} className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer">Edit</button>
                  <button type="button" onClick={() => deletePublisher(p.id)} className="text-xs font-semibold text-[#9E2A42] hover:underline cursor-pointer">Delete</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{editing ? 'Edit Publisher' : 'Add Publisher'}</h2>
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer"><X className="w-5 h-5 text-[#6F6976]" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div><label className="block font-semibold mb-1">Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Country</label><input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Contact Email</label><input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
              <div><label className="block font-semibold mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" /></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
