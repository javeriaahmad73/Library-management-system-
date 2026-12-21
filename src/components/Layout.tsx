import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  Feather,
  Building2,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  BookmarkCheck,
  Clock3,
  Wallet,
  BarChart3,
  ShieldCheck,
  History,
  Settings,
  Database,
  Presentation,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { NavPage } from '../types/library';
import { IMAGE_ASSETS } from '../data/seedData';

interface NavGroup {
  label: string;
  items: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean; staffOnly?: boolean }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { id: 'books', label: 'Books Collection', icon: BookOpen },
      { id: 'categories', label: 'Categories', icon: FolderTree },
      { id: 'authors', label: 'Authors', icon: Feather },
      { id: 'publishers', label: 'Publishers', icon: Building2 },
    ],
  },
  {
    label: 'Circulation',
    items: [
      { id: 'members', label: 'Members', icon: Users, staffOnly: true },
      { id: 'borrow', label: 'Borrow Books', icon: ArrowUpRight, staffOnly: true },
      { id: 'returns', label: 'Return Books', icon: ArrowDownLeft, staffOnly: true },
      { id: 'reservations', label: 'Reservations', icon: BookmarkCheck },
      { id: 'overdue', label: 'Overdue Books', icon: Clock3, staffOnly: true },
    ],
  },
  {
    label: 'Finance & Insights',
    items: [
      { id: 'fines', label: 'Fines & Payments', icon: Wallet, staffOnly: true },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, staffOnly: true },
    ],
  },
  {
    label: 'Administration',
    items: [
      { id: 'staff', label: 'Staff Management', icon: ShieldCheck, adminOnly: true },
      { id: 'activity', label: 'Activity History', icon: History, staffOnly: true },
      { id: 'database', label: 'Database & Models', icon: Database },
      { id: 'slides', label: 'Presentation Slides', icon: Presentation },
      { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
    ],
  },
];

