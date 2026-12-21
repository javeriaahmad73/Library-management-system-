import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { buildSeedDatabase } from '../data/seedData';
import { auth, firebaseSignOut, signInWithGoogle } from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  ensureUserProfile,
  loadSettingsFromCloud,
  logActivityToCloud,
  syncBookToCloud,
  syncMemberToCloud,
  syncSettingsToCloud,
} from '../lib/firestoreSync';
import type {
  Author,
  Book,
  BookCopy,
  Category,
  CopyCondition,
  CopyStatus,
  LibraryDatabase,
  LibrarySettings,
  Member,
  MemberStatus,
  MembershipType,
  NavPage,
  PaymentMethod,
  Publisher,
  RoleName,
  UserAccount,
} from '../types/library';

const STORAGE_KEY = 'rosewood_library_db_v1';
const TODAY = '2026-12-21';

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T10:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00Z`).getTime();
  const e = new Date(`${endDate}T00:00:00Z`).getTime();
  return Math.round((e - s) / 86400000);
}

export function formatPkr(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface BookInput {
  isbn: string;
  isDemoIsbn?: boolean;
  title: string;
  authorIds: number[];
  categoryId: number;
  publisherId: number;
  publicationYear: number;
  language: string;
  description: string;
  pageCount: number;
  edition: string;
  coverImageUrl: string;
  shelfNumber: string;
  sectionLocation: string;
  initialCopies?: number;
}

export interface LibraryContextValue {
  db: LibraryDatabase;
  currentUser: UserAccount | null;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  globalSearchFocusBookId: number | null;
  setGlobalSearchFocusBookId: (id: number | null) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], text: string) => void;

  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginAsRole: (role: RoleName) => void;
  loginWithGoogleAccount: () => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (fullName: string, email: string, password: string, phone: string, address: string) => { ok: boolean; error?: string };
  logout: () => void;

  // Helpers
  getBookCounts: (bookId: number) => { total: number; available: number; borrowed: number; reserved: number; damaged: number; lost: number };
  getMemberStats: (memberId: number) => { activeLoans: number; totalLoans: number; outstandingFinePkr: number; paidFinePkr: number; activeReservations: number };
  today: string;

  // Catalog CRUD
  addBook: (input: BookInput) => { ok: boolean; error?: string };
  updateBook: (id: number, input: Omit<BookInput, 'initialCopies'>) => { ok: boolean; error?: string };
  toggleArchiveBook: (id: number) => void;
  deleteBook: (id: number) => { ok: boolean; error?: string };
  addCopiesToBook: (bookId: number, count: number, condition?: CopyCondition) => void;
  updateCopyStatus: (copyId: number, status: CopyStatus) => { ok: boolean; error?: string };

  // Categories / Authors / Publishers
  addCategory: (data: Omit<Category, 'id' | 'slug'>) => { ok: boolean; error?: string };
  updateCategory: (id: number, data: Omit<Category, 'id' | 'slug'>) => { ok: boolean; error?: string };
  deleteCategory: (id: number) => { ok: boolean; error?: string };

  addAuthor: (data: Omit<Author, 'id'>) => { ok: boolean; error?: string };
  updateAuthor: (id: number, data: Omit<Author, 'id'>) => void;
  deleteAuthor: (id: number) => { ok: boolean; error?: string };

  addPublisher: (data: Omit<Publisher, 'id'>) => { ok: boolean; error?: string };
  updatePublisher: (id: number, data: Omit<Publisher, 'id'>) => void;
  deletePublisher: (id: number) => { ok: boolean; error?: string };

  // Members
  addMember: (data: Omit<Member, 'id' | 'memberCode' | 'registrationDate'>) => { ok: boolean; error?: string };
  updateMember: (id: number, data: Partial<Omit<Member, 'id' | 'memberCode'>>) => { ok: boolean; error?: string };
  setMemberStatus: (id: number, status: MemberStatus) => void;

  // Circulation
  borrowBook: (memberId: number, bookCopyId: number, loanDays?: number, notes?: string) => { ok: boolean; error?: string; txCode?: string };
  returnBook: (borrowRecordId: number, returnDate?: string) => { ok: boolean; error?: string; fineAmount?: number; promotedMember?: string };
  createReservation: (memberId: number, bookId: number, notes?: string) => { ok: boolean; error?: string };
  updateReservationStatus: (reservationId: number, status: 'Cancelled' | 'Collected' | 'Expired') => void;

  // Fines & Payments
  recordPayment: (fineId: number, amountPkr: number, method: PaymentMethod, referenceNote?: string) => { ok: boolean; error?: string };
  waiveFine: (fineId: number) => void;

  // System
  markAllNotificationsRead: () => void;
  updateSettings: (settings: LibrarySettings) => void;
  toggleUserActive: (userId: number) => void;
  resetDemoData: () => void;
  exportCsv: (filename: string, headers: string[], rows: Array<Array<string | number>>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

const BORROW_LIMIT_MAP: Record<MembershipType, number> = {
  Student: 4,
  Regular: 5,
  Premium: 8,
  Faculty: 12,
};

const DEMO_CREDENTIALS: Record<string, string> = {
  'admin@rosewoodlibrary.org': 'RosewoodAdmin#2026',
  'librarian@rosewoodlibrary.org': 'RosewoodStaff#2026',
  'circulation@rosewoodlibrary.org': 'RosewoodStaff#2026',
  'member@rosewoodlibrary.org': 'RosewoodMember#2026',
};

function loadInitialDb(): LibraryDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LibraryDatabase;
      if (parsed && Array.isArray(parsed.books) && Array.isArray(parsed.copies) && parsed.settings) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse failure and fall back to fresh seed
  }
  return buildSeedDatabase();
}

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<LibraryDatabase>(loadInitialDb);
  // Show Login Page first so users immediately experience authentication
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [globalSearchFocusBookId, setGlobalSearchFocusBookId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [customPasswords, setCustomPasswords] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [db]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      const email = fbUser.email ?? '';
      const isAdminUser = email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && fbUser.emailVerified;
      const displayName = fbUser.displayName || email.split('@')[0] || 'Rosewood Reader';
      const mapped: UserAccount = {
        id: 900,
        fullName: displayName,
        email,
        role: isAdminUser ? 'Admin' : 'Member',
        phone: fbUser.phoneNumber || '—',
        avatarUrl: fbUser.photoURL || undefined,
        isActive: true,
        lastLoginAt: new Date().toISOString(),
        createdAt: TODAY,
      };
      setCurrentUser(mapped);
      setActivePage(isAdminUser ? 'dashboard' : 'books');
      try {
        await ensureUserProfile(displayName, email);
        const cloudSettings = await loadSettingsFromCloud();
        if (cloudSettings) {
          setDb((prev) => ({
            ...prev,
            settings: { ...prev.settings, ...cloudSettings },
          }));
        }
      } catch (err) {
        console.error('Firebase hydration warning:', err);
      }
    });
    return unsubscribe;
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const appendLog = useCallback(
    (state: LibraryDatabase, action: string, entityType: string, description: string, entityId?: string, actor?: UserAccount | null): LibraryDatabase['activityLogs'] => {
      const who = actor ?? currentUser;
      const nextId = state.activityLogs.reduce((m, l) => Math.max(m, l.id), 0) + 1;
      return [
        {
          id: nextId,
          actorName: who?.fullName ?? 'System',
          actorRole: who?.role ?? 'System',
          action,
          entityType,
          entityId,
          description,
          createdAt: new Date().toISOString(),
        },
        ...state.activityLogs,
      ].slice(0, 200);
    },
    [currentUser],
  );

  const appendNotif = useCallback(
    (state: LibraryDatabase, title: string, message: string, category: LibraryDatabase['notifications'][number]['category']) => [
      {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        message,
        category,
        createdAt: 'Just now',
        read: false,
      },
      ...state.notifications,
    ].slice(0, 25),
    [],
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !password) {
        return { ok: false, error: 'Please enter both your email address and password.' };
      }
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'Invalid email or password. Use a demo account below or register.' };
      }
      if (!user.isActive) {
        return { ok: false, error: 'This account has been deactivated by an administrator.' };
      }
      const expected = customPasswords[normalized] ?? DEMO_CREDENTIALS[normalized];
      if (!expected || password !== expected) {
        return { ok: false, error: 'Incorrect password. Please try again or use quick demo sign-in.' };
      }
      setCurrentUser(user);
      setActivePage(user.role === 'Member' ? 'books' : 'dashboard');
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: new Date().toISOString() } : u)),
        activityLogs: appendLog(prev, 'User Signed In', 'User', `${user.fullName} signed in as ${user.role}.`, String(user.id), user),
      }));
      notify('success', `Welcome back, ${user.fullName}.`);
      return { ok: true };
    },
    [appendLog, customPasswords, db.users, notify],
  );

  const loginAsRole = useCallback(
    (role: RoleName) => {
      const user = db.users.find((u) => u.role === role && u.isActive) ?? db.users[0];
      setCurrentUser(user);
      setActivePage(role === 'Member' ? 'books' : 'dashboard');
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: new Date().toISOString() } : u)),
        activityLogs: appendLog(prev, 'Demo Sign In', 'User', `${user.fullName} opened workspace (${user.role}).`, String(user.id), user),
      }));
      notify('success', `Signed in as ${user.fullName} (${user.role}).`);
    },
    [appendLog, db.users, notify],
  );

  const loginWithGoogleAccount = useCallback(async () => {
    try {
      const cred = await signInWithGoogle();
      const email = cred.user.email ?? '';
      const displayName = cred.user.displayName || email.split('@')[0] || 'Reader';
      void logActivityToCloud(displayName, 'Google Sign In', 'User', `${displayName} signed in with Google Auth.`);
      notify('success', `Signed in with Google as ${displayName}.`);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in was cancelled or blocked.';
      return { ok: false, error: msg };
    }
  }, [notify]);

  const registerAccount = useCallback(
    (fullName: string, email: string, password: string, phone: string, address: string) => {
      const normalized = email.trim().toLowerCase();
      if (!fullName.trim() || !normalized) {
        return { ok: false, error: 'Full name and email address are required.' };
      }
      if (password.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters long.' };
      }
      if (db.users.some((u) => u.email.toLowerCase() === normalized) || db.members.some((m) => m.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email address already exists.' };
      }
      const nextMemberId = db.members.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      const nextUserId = db.users.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      const newMember: Member = {
        id: nextMemberId,
        memberCode: `RW-MB-${String(nextMemberId).padStart(4, '0')}`,
        fullName: fullName.trim(),
        email: normalized,
        phone: phone.trim() || '+92 300 5550000',
        address: address.trim() || 'Rosewood Community Address',
        membershipType: 'Regular',
        borrowingLimit: BORROW_LIMIT_MAP.Regular,
        registrationDate: TODAY,
        expiryDate: addDays(TODAY, 365),
        status: 'Active',
      };
      const newUser: UserAccount = {
        id: nextUserId,
        fullName: fullName.trim(),
        email: normalized,
        role: 'Member',
        phone: newMember.phone,
        memberId: nextMemberId,
        isActive: true,
        lastLoginAt: new Date().toISOString(),
        createdAt: TODAY,
      };
      setCustomPasswords((prev) => ({ ...prev, [normalized]: password }));
      setDb((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
        users: [...prev.users, newUser],
        activityLogs: appendLog(prev, 'Member Registered', 'Member', `${fullName.trim()} registered as a Regular member.`, newMember.memberCode, newUser),
        notifications: appendNotif(prev, 'New Member Registered', `${fullName.trim()} joined Libra Management System.`, 'member'),
      }));
      setCurrentUser(newUser);
      setActivePage('books');
      notify('success', `Welcome to Libra Management System, ${fullName.trim()}!`);
      return { ok: true };
    },
    [appendLog, appendNotif, db.members, db.users, notify],
  );

  const logout = useCallback(() => {
    if (currentUser) {
      setDb((prev) => ({
        ...prev,
        activityLogs: appendLog(prev, 'User Signed Out', 'User', `${currentUser.fullName} signed out.`, String(currentUser.id), currentUser),
      }));
    }
    if (auth.currentUser) {
      void firebaseSignOut().catch(() => {});
    }
    setCurrentUser(null);
    notify('info', 'You have been signed out.');
  }, [appendLog, currentUser, notify]);

  const getBookCounts = useCallback(
    (bookId: number) => {
      const list = db.copies.filter((c) => c.bookId === bookId);
      return {
        total: list.length,
        available: list.filter((c) => c.status === 'Available').length,
        borrowed: list.filter((c) => c.status === 'Borrowed').length,
        reserved: list.filter((c) => c.status === 'Reserved').length,
        damaged: list.filter((c) => c.status === 'Damaged').length,
        lost: list.filter((c) => c.status === 'Lost').length,
      };
    },
    [db.copies],
  );

  const getMemberStats = useCallback(
    (memberId: number) => {
      const mBorrows = db.borrows.filter((b) => b.memberId === memberId);
      const mFines = db.fines.filter((f) => f.memberId === memberId);
      const activeLoans = mBorrows.filter((b) => b.status === 'Borrowed' || b.status === 'Overdue').length;
      const outstandingFinePkr = mFines
        .filter((f) => f.status === 'Unpaid' || f.status === 'Partial')
        .reduce((sum, f) => sum + Math.max(0, f.amountPkr - f.paidAmountPkr), 0);
      const paidFinePkr = mFines.reduce((sum, f) => sum + f.paidAmountPkr, 0);
      const activeReservations = db.reservations.filter(
        (r) => r.memberId === memberId && (r.status === 'Pending' || r.status === 'Available'),
      ).length;
      return { activeLoans, totalLoans: mBorrows.length, outstandingFinePkr, paidFinePkr, activeReservations };
    },
    [db.borrows, db.fines, db.reservations],
  );

  const addBook = useCallback(
    (input: BookInput) => {
      const isbnClean = input.isbn.trim();
      if (!input.title.trim() || !isbnClean) return { ok: false, error: 'Title and ISBN are required.' };
      if (db.books.some((b) => b.isbn.toLowerCase() === isbnClean.toLowerCase())) {
        return { ok: false, error: 'A book with this ISBN already exists in the catalog.' };
      }
      const id = db.books.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      const bookCode = `RW-BK-${String(id).padStart(4, '0')}`;
      const copyCount = Math.max(1, Math.min(50, input.initialCopies ?? 4));
      let copyId = db.copies.reduce((m, c) => Math.max(m, c.id), 0) + 1;

      const newBook: Book = {
        id,
        bookCode,
        isbn: isbnClean,
        isDemoIsbn: Boolean(input.isDemoIsbn),
        title: input.title.trim(),
        authorIds: input.authorIds.length ? input.authorIds : [db.authors[0]?.id ?? 1],
        categoryId: input.categoryId,
        publisherId: input.publisherId,
        publicationYear: input.publicationYear,
        language: input.language || 'English',
        description: input.description,
        pageCount: Math.max(1, input.pageCount),
        edition: input.edition || 'Standard Edition',
        coverImageUrl: input.coverImageUrl,
        shelfNumber: input.shelfNumber || 'S-01',
        sectionLocation: input.sectionLocation || 'Zone A',
        isArchived: false,
        dateAdded: TODAY,
      };
      const newCopies: BookCopy[] = Array.from({ length: copyCount }, (_, idx) => ({
        id: copyId++,
        bookId: id,
        barcode: `RW-CP-${String(id).padStart(4, '0')}-${String(idx + 1).padStart(2, '0')}`,
        copyNumber: idx + 1,
        status: 'Available',
        condition: 'New',
        shelfLocation: `${newBook.sectionLocation} / ${newBook.shelfNumber}`,
        acquiredDate: TODAY,
      }));

      setDb((prev) => ({
        ...prev,
        books: [newBook, ...prev.books],
        copies: [...prev.copies, ...newCopies],
        activityLogs: appendLog(prev, 'Book Added', 'Book', `Added '${newBook.title}' with ${copyCount} physical copies.`, bookCode),
      }));
      notify('success', `Added "${newBook.title}" with ${copyCount} physical copies.`);
      void syncBookToCloud(newBook).catch(() => {});
      void logActivityToCloud(currentUser?.fullName ?? 'Admin', 'Book Added', 'Book', `Added '${newBook.title}'.`, bookCode).catch(() => {});
      return { ok: true };
    },
    [appendLog, currentUser?.fullName, db.authors, db.books, db.copies, notify],
  );

  const updateBook = useCallback(
    (id: number, input: Omit<BookInput, 'initialCopies'>) => {
      const isbnClean = input.isbn.trim();
      if (db.books.some((b) => b.id !== id && b.isbn.toLowerCase() === isbnClean.toLowerCase())) {
        return { ok: false, error: 'Another book already uses this ISBN.' };
      }
      setDb((prev) => ({
        ...prev,
        books: prev.books.map((b) => (b.id === id ? { ...b, ...input, isbn: isbnClean } : b)),
        activityLogs: appendLog(prev, 'Book Updated', 'Book', `Updated catalog metadata for '${input.title}'.`, String(id)),
      }));
      const updated = db.books.find((b) => b.id === id);
      if (updated) {
        void syncBookToCloud({ ...updated, ...input, isbn: isbnClean }).catch(() => {});
      }
      notify('success', `Updated "${input.title}".`);
      return { ok: true };
    },
    [appendLog, db.books, notify],
  );

  const toggleArchiveBook = useCallback(
    (id: number) => {
      const target = db.books.find((b) => b.id === id);
      if (!target) return;
      const next = !target.isArchived;
      setDb((prev) => ({
        ...prev,
        books: prev.books.map((b) => (b.id === id ? { ...b, isArchived: next } : b)),
        activityLogs: appendLog(prev, next ? 'Book Archived' : 'Book Restored', 'Book', `${next ? 'Archived' : 'Restored'} '${target.title}'.`, target.bookCode),
      }));
      notify('info', `${target.title} ${next ? 'archived' : 'restored'}.`);
    },
    [appendLog, db.books, notify],
  );

  const deleteBook = useCallback(
    (id: number) => {
      const hasActiveLoan = db.borrows.some((b) => b.bookId === id && (b.status === 'Borrowed' || b.status === 'Overdue'));
      if (hasActiveLoan) {
        return { ok: false, error: 'Cannot delete a book with active loans. Archive it or process returns first.' };
      }
      const target = db.books.find((b) => b.id === id);
      setDb((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== id),
        copies: prev.copies.filter((c) => c.bookId !== id),
        reservations: prev.reservations.filter((r) => r.bookId !== id),
        activityLogs: appendLog(prev, 'Book Deleted', 'Book', `Deleted '${target?.title ?? id}' and its unloaned copies.`, target?.bookCode),
      }));
      notify('success', 'Book removed from catalog.');
      return { ok: true };
    },
    [appendLog, db.books, db.borrows, notify],
  );

  const addCopiesToBook = useCallback(
    (bookId: number, count: number, condition: CopyCondition = 'New') => {
      const book = db.books.find((b) => b.id === bookId);
      if (!book || count < 1) return;
      const existing = db.copies.filter((c) => c.bookId === bookId);
      const maxNum = existing.reduce((m, c) => Math.max(m, c.copyNumber), 0);
      let nextId = db.copies.reduce((m, c) => Math.max(m, c.id), 0) + 1;
      const added: BookCopy[] = Array.from({ length: count }, (_, idx) => ({
        id: nextId++,
        bookId,
        barcode: `RW-CP-${String(bookId).padStart(4, '0')}-${String(maxNum + idx + 1).padStart(2, '0')}`,
        copyNumber: maxNum + idx + 1,
        status: 'Available',
        condition,
        shelfLocation: `${book.sectionLocation} / ${book.shelfNumber}`,
        acquiredDate: TODAY,
      }));
      setDb((prev) => ({
        ...prev,
        copies: [...prev.copies, ...added],
        activityLogs: appendLog(prev, 'Copies Added', 'BookCopy', `Added ${count} physical copy(s) to '${book.title}'.`, book.bookCode),
      }));
      notify('success', `Added ${count} copy(s) to "${book.title}".`);
    },
    [appendLog, db.books, db.copies, notify],
  );

  const updateCopyStatus = useCallback(
    (copyId: number, status: CopyStatus) => {
      const copy = db.copies.find((c) => c.id === copyId);
      if (!copy) return { ok: false, error: 'Copy not found.' };
      const hasOpenLoan = db.borrows.some((b) => b.bookCopyId === copyId && (b.status === 'Borrowed' || b.status === 'Overdue'));
      if (hasOpenLoan && status !== 'Borrowed') {
        return { ok: false, error: 'Process the return before changing this borrowed copy status.' };
      }
      setDb((prev) => ({
        ...prev,
        copies: prev.copies.map((c) => (c.id === copyId ? { ...c, status } : c)),
        activityLogs: appendLog(prev, 'Copy Status Updated', 'BookCopy', `Updated ${copy.barcode} status to ${status}.`, copy.barcode),
      }));
      notify('success', `Copy ${copy.barcode} marked as ${status}.`);
      return { ok: true };
    },
    [appendLog, db.borrows, db.copies, notify],
  );

  // Categories
  const addCategory = useCallback(
    (data: Omit<Category, 'id' | 'slug'>) => {
      if (!data.name.trim()) return { ok: false, error: 'Category name is required.' };
      if (db.categories.some((c) => c.name.toLowerCase() === data.name.trim().toLowerCase())) {
        return { ok: false, error: 'Category name already exists.' };
      }
      const id = db.categories.reduce((m, c) => Math.max(m, c.id), 0) + 1;
      const newCat: Category = { ...data, id, name: data.name.trim(), slug: data.name.trim().toLowerCase().replace(/\s+/g, '-') };
      setDb((prev) => ({
        ...prev,
        categories: [...prev.categories, newCat],
        activityLogs: appendLog(prev, 'Category Added', 'Category', `Created category '${newCat.name}'.`, String(id)),
      }));
      notify('success', `Added category "${newCat.name}".`);
      return { ok: true };
    },
    [appendLog, db.categories, notify],
  );

  const updateCategory = useCallback(
    (id: number, data: Omit<Category, 'id' | 'slug'>) => {
      if (db.categories.some((c) => c.id !== id && c.name.toLowerCase() === data.name.trim().toLowerCase())) {
        return { ok: false, error: 'Another category already uses this name.' };
      }
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, ...data, name: data.name.trim(), slug: data.name.trim().toLowerCase().replace(/\s+/g, '-') } : c,
        ),
        activityLogs: appendLog(prev, 'Category Updated', 'Category', `Updated category '${data.name.trim()}'.`, String(id)),
      }));
      notify('success', 'Category updated.');
      return { ok: true };
    },
    [appendLog, db.categories, notify],
  );

  const deleteCategory = useCallback(
    (id: number) => {
      if (db.books.some((b) => b.categoryId === id)) {
        return { ok: false, error: 'Reassign books in this category before deleting it.' };
      }
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
        activityLogs: appendLog(prev, 'Category Deleted', 'Category', `Deleted category #${id}.`, String(id)),
      }));
      notify('success', 'Category deleted.');
      return { ok: true };
    },
    [appendLog, db.books, notify],
  );

  // Authors
  const addAuthor = useCallback(
    (data: Omit<Author, 'id'>) => {
      if (!data.fullName.trim()) return { ok: false, error: 'Author name is required.' };
      const id = db.authors.reduce((m, a) => Math.max(m, a.id), 0) + 1;
      setDb((prev) => ({
        ...prev,
        authors: [...prev.authors, { ...data, id, fullName: data.fullName.trim() }],
        activityLogs: appendLog(prev, 'Author Added', 'Author', `Added author '${data.fullName.trim()}'.`, String(id)),
      }));
      notify('success', `Added author "${data.fullName.trim()}".`);
      return { ok: true };
    },
    [appendLog, db.authors, notify],
  );

  const updateAuthor = useCallback(
    (id: number, data: Omit<Author, 'id'>) => {
      setDb((prev) => ({
        ...prev,
        authors: prev.authors.map((a) => (a.id === id ? { ...a, ...data } : a)),
        activityLogs: appendLog(prev, 'Author Updated', 'Author', `Updated author '${data.fullName}'.`, String(id)),
      }));
      notify('success', 'Author profile updated.');
    },
    [appendLog, notify],
  );

  const deleteAuthor = useCallback(
    (id: number) => {
      if (db.books.some((b) => b.authorIds.includes(id))) {
        return { ok: false, error: 'Unlink associated books before deleting this author.' };
      }
      setDb((prev) => ({
        ...prev,
        authors: prev.authors.filter((a) => a.id !== id),
        activityLogs: appendLog(prev, 'Author Deleted', 'Author', `Removed author #${id}.`, String(id)),
      }));
      notify('success', 'Author deleted.');
      return { ok: true };
    },
    [appendLog, db.books, notify],
  );

  // Publishers
  const addPublisher = useCallback(
    (data: Omit<Publisher, 'id'>) => {
      if (!data.name.trim()) return { ok: false, error: 'Publisher name is required.' };
      if (db.publishers.some((p) => p.name.toLowerCase() === data.name.trim().toLowerCase())) {
        return { ok: false, error: 'Publisher already exists.' };
      }
      const id = db.publishers.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      setDb((prev) => ({
        ...prev,
        publishers: [...prev.publishers, { ...data, id, name: data.name.trim() }],
        activityLogs: appendLog(prev, 'Publisher Added', 'Publisher', `Added publisher '${data.name.trim()}'.`, String(id)),
      }));
      notify('success', `Added publisher "${data.name.trim()}".`);
      return { ok: true };
    },
    [appendLog, db.publishers, notify],
  );

  const updatePublisher = useCallback(
    (id: number, data: Omit<Publisher, 'id'>) => {
      setDb((prev) => ({
        ...prev,
        publishers: prev.publishers.map((p) => (p.id === id ? { ...p, ...data } : p)),
        activityLogs: appendLog(prev, 'Publisher Updated', 'Publisher', `Updated publisher '${data.name}'.`, String(id)),
      }));
      notify('success', 'Publisher updated.');
    },
    [appendLog, notify],
  );

  const deletePublisher = useCallback(
    (id: number) => {
      if (db.books.some((b) => b.publisherId === id)) {
        return { ok: false, error: 'Reassign books from this publisher before deleting it.' };
      }
      setDb((prev) => ({
        ...prev,
        publishers: prev.publishers.filter((p) => p.id !== id),
        activityLogs: appendLog(prev, 'Publisher Deleted', 'Publisher', `Removed publisher #${id}.`, String(id)),
      }));
      notify('success', 'Publisher deleted.');
      return { ok: true };
    },
    [appendLog, db.books, notify],
  );

  // Members
  const addMember = useCallback(
    (data: Omit<Member, 'id' | 'memberCode' | 'registrationDate'>) => {
      const email = data.email.trim().toLowerCase();
      if (!data.fullName.trim() || !email) return { ok: false, error: 'Full name and email are required.' };
      if (db.members.some((m) => m.email.toLowerCase() === email)) {
        return { ok: false, error: 'A member with this email address already exists.' };
      }
      const id = db.members.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      const memberCode = `RW-MB-${String(id).padStart(4, '0')}`;
      const newMember: Member = {
        ...data,
        id,
        memberCode,
        email,
        fullName: data.fullName.trim(),
        borrowingLimit: data.borrowingLimit || BORROW_LIMIT_MAP[data.membershipType],
        registrationDate: TODAY,
      };
      setDb((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
        activityLogs: appendLog(prev, 'Member Registered', 'Member', `Registered ${newMember.fullName} (${newMember.membershipType}).`, memberCode),
        notifications: appendNotif(prev, 'New Member Registered', `${newMember.fullName} added (${newMember.memberCode}).`, 'member'),
      }));
      notify('success', `Registered member ${newMember.fullName}.`);
      void syncMemberToCloud(newMember).catch(() => {});
      return { ok: true };
    },
    [appendLog, appendNotif, db.members, notify],
  );

  const updateMember = useCallback(
    (id: number, data: Partial<Omit<Member, 'id' | 'memberCode'>>) => {
      if (data.email && db.members.some((m) => m.id !== id && m.email.toLowerCase() === data.email!.trim().toLowerCase())) {
        return { ok: false, error: 'Another member already uses this email.' };
      }
      setDb((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === id ? { ...m, ...data } : m)),
        activityLogs: appendLog(prev, 'Member Updated', 'Member', `Updated member #${id} profile.`, `RW-MB-${String(id).padStart(4, '0')}`),
      }));
      const existing = db.members.find((m) => m.id === id);
      if (existing) {
        void syncMemberToCloud({ ...existing, ...data }).catch(() => {});
      }
      notify('success', 'Member details saved.');
      return { ok: true };
    },
    [appendLog, db.members, notify],
  );

  const setMemberStatus = useCallback(
    (id: number, status: MemberStatus) => {
      const m = db.members.find((x) => x.id === id);
      if (!m) return;
      setDb((prev) => ({
        ...prev,
        members: prev.members.map((x) => (x.id === id ? { ...x, status } : x)),
        activityLogs: appendLog(prev, 'Member Status Changed', 'Member', `Set ${m.fullName} status to ${status}.`, m.memberCode),
      }));
      notify('info', `${m.fullName} marked as ${status}.`);
    },
    [appendLog, db.members, notify],
  );

  // Borrow Book (Transactional checks)
  const borrowBook = useCallback(
    (memberId: number, bookCopyId: number, loanDays?: number, notes?: string) => {
      const member = db.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: 'Please select a valid member.' };
      if (member.status !== 'Active') return { ok: false, error: `Member account is ${member.status}.` };
      if (member.expiryDate < TODAY) return { ok: false, error: 'Membership has expired. Please renew before issuing books.' };

      const activeLoans = db.borrows.filter((b) => b.memberId === memberId && (b.status === 'Borrowed' || b.status === 'Overdue')).length;
      if (activeLoans >= member.borrowingLimit) {
        return { ok: false, error: `${member.fullName} reached their limit of ${member.borrowingLimit} active books.` };
      }

      const copy = db.copies.find((c) => c.id === bookCopyId);
      if (!copy) return { ok: false, error: 'Selected physical copy was not found.' };
      if (copy.status !== 'Available') return { ok: false, error: `Copy ${copy.barcode} is ${copy.status} and unavailable.` };

      const book = db.books.find((b) => b.id === copy.bookId);
      if (!book) return { ok: false, error: 'Book record not found.' };

      const days = loanDays ?? db.settings.defaultLoanDays;
      const txId = db.borrows.reduce((m, b) => Math.max(m, b.id), 0) + 1;
      const txCode = `RW-TX-${String(txId).padStart(5, '0')}`;
      const newRecord = {
        id: txId,
        transactionCode: txCode,
        memberId,
        bookId: book.id,
        bookCopyId,
        issuedByName: currentUser?.fullName ?? 'Librarian',
        borrowDate: TODAY,
        dueDate: addDays(TODAY, days),
        returnDate: null,
        status: 'Borrowed' as const,
        renewalCount: 0,
        notes,
      };

      setDb((prev) => ({
        ...prev,
        borrows: [newRecord, ...prev.borrows],
        copies: prev.copies.map((c) => (c.id === bookCopyId ? { ...c, status: 'Borrowed' } : c)),
        activityLogs: appendLog(prev, 'Book Issued', 'BorrowRecord', `Issued '${book.title}' (${copy.barcode}) to ${member.fullName}.`, txCode),
        notifications: appendNotif(prev, 'Book Issued', `${member.fullName} borrowed "${book.title}" (due ${newRecord.dueDate}).`, 'borrow'),
      }));
      notify('success', `Issued "${book.title}" (${copy.barcode}) — Due ${newRecord.dueDate}.`);
      return { ok: true, txCode };
    },
    [appendLog, appendNotif, currentUser, db.books, db.borrows, db.copies, db.members, db.settings.defaultLoanDays, notify],
  );

  // Return Book (Prevents double return, auto-calculates Rs. fine, auto-promotes reservation queue)
  const returnBook = useCallback(
    (borrowRecordId: number, returnDate = TODAY) => {
      const record = db.borrows.find((b) => b.id === borrowRecordId);
      if (!record) return { ok: false, error: 'Transaction not found.' };
      if (record.status === 'Returned') return { ok: false, error: 'This transaction has already been returned.' };

      const book = db.books.find((b) => b.id === record.bookId);
      const copy = db.copies.find((c) => c.id === record.bookCopyId);
      const member = db.members.find((m) => m.id === record.memberId);
      const overdueDays = Math.max(0, daysBetween(record.dueDate, returnDate));
      const fineAmount = overdueDays * db.settings.dailyFineRatePkr;

      const pendingRes = db.reservations
        .filter((r) => r.bookId === record.bookId && r.status === 'Pending')
        .sort((a, b) => a.reservationDate.localeCompare(b.reservationDate))[0];

      const promotedMember = pendingRes ? db.members.find((m) => m.id === pendingRes.memberId)?.fullName : undefined;

      setDb((prev) => {
        let nextFines = prev.fines;
        if (overdueDays > 0 && fineAmount > 0) {
          const existingFine = prev.fines.find((f) => f.borrowRecordId === record.id);
          if (existingFine) {
            nextFines = prev.fines.map((f) =>
              f.id === existingFine.id
                ? { ...f, overdueDays, amountPkr: Math.max(f.paidAmountPkr, fineAmount), status: f.paidAmountPkr >= fineAmount ? 'Paid' : f.paidAmountPkr > 0 ? 'Partial' : 'Unpaid' }
                : f,
            );
          } else {
            const fineId = prev.fines.reduce((m, f) => Math.max(m, f.id), 0) + 1;
            nextFines = [
              {
                id: fineId,
                fineCode: `RW-FN-${String(fineId).padStart(4, '0')}`,
                borrowRecordId: record.id,
                memberId: record.memberId,
                overdueDays,
                dailyRatePkr: prev.settings.dailyFineRatePkr,
                amountPkr: fineAmount,
                paidAmountPkr: 0,
                status: 'Unpaid',
                assessedDate: returnDate,
                notes: `Assessed on return (${overdueDays} late day(s) × Rs. ${prev.settings.dailyFineRatePkr}).`,
              },
              ...prev.fines,
            ];
          }
        }

        const nextCopyStatus: CopyStatus = pendingRes ? 'Reserved' : 'Available';
        return {
          ...prev,
          borrows: prev.borrows.map((b) =>
            b.id === record.id
              ? { ...b, returnDate, status: 'Returned', returnedByName: currentUser?.fullName ?? 'Librarian' }
              : b,
          ),
          copies: prev.copies.map((c) => (c.id === record.bookCopyId ? { ...c, status: nextCopyStatus } : c)),
          fines: nextFines,
          reservations: pendingRes
            ? prev.reservations.map((r) =>
                r.id === pendingRes.id
                  ? { ...r, status: 'Available', assignedCopyId: record.bookCopyId, expiryDate: addDays(returnDate, prev.settings.reservationHoldDays) }
                  : r,
              )
            : prev.reservations,
          activityLogs: appendLog(
            prev,
            'Book Returned',
            'BorrowRecord',
            `Returned '${book?.title ?? ''}' (${copy?.barcode ?? ''}) from ${member?.fullName ?? ''}. Overdue: ${overdueDays} day(s).${pendingRes ? ` Reserved for ${promotedMember}.` : ''}`,
            record.transactionCode,
          ),
          notifications: appendNotif(
            prev,
            'Book Returned',
            `"${book?.title ?? ''}" checked in.${overdueDays > 0 ? ` Fine: ${formatPkr(fineAmount)}.` : ''}`,
            'return',
          ),
        };
      });

      notify(
        'success',
        overdueDays > 0
          ? `Returned with ${overdueDays} overdue day(s). Fine: ${formatPkr(fineAmount)}.`
          : promotedMember
            ? `Returned! Copy held for reservation by ${promotedMember}.`
            : 'Book returned and copy is now Available.',
      );
      return { ok: true, fineAmount, promotedMember };
    },
    [appendLog, appendNotif, currentUser, db.books, db.borrows, db.copies, db.members, db.reservations, db.settings.dailyFineRatePkr, notify],
  );

  // Reservations
  const createReservation = useCallback(
    (memberId: number, bookId: number, notes?: string) => {
      const member = db.members.find((m) => m.id === memberId);
      const book = db.books.find((b) => b.id === bookId);
      if (!member || !book) return { ok: false, error: 'Select a valid member and book.' };
      if (db.reservations.some((r) => r.memberId === memberId && r.bookId === bookId && (r.status === 'Pending' || r.status === 'Available'))) {
        return { ok: false, error: 'This member already has an active reservation for this title.' };
      }
      const id = db.reservations.reduce((m, r) => Math.max(m, r.id), 0) + 1;
      const code = `RW-RS-${String(id).padStart(4, '0')}`;
      setDb((prev) => ({
        ...prev,
        reservations: [
          {
            id,
            reservationCode: code,
            memberId,
            bookId,
            assignedCopyId: null,
            reservationDate: TODAY,
            expiryDate: addDays(TODAY, 14),
            status: 'Pending',
            notes,
          },
          ...prev.reservations,
        ],
        activityLogs: appendLog(prev, 'Reservation Created', 'Reservation', `${member.fullName} reserved '${book.title}'.`, code),
        notifications: appendNotif(prev, 'New Reservation', `${member.fullName} joined queue for "${book.title}".`, 'reservation'),
      }));
      notify('success', `Reservation ${code} created for "${book.title}".`);
      return { ok: true };
    },
    [appendLog, appendNotif, db.books, db.members, db.reservations, notify],
  );

  const updateReservationStatus = useCallback(
    (reservationId: number, status: 'Cancelled' | 'Collected' | 'Expired') => {
      const res = db.reservations.find((r) => r.id === reservationId);
      if (!res) return;
      setDb((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) => (r.id === reservationId ? { ...r, status } : r)),
        copies:
          res.assignedCopyId && status !== 'Collected'
            ? prev.copies.map((c) => (c.id === res.assignedCopyId && c.status === 'Reserved' ? { ...c, status: 'Available' } : c))
            : res.assignedCopyId && status === 'Collected'
              ? prev.copies.map((c) => (c.id === res.assignedCopyId ? { ...c, status: 'Available' } : c))
              : prev.copies,
        activityLogs: appendLog(prev, `Reservation ${status}`, 'Reservation', `Reservation ${res.reservationCode} marked ${status}.`, res.reservationCode),
      }));
      notify('info', `Reservation ${res.reservationCode} marked as ${status}.`);
    },
    [appendLog, db.reservations, notify],
  );

  // Fines & Payments
  const recordPayment = useCallback(
    (fineId: number, amountPkr: number, method: PaymentMethod, referenceNote?: string) => {
      const fine = db.fines.find((f) => f.id === fineId);
      if (!fine) return { ok: false, error: 'Fine record not found.' };
      if (fine.status === 'Paid' || fine.status === 'Waived') {
        return { ok: false, error: `This fine is already ${fine.status}.` };
      }
      const remaining = Math.max(0, fine.amountPkr - fine.paidAmountPkr);
      if (amountPkr <= 0 || Number.isNaN(amountPkr)) {
        return { ok: false, error: 'Enter a valid amount greater than Rs. 0.' };
      }
      if (amountPkr > remaining) {
        return { ok: false, error: `Amount exceeds remaining balance (${formatPkr(remaining)}).` };
      }
      const payId = db.payments.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      const receiptNo = `RW-PAY-${String(payId).padStart(5, '0')}`;
      const newPaid = fine.paidAmountPkr + amountPkr;
      const isFull = newPaid >= fine.amountPkr;

      setDb((prev) => ({
        ...prev,
        payments: [
          {
            id: payId,
            receiptNo,
            fineId,
            memberId: fine.memberId,
            receivedByName: currentUser?.fullName ?? 'Admin',
            amountPkr,
            paymentMethod: method,
            referenceNote,
            paidAt: TODAY,
          },
          ...prev.payments,
        ],
        fines: prev.fines.map((f) =>
          f.id === fineId
            ? { ...f, paidAmountPkr: newPaid, status: isFull ? 'Paid' : 'Partial', settledAt: isFull ? TODAY : f.settledAt }
            : f,
        ),
        activityLogs: appendLog(prev, 'Fine Payment', 'Payment', `Collected ${formatPkr(amountPkr)} via ${method} for ${fine.fineCode}.`, receiptNo),
        notifications: appendNotif(prev, 'Payment Received', `${formatPkr(amountPkr)} recorded (${receiptNo}).`, 'payment'),
      }));
      notify('success', `Payment ${receiptNo} (${formatPkr(amountPkr)}) recorded.`);
      return { ok: true };
    },
    [appendLog, appendNotif, currentUser, db.fines, db.payments, notify],
  );

  const waiveFine = useCallback(
    (fineId: number) => {
      const fine = db.fines.find((f) => f.id === fineId);
      if (!fine) return;
      setDb((prev) => ({
        ...prev,
        fines: prev.fines.map((f) => (f.id === fineId ? { ...f, status: 'Waived', settledAt: TODAY } : f)),
        activityLogs: appendLog(prev, 'Fine Waived', 'Fine', `Waived remaining balance on ${fine.fineCode}.`, fine.fineCode),
      }));
      notify('info', `Fine ${fine.fineCode} waived.`);
    },
    [appendLog, db.fines, notify],
  );

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateSettings = useCallback(
    (settings: LibrarySettings) => {
      setDb((prev) => ({
        ...prev,
        settings,
        activityLogs: appendLog(prev, 'Settings Updated', 'LibrarySetting', `Loan period: ${settings.defaultLoanDays}d, Fine rate: Rs. ${settings.dailyFineRatePkr}/day.`),
      }));
      void syncSettingsToCloud(settings).catch(() => {});
      notify('success', 'Library operational settings saved.');
    },
    [appendLog, notify],
  );

  const toggleUserActive = useCallback(
    (userId: number) => {
      const u = db.users.find((x) => x.id === userId);
      if (!u || u.id === currentUser?.id) return;
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((x) => (x.id === userId ? { ...x, isActive: !x.isActive } : x)),
        activityLogs: appendLog(prev, 'Staff Status Toggled', 'User', `${u.isActive ? 'Deactivated' : 'Activated'} account ${u.email}.`, String(userId)),
      }));
      notify('info', `Updated status for ${u.fullName}.`);
    },
    [appendLog, currentUser?.id, db.users, notify],
  );

  const resetDemoData = useCallback(() => {
    const fresh = buildSeedDatabase();
    setDb(fresh);
    localStorage.removeItem(STORAGE_KEY);
    notify('info', 'Reset Libra Management System to initial curated sample data.');
  }, [notify]);

  const exportCsv = useCallback((filename: string, headers: string[], rows: Array<Array<string | number>>) => {
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('success', `Downloaded ${filename}`);
  }, [notify]);

  const value = useMemo<LibraryContextValue>(
    () => ({
      db,
      currentUser,
      activePage,
      setActivePage,
      globalSearchFocusBookId,
      setGlobalSearchFocusBookId,
      toasts,
      dismissToast,
      notify,
      login,
      loginAsRole,
      loginWithGoogleAccount,
      registerAccount,
      logout,
      getBookCounts,
      getMemberStats,
      today: TODAY,
      addBook,
      updateBook,
      toggleArchiveBook,
      deleteBook,
      addCopiesToBook,
      updateCopyStatus,
      addCategory,
      updateCategory,
      deleteCategory,
      addAuthor,
      updateAuthor,
      deleteAuthor,
      addPublisher,
      updatePublisher,
      deletePublisher,
      addMember,
      updateMember,
      setMemberStatus,
      borrowBook,
      returnBook,
      createReservation,
      updateReservationStatus,
      recordPayment,
      waiveFine,
      markAllNotificationsRead,
      updateSettings,
      toggleUserActive,
      resetDemoData,
      exportCsv,
    }),
    [
      db, currentUser, activePage, globalSearchFocusBookId, toasts, dismissToast, notify,
      login, loginAsRole, loginWithGoogleAccount, registerAccount, logout, getBookCounts, getMemberStats,
      addBook, updateBook, toggleArchiveBook, deleteBook, addCopiesToBook, updateCopyStatus,
      addCategory, updateCategory, deleteCategory, addAuthor, updateAuthor, deleteAuthor,
      addPublisher, updatePublisher, deletePublisher, addMember, updateMember, setMemberStatus,
      borrowBook, returnBook, createReservation, updateReservationStatus, recordPayment, waiveFine,
      markAllNotificationsRead, updateSettings, toggleUserActive, resetDemoData, exportCsv,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
