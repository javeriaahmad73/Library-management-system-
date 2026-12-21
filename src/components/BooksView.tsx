import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Plus,
  X,
  BookOpen,
  Edit3,
  Archive,
  Trash2,
  ChevronLeft,
  ChevronRight,
  BookmarkCheck,
} from 'lucide-react';
import { useLibrary, type BookInput } from '../context/LibraryContext';
import { IMAGE_ASSETS } from '../data/seedData';
import type { Book, CopyStatus } from '../types/library';

const PAGE_SIZE = 12;

export const BooksView: React.FC = () => {
  const {
    db,
    currentUser,
    getBookCounts,
    globalSearchFocusBookId,
    setGlobalSearchFocusBookId,
    addBook,
    updateBook,
    toggleArchiveBook,
    deleteBook,
    addCopiesToBook,
    updateCopyStatus,
    createReservation,
  } = useLibrary();

  const isMember = currentUser?.role === 'Member';
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [availFilter, setAvailFilter] = useState<'all' | 'available' | 'low' | 'unavailable'>('all');
  const [sortBy, setSortBy] = useState<'title-asc' | 'title-desc' | 'newest' | 'year-desc'>('title-asc');
  const [page, setPage] = useState(1);

  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [copyAddCount, setCopyAddCount] = useState(1);

  const [form, setForm] = useState<BookInput>({
    title: '',
    isbn: '',
    isDemoIsbn: false,
    authorIds: [db.authors[0]?.id ?? 1],
    categoryId: db.categories[0]?.id ?? 1,
    publisherId: db.publishers[0]?.id ?? 1,
    publicationYear: 2024,
    language: 'English',
    description: '',
    pageCount: 280,
    edition: 'Standard Edition',
    coverImageUrl: IMAGE_ASSETS.coverClassics,
    shelfNumber: 'S-01',
    sectionLocation: 'Zone A',
    initialCopies: 4,
  });

  useEffect(() => {
    if (globalSearchFocusBookId) {
      setSelectedBookId(globalSearchFocusBookId);
      setGlobalSearchFocusBookId(null);
    }
  }, [globalSearchFocusBookId, setGlobalSearchFocusBookId]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = db.books.filter((book) => {
      if (categoryFilter !== 'all' && String(book.categoryId) !== categoryFilter) return false;
      if (yearFilter !== 'all') {
        if (yearFilter === 'classic' && book.publicationYear >= 1950) return false;
        if (yearFilter === 'modern' && (book.publicationYear < 1950 || book.publicationYear >= 2000)) return false;
        if (yearFilter === 'recent' && book.publicationYear < 2000) return false;
      }
      const counts = getBookCounts(book.id);
      if (availFilter === 'available' && counts.available === 0) return false;
      if (availFilter === 'low' && (counts.available === 0 || counts.available > 2)) return false;
      if (availFilter === 'unavailable' && counts.available > 0) return false;
      if (!q) return true;
      const authorNames = book.authorIds
        .map((id) => db.authors.find((a) => a.id === id)?.fullName ?? '')
        .join(' ')
        .toLowerCase();
      return (
        book.title.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.bookCode.toLowerCase().includes(q) ||
        authorNames.includes(q)
      );
    });

    result.sort((a, b) => {
      if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
      if (sortBy === 'title-desc') return b.title.localeCompare(a.title);
      if (sortBy === 'year-desc') return b.publicationYear - a.publicationYear;
      return b.dateAdded.localeCompare(a.dateAdded);
    });

    return result;
  }, [availFilter, categoryFilter, db.authors, db.books, getBookCounts, query, sortBy, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredBooks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedBook = selectedBookId ? db.books.find((b) => b.id === selectedBookId) ?? null : null;
  const selectedCopies = selectedBook ? db.copies.filter((c) => c.bookId === selectedBook.id) : [];
  const selectedHistory = selectedBook
    ? db.borrows.filter((b) => b.bookId === selectedBook.id).slice(0, 8)
    : [];

  const openAddModal = () => {
    setEditingBook(null);
    setFormError(null);
    setForm({
      title: '',
      isbn: '',
      isDemoIsbn: false,
      authorIds: [db.authors[0]?.id ?? 1],
      categoryId: db.categories[0]?.id ?? 1,
      publisherId: db.publishers[0]?.id ?? 1,
      publicationYear: 2024,
      language: 'English',
      description: '',
      pageCount: 280,
      edition: 'Standard Edition',
      coverImageUrl: IMAGE_ASSETS.coverClassics,
      shelfNumber: 'S-01',
      sectionLocation: 'Zone A',
      initialCopies: 4,
    });
    setModalOpen(true);
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setFormError(null);
    setForm({
      title: book.title,
      isbn: book.isbn,
      isDemoIsbn: book.isDemoIsbn,
      authorIds: book.authorIds,
      categoryId: book.categoryId,
      publisherId: book.publisherId,
      publicationYear: book.publicationYear,
      language: book.language,
      description: book.description,
      pageCount: book.pageCount,
      edition: book.edition,
      coverImageUrl: book.coverImageUrl,
      shelfNumber: book.shelfNumber,
      sectionLocation: book.sectionLocation,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = editingBook
      ? updateBook(editingBook.id, form)
      : addBook(form);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save book.');
      return;
    }
    setModalOpen(false);
  };

  const authorNamesFor = (book: Book) =>
    book.authorIds.map((id) => db.authors.find((a) => a.id === id)?.fullName ?? 'Unknown').join(', ');

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setYearFilter('all');
    setAvailFilter('all');
    setSortBy('title-asc');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#34313A]">Books Collection</h1>
          <p className="text-sm text-[#6F6976] mt-0.5 tabular-nums">
            Showing {filteredBooks.length} of {db.books.length} titles · {db.copies.length} individually barcoded copies
          </p>
        </div>
        {!isMember && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 rose-gradient-btn px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add New Book
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-[#F0DCE5] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search by title, author, ISBN, or Book ID..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white text-[#34313A]"
            >
              <option value="all">All Categories</option>
              {db.categories.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </select>
            <select
              aria-label="Filter by publication era"
              value={yearFilter}
              onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white text-[#34313A]"
            >
              <option value="all">All Years</option>
              <option value="classic">Before 1950</option>
              <option value="modern">1950 – 1999</option>
              <option value="recent">2000 &amp; Newer</option>
            </select>
            <select
              aria-label="Filter by availability"
              value={availFilter}
              onChange={(e) => { setAvailFilter(e.target.value as typeof availFilter); setPage(1); }}
              className="px-3 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white text-[#34313A]"
            >
              <option value="all">Any Availability</option>
              <option value="available">Available</option>
              <option value="low">Low Stock (1–2)</option>
              <option value="unavailable">Unavailable</option>
            </select>
            <select
              aria-label="Sort books"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 text-xs rounded-xl border border-[#F0DCE5] bg-white text-[#34313A]"
            >
              <option value="title-asc">Title (A–Z)</option>
              <option value="title-desc">Title (Z–A)</option>
              <option value="year-desc">Publication Year</option>
              <option value="newest">Newest Additions</option>
            </select>
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-2 text-xs font-medium text-[#8F4D57] hover:bg-[#FCEAF1] rounded-xl cursor-pointer"
            >
              Clear
            </button>
            <div className="flex items-center p-1 bg-[#FCEAF1] rounded-xl">
              <button
                type="button"
                aria-label="Card grid view"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976]'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'table' ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976]'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#F0DCE5] p-12 text-center">
          <BookOpen className="w-8 h-8 text-[#D98EAA] mx-auto mb-3" />
          <h2 className="font-display text-lg font-semibold text-[#34313A]">No books match your filters</h2>
          <p className="text-sm text-[#6F6976] mt-1">Try adjusting your search query or clearing active filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 px-4 py-2 rounded-xl border border-[#D98EAA] text-xs font-semibold text-[#8F4D57] hover:bg-[#FCEAF1] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {pageItems.map((book) => {
            const counts = getBookCounts(book.id);
            const cat = db.categories.find((c) => c.id === book.categoryId)?.name ?? 'General';
            return (
              <article
                key={book.id}
                className="bg-white rounded-2xl border border-[#F0DCE5] overflow-hidden flex flex-col hover:border-[#D98EAA] transition-colors"
              >
                <div className="aspect-[4/3] w-full bg-[#FCEAF1] overflow-hidden relative">
                  <img
                    src={book.coverImageUrl}
                    alt={`${book.title} hardcover edition`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {book.isArchived && (
                    <div className="absolute inset-0 bg-[#24181E]/55 flex items-center justify-center text-white text-xs font-semibold">
                      Archived
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-[11px] text-[#8F4D57] font-medium truncate">
                    {cat} · {book.publicationYear}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#34313A] mt-1 line-clamp-1">
                    {book.title}
                  </h3>
                  <p className="text-xs text-[#6F6976] truncate">{authorNamesFor(book)}</p>

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#F5E8EE] text-xs">
                    <span className={`font-mono tabular-nums font-medium ${counts.available === 0 ? 'text-[#9E2A42]' : 'text-[#2D6E4E]'}`}>
                      {counts.available}/{counts.total} available
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedBookId(book.id)}
                      className="font-semibold text-[#8F4D57] hover:underline cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-xs text-[#6F6976]">
              <tr>
                <th className="py-3 px-4 font-semibold">Code / Title</th>
                <th className="py-3 px-4 font-semibold">Author</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">ISBN</th>
                <th className="py-3 px-4 font-semibold text-right">Copies</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E8EE]">
              {pageItems.map((book) => {
                const counts = getBookCounts(book.id);
                const cat = db.categories.find((c) => c.id === book.categoryId)?.name ?? 'General';
                return (
                  <tr key={book.id} className="hover:bg-[#FFF9FB]">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#34313A]">{book.title}</div>
                      <div className="text-[11px] font-mono text-[#85808A]">{book.bookCode} · {book.shelfNumber}</div>
                    </td>
                    <td className="py-3 px-4 text-[#524D59]">{authorNamesFor(book)}</td>
                    <td className="py-3 px-4 text-[#6F6976]">{cat}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#6F6976]">
                      {book.isbn}
                      {book.isDemoIsbn && <span className="ml-1 text-[10px] text-[#8F4D57]">(demo)</span>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      <span className={counts.available === 0 ? 'text-[#9E2A42] font-semibold' : 'text-[#2D6E4E] font-semibold'}>
                        {counts.available}
                      </span>
                      <span className="text-[#85808A]"> / {counts.total}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBookId(book.id)}
                        className="text-xs font-semibold text-[#8F4D57] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#6F6976] pt-2">
          <span className="tabular-nums">Page {safePage} of {totalPages}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#F0DCE5] bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#F0DCE5] bg-white disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Book Detail Modal */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#F0DCE5] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b border-[#F0DCE5] flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#8F4D57]">{selectedBook.bookCode} · {selectedBook.isbn}{selectedBook.isDemoIsbn ? ' (demo ID)' : ''}</div>
                <h2 className="font-display text-2xl font-semibold text-[#34313A] mt-1">{selectedBook.title}</h2>
                <p className="text-sm text-[#6F6976]">{authorNamesFor(selectedBook)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookId(null)}
                aria-label="Close book details"
                className="p-2 rounded-xl hover:bg-[#FCEAF1] text-[#6F6976] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-4 rounded-2xl overflow-hidden border border-[#F0DCE5] bg-[#FCEAF1] aspect-[3/4]">
                  <img
                    src={selectedBook.coverImageUrl}
                    alt={selectedBook.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-8 space-y-4">
                  <p className="text-sm text-[#524D59] leading-relaxed">{selectedBook.description}</p>
                  <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-[#F5E8EE]">
                    <div><span className="text-[#85808A]">Category</span><div className="font-semibold mt-0.5">{db.categories.find((c) => c.id === selectedBook.categoryId)?.name}</div></div>
                    <div><span className="text-[#85808A]">Publisher</span><div className="font-semibold mt-0.5">{db.publishers.find((p) => p.id === selectedBook.publisherId)?.name}</div></div>
                    <div><span className="text-[#85808A]">Year / Edition</span><div className="font-semibold mt-0.5 tabular-nums">{selectedBook.publicationYear} · {selectedBook.edition}</div></div>
                    <div><span className="text-[#85808A]">Pages / Language</span><div className="font-semibold mt-0.5 tabular-nums">{selectedBook.pageCount} pages · {selectedBook.language}</div></div>
                    <div><span className="text-[#85808A]">Shelf Location</span><div className="font-semibold mt-0.5">{selectedBook.sectionLocation} · {selectedBook.shelfNumber}</div></div>
                    <div><span className="text-[#85808A]">Date Added</span><div className="font-mono mt-0.5">{selectedBook.dateAdded}</div></div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {!isMember ? (
                      <>
                        <button
                          type="button"
                          onClick={() => { openEditModal(selectedBook); setSelectedBookId(null); }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F0DCE5] hover:bg-[#FCEAF1] text-xs font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#B76E79]" /> Edit Book
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleArchiveBook(selectedBook.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F0DCE5] hover:bg-[#FCEAF1] text-xs font-semibold cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5 text-[#85808A]" /> {selectedBook.isArchived ? 'Restore' : 'Archive'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteBook(selectedBook.id);
                            if (res.ok) setSelectedBookId(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAB8C4] text-[#9E2A42] hover:bg-[#FDF2F4] text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (currentUser?.memberId) createReservation(currentUser.memberId, selectedBook.id, 'Requested from catalog');
                        }}
                        className="inline-flex items-center gap-1.5 rose-gradient-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <BookmarkCheck className="w-3.5 h-3.5" /> Reserve Title
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Physical Copies Table */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-base font-semibold text-[#34313A]">Physical Copies ({selectedCopies.length})</h3>
                  {!isMember && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={copyAddCount}
                        onChange={(e) => setCopyAddCount(Math.max(1, Number(e.target.value)))}
                        className="w-16 px-2 py-1 text-xs font-mono border border-[#F0DCE5] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => addCopiesToBook(selectedBook.id, copyAddCount)}
                        className="px-3 py-1.5 rounded-lg bg-[#FCEAF1] text-[#8F4D57] text-xs font-semibold hover:bg-[#F4C6D7] cursor-pointer"
                      >
                        + Add Copies
                      </button>
                    </div>
                  )}
                </div>
                <div className="border border-[#F0DCE5] rounded-xl overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-[#6F6976]">
                      <tr>
                        <th className="py-2 px-3">Barcode</th>
                        <th className="py-2 px-3">Condition</th>
                        <th className="py-2 px-3">Location</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5E8EE]">
                      {selectedCopies.map((copy) => (
                        <tr key={copy.id}>
                          <td className="py-2 px-3 font-mono text-[#34313A]">{copy.barcode}</td>
                          <td className="py-2 px-3 text-[#6F6976]">{copy.condition}</td>
                          <td className="py-2 px-3 text-[#6F6976]">{copy.shelfLocation}</td>
                          <td className="py-2 px-3">
                            {!isMember && copy.status !== 'Borrowed' ? (
                              <select
                                value={copy.status}
                                onChange={(e) => updateCopyStatus(copy.id, e.target.value as CopyStatus)}
                                className="px-2 py-1 rounded-lg border border-[#F0DCE5] bg-white text-xs"
                              >
                                {(['Available', 'Reserved', 'Damaged', 'Lost'] as CopyStatus[]).map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="font-semibold text-[#524D59]">{copy.status}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Borrowing History */}
              {selectedHistory.length > 0 && (
                <div>
                  <h3 className="font-display text-base font-semibold text-[#34313A] mb-2">Borrowing History</h3>
                  <div className="divide-y divide-[#F5E8EE] border border-[#F0DCE5] rounded-xl overflow-hidden text-xs">
                    {selectedHistory.map((h) => (
                      <div key={h.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-[#8F4D57]">{h.transactionCode}</span>
                          <span className="mx-2 text-[#D98EAA]">·</span>
                          <span className="text-[#34313A]">{db.members.find((m) => m.id === h.memberId)?.fullName ?? 'Member'}</span>
                        </div>
                        <div className="text-[#6F6976] tabular-nums">
                          {h.borrowDate} → {h.returnDate ?? `Due ${h.dueDate}`} · <strong>{h.status}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#24181E]/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#F0DCE5] max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#34313A]">
                {editingBook ? 'Edit Book Metadata' : 'Add New Book'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-[#FCEAF1] cursor-pointer">
                <X className="w-5 h-5 text-[#6F6976]" />
              </button>
            </div>

            {formError && <div className="px-3.5 py-2.5 rounded-xl bg-[#FDF2F4] text-[#9E2A42] text-xs">{formError}</div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Book Title</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Unique ISBN</label>
                <input required value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} placeholder="978-0-..." className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5] font-mono" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Author</label>
                <select value={form.authorIds[0]} onChange={(e) => setForm({ ...form, authorIds: [Number(e.target.value)] })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]">
                  {db.authors.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]">
                  {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Publisher</label>
                <select value={form.publisherId} onChange={(e) => setForm({ ...form, publisherId: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]">
                  {db.publishers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Publication Year</label>
                <input type="number" min={1400} max={2100} value={form.publicationYear} onChange={(e) => setForm({ ...form, publicationYear: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pages</label>
                <input type="number" min={1} value={form.pageCount} onChange={(e) => setForm({ ...form, pageCount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Shelf / Section</label>
                <div className="flex gap-2">
                  <input value={form.sectionLocation} onChange={(e) => setForm({ ...form, sectionLocation: e.target.value })} placeholder="Zone A" className="w-1/2 px-3 py-2 rounded-xl border border-[#F0DCE5]" />
                  <input value={form.shelfNumber} onChange={(e) => setForm({ ...form, shelfNumber: e.target.value })} placeholder="S-01" className="w-1/2 px-3 py-2 rounded-xl border border-[#F0DCE5]" />
                </div>
              </div>
              {!editingBook && (
                <div>
                  <label className="block font-semibold mb-1">Initial Physical Copies</label>
                  <input type="number" min={1} max={50} value={form.initialCopies ?? 4} onChange={(e) => setForm({ ...form, initialCopies: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Cover Style</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Classics', url: IMAGE_ASSETS.coverClassics },
                    { label: 'Fantasy', url: IMAGE_ASSETS.coverFantasy },
                    { label: 'Mystery', url: IMAGE_ASSETS.coverMystery },
                    { label: 'Science', url: IMAGE_ASSETS.coverScience },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setForm({ ...form, coverImageUrl: opt.url })}
                      className={`p-1 rounded-xl border text-center cursor-pointer ${form.coverImageUrl === opt.url ? 'border-[#B76E79] bg-[#FCEAF1]' : 'border-[#F0DCE5]'}`}
                    >
                      <img src={opt.url} alt={opt.label} referrerPolicy="no-referrer" className="w-full h-14 object-cover rounded-lg mb-1" />
                      <span className="text-[11px]">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#F0DCE5]" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#F0DCE5]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#F0DCE5] text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="rose-gradient-btn px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer">
                {editingBook ? 'Save Changes' : 'Create Book'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