const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  books: 'Books Collection',
  categories: 'Categories',
  authors: 'Authors',
  publishers: 'Publishers',
  members: 'Members',
  borrow: 'Borrow Books',
  returns: 'Return Books',
  reservations: 'Reservations',
  overdue: 'Overdue Books',
  fines: 'Fines & Payments',
  reports: 'Reports & Analytics',
  staff: 'Staff Management',
  activity: 'Activity History',
  database: 'Database & Models',
  slides: 'Presentation Slides',
  settings: 'Settings',
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    db,
    currentUser,
    activePage,
    setActivePage,
    setGlobalSearchFocusBookId,
    logout,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = useLibrary();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const isMember = currentUser?.role === 'Member';
  const isAdmin = currentUser?.role === 'Admin';

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const overdueCount = db.borrows.filter((b) => b.status === 'Overdue').length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { books: [], members: [], borrows: [] };
    const matchedBooks = db.books
      .filter((b) => {
        const authorNames = b.authorIds.map((id) => db.authors.find((a) => a.id === id)?.fullName ?? '').join(' ').toLowerCase();
        const catName = db.categories.find((c) => c.id === b.categoryId)?.name.toLowerCase() ?? '';
        return b.title.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q) || authorNames.includes(q) || catName.includes(q);
      })
      .slice(0, 5);
    const matchedMembers = isMember
      ? []
      : db.members
          .filter((m) => m.fullName.toLowerCase().includes(q) || m.memberCode.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
          .slice(0, 4);
    const matchedBorrows = isMember
      ? []
      : db.borrows.filter((t) => t.transactionCode.toLowerCase().includes(q)).slice(0, 3);
    return { books: matchedBooks, members: matchedMembers, borrows: matchedBorrows };
  }, [db.authors, db.books, db.borrows, db.categories, db.members, isMember, searchQuery]);

  const hasResults = searchResults.books.length > 0 || searchResults.members.length > 0 || searchResults.borrows.length > 0;

  const formattedDate = useMemo(
    () =>
      new Date('2026-12-21T10:00:00Z').toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    [],
  );

  const navigate = (page: NavPage) => {
    setActivePage(page);
    setSidebarOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF9FB] text-[#34313A] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#24181E]/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-white border-r border-[#F0DCE5] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-4 border-b border-[#F0DCE5] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => navigate(isMember ? 'books' : 'dashboard')}
            className="flex items-center gap-2 text-left cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-lg rose-gradient-btn flex items-center justify-center shadow-sm shrink-0">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-display text-[14px] font-semibold tracking-tight text-[#34313A] whitespace-nowrap truncate">
              Libra Management System
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#6F6976] hover:bg-[#FCEAF1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary sidebar">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => {
              if (item.adminOnly && !isAdmin) return false;
              if (item.staffOnly && isMember) return false;
              return true;
            });
            if (!visibleItems.length) return null;
            return (
              <div key={group.label}>
                <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-[#85808A]">
                  {group.label}
                </div>
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => navigate(item.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FCEAF1] text-[#8F4D57]'
                              : 'text-[#524D59] hover:bg-[#FFF5F9] hover:text-[#34313A]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#B76E79]' : 'text-[#85808A]'}`} />
                            <span className="truncate whitespace-nowrap">{item.label}</span>
                          </span>
                          {item.id === 'overdue' && overdueCount > 0 && (
                            <span className="text-[11px] font-mono tabular-nums text-[#9E2A42] font-semibold">
                              {overdueCount}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Footer Sign Out */}
        <div className="p-3 border-t border-[#F0DCE5] shrink-0">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium text-[#6F6976] hover:bg-[#FDF2F4] hover:text-[#9E2A42] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-[#F0DCE5] px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#524D59] hover:bg-[#FCEAF1]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#85808A] whitespace-nowrap">Libra Management System</span>
              <span className="text-[#D98EAA]" aria-hidden="true">/</span>
              <span className="font-semibold text-[#34313A] truncate whitespace-nowrap">{PAGE_LABELS[activePage]}</span>
            </div>
          </div>

          {/* Global Search */}
          <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search title, author, ISBN, member, or TX ID..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none transition-colors"
            />
            {searchOpen && searchQuery.trim() && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#F0DCE5] shadow-lg overflow-hidden z-50">
                {!hasResults ? (
                  <div className="p-4 text-sm text-[#6F6976]">No matches found for &ldquo;{searchQuery}&rdquo;.</div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F5E8EE]">
                    {searchResults.books.length > 0 && (
                      <div className="p-2">
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#85808A]">Books</div>
                        {searchResults.books.map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => {
                              setGlobalSearchFocusBookId(book.id);
                              setActivePage('books');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full px-2.5 py-2 text-left rounded-lg hover:bg-[#FFF5F9] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate text-sm font-medium text-[#34313A]">{book.title}</span>
                            <span className="font-mono text-[11px] text-[#85808A] shrink-0">{book.isbn}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.members.length > 0 && (
                      <div className="p-2">
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#85808A]">Members</div>
                        {searchResults.members.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setActivePage('members');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full px-2.5 py-2 text-left rounded-lg hover:bg-[#FFF5F9] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate text-sm text-[#34313A]">{m.fullName}</span>
                            <span className="font-mono text-[11px] text-[#8F4D57] shrink-0">{m.memberCode}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.borrows.length > 0 && (
                      <div className="p-2">
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#85808A]">Transactions</div>
                        {searchResults.borrows.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setActivePage('returns');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full px-2.5 py-2 text-left rounded-lg hover:bg-[#FFF5F9] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="font-mono text-xs text-[#34313A]">{t.transactionCode}</span>
                            <span className="text-xs text-[#6F6976]">{t.status}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="hidden xl:inline text-xs text-[#6F6976] tabular-nums whitespace-nowrap">{formattedDate}</span>

            {!isMember && (
              <button
                type="button"
                onClick={() => navigate('borrow')}
                className="hidden sm:inline-flex items-center gap-1.5 rose-gradient-btn px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Book</span>
              </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-xl border border-[#F0DCE5] hover:bg-[#FCEAF1] text-[#524D59] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#B76E79] text-white text-[10px] font-mono flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-[#F0DCE5] shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#F0DCE5] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#34313A]">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-medium text-[#8F4D57] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#F5E8EE]">
                    {db.notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className={`px-4 py-3 ${n.read ? 'bg-white' : 'bg-[#FFF5F9]'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#34313A]">{n.title}</p>
                          <span className="text-[11px] text-[#85808A] shrink-0">{n.createdAt}</span>
                        </div>
                        <p className="text-xs text-[#6F6976] mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#F0DCE5] hover:bg-[#FFF5F9] transition-colors cursor-pointer"
              >
                <img
                  src={currentUser?.avatarUrl ?? IMAGE_ASSETS.adminAvatar}
                  alt={currentUser?.fullName ?? 'User profile'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover border border-[#F0DCE5]"
                />
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-[#34313A] whitespace-nowrap">{currentUser?.fullName}</div>
                  <div className="text-[11px] text-[#8F4D57] whitespace-nowrap">{currentUser?.role}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#85808A] hidden sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-[#F0DCE5] shadow-xl z-50 overflow-hidden py-1.5">
                  <div className="px-4 py-2.5 border-b border-[#F5E8EE]">
                    <div className="text-xs font-semibold text-[#34313A] truncate">{currentUser?.fullName}</div>
                    <div className="text-[11px] text-[#6F6976] truncate">{currentUser?.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('database')}
                    className="w-full px-4 py-2 text-left text-xs text-[#34313A] hover:bg-[#FFF5F9] flex items-center gap-2 cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5 text-[#B76E79]" />
                    PostgreSQL Schema
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => navigate('settings')}
                      className="w-full px-4 py-2 text-left text-xs text-[#34313A] hover:bg-[#FFF5F9] flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#B76E79]" />
                      Library Settings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full px-4 py-2 text-left text-xs text-[#9E2A42] hover:bg-[#FDF2F4] flex items-center gap-2 cursor-pointer border-t border-[#F5E8EE] mt-1 pt-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium border shadow-lg flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-[#FDF2F4] border-[#EAB8C4] text-[#9E2A42]'
                : toast.type === 'info'
                  ? 'bg-white border-[#F0DCE5] text-[#34313A]'
                  : 'bg-[#FFF5F9] border-[#D98EAA] text-[#34313A]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#85808A] hover:text-[#34313A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
