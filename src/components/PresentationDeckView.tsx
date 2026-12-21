import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Printer,
  MessageSquareText,
  BookOpen,
  Database,
  ShieldCheck,
  Layers,
  BarChart3,
  ArrowRightLeft,
  CheckCircle2,
  Palette,
} from 'lucide-react';
import { formatPkr, useLibrary } from '../context/LibraryContext';
import { IMAGE_ASSETS } from '../data/seedData';

interface SlideItem {
  id: number;
  kicker: string;
  title: string;
  speakerNotes: string;
  render: () => React.ReactNode;
}

export const PresentationDeckView: React.FC = () => {
  const { db } = useLibrary();
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const totalCollected = db.payments.reduce((s, p) => s + p.amountPkr, 0);
  const availableCopies = db.copies.filter((c) => c.status === 'Available').length;
  const activeLoans = db.borrows.filter((b) => b.status === 'Borrowed' || b.status === 'Overdue').length;

  const slides: SlideItem[] = [
    {
      id: 1,
      kicker: 'Final Project Presentation',
      title: 'Libra Management System',
      speakerNotes:
        'Good morning everyone. Today I am presenting Libra Management System, a full-stack Library Management System built to manage large book collections, individual physical copies, members, borrowing and returns, reservations, PKR fine tracking, and live analytics.',
      render: () => (
        <div className="relative h-full min-h-[420px] rounded-2xl overflow-hidden flex flex-col justify-between p-8 sm:p-12 text-white">
          <img
            src={IMAGE_ASSETS.heroLibrary}
            alt="Libra Management System sunlit reading hall"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#24181E]/92 via-[#24181E]/70 to-[#24181E]/35" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#F4C6D7]" />
            </div>
            <span className="font-display text-xl font-semibold tracking-tight">Libra Management System</span>
          </div>
          <div className="relative z-10 max-w-2xl space-y-4">
            <h2 className="font-display text-3xl sm:text-5xl font-semibold leading-tight text-white">
              Libra Management System
            </h2>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              Full-stack catalog curation, physical copy tracking, member services, circulation workflows, fine ledgers in PKR, and interactive analytics.
            </p>
            <div className="pt-4 border-t border-white/20 text-xs text-white/80 flex flex-wrap gap-x-4 gap-y-1">
              <span>Frontend: React, Tailwind &amp; Chart.js</span>
              <span aria-hidden="true">·</span>
              <span>Backend: Python Flask &amp; SQLAlchemy</span>
              <span aria-hidden="true">·</span>
              <span>Database: PostgreSQL &amp; Cloud Firestore</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      kicker: 'Project Overview',
      title: 'Problem Statement & Core Goals',
      speakerNotes:
        'Manual spreadsheets and disconnected tools cause duplicate ISBN entries, lost copies, missed overdue fines, and zero visibility into borrowing trends. Libra Management System solves this with one unified, role-protected, data-validated platform.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full items-stretch">
          <div className="bg-[#FFF5F9] rounded-2xl border border-[#F0DCE5] p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#8F4D57]">Challenges Addressed</h3>
            <ul className="space-y-3 text-sm text-[#524D59]">
              <li>Tracking thousands of books vs. individual physical copy barcodes on shelves.</li>
              <li>Preventing duplicate ISBNs, double-lending, and double-return errors.</li>
              <li>Automating 14-day due dates and overdue fine calculations (Rs. 20/day).</li>
              <li>Managing FIFO reservation queues fairly when popular titles return.</li>
              <li>Giving administrators live, accurate statistics instead of static spreadsheets.</li>
            </ul>
          </div>
          <div className="bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#34313A]">Live System Snapshot</h3>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#FFF9FB] border border-[#F0DCE5]">
                <div className="text-xs text-[#6F6976]">Catalog Titles</div>
                <div className="font-mono text-3xl font-semibold text-[#34313A] mt-1 tabular-nums">{db.books.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-[#FFF9FB] border border-[#F0DCE5]">
                <div className="text-xs text-[#6F6976]">Physical Copies</div>
                <div className="font-mono text-3xl font-semibold text-[#8F4D57] mt-1 tabular-nums">{db.copies.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-[#FFF9FB] border border-[#F0DCE5]">
                <div className="text-xs text-[#6F6976]">Registered Members</div>
                <div className="font-mono text-3xl font-semibold text-[#34313A] mt-1 tabular-nums">{db.members.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-[#FFF9FB] border border-[#F0DCE5]">
                <div className="text-xs text-[#6F6976]">Fines Collected</div>
                <div className="font-mono text-2xl font-semibold text-[#2D6E4E] mt-1 tabular-nums">{formatPkr(totalCollected)}</div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      kicker: 'System Architecture',
      title: 'Three-Tier Full-Stack Architecture',
      speakerNotes:
        'Our architecture cleanly separates presentation, application business logic, and persistent data storage. Note that the repository delivers both the complete Flask-SQLAlchemy PostgreSQL backend inside rosewood_library/ and the live interactive React web app connected to Firebase Auth and Cloud Firestore.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Layers,
              tier: '01. Presentation Layer',
              tech: 'HTML5 · CSS3 · React 19 · Tailwind · Chart.js',
              points: [
                'Responsive sidebar & mobile drawer navigation',
                'Split-screen Login & Registration page',
                'Card grid & sortable table catalog views',
                'Live global search across books, members & TXs',
                '6 interactive Chart.js dashboard visualizations',
              ],
            },
            {
              icon: ShieldCheck,
              tier: '02. Application & Auth Layer',
              tech: 'Python · Flask · Flask-Login · Flask-WTF',
              points: [
                'App factory pattern (app/__init__.py) & Blueprints',
                'Role-based access: Admin, Librarian, Member',
                'Transactional service layer (library_service.py)',
                'scrypt password hashing & CSRF protection',
                'Automated overdue & reservation queue rules',
              ],
            },
            {
              icon: Database,
              tier: '03. Data & Persistence Layer',
              tech: 'PostgreSQL · SQLAlchemy · Cloud Firestore',
              points: [
                '15 normalized relational tables with strict FKs',
                'Unique ISBN, barcode & email constraints',
                'Partial unique index blocks double-lending',
                'Check constraints keep copy counts non-negative',
                'Deployed Firestore rules for live cloud sync',
              ],
            },
          ].map((col) => {
            const Icon = col.icon;
            return (
              <div key={col.tier} className="bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#FCEAF1] text-[#8F4D57] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#34313A]">{col.tier}</h3>
                  <p className="text-xs font-mono text-[#8F4D57] mt-0.5">{col.tech}</p>
                </div>
                <ul className="space-y-2 text-xs text-[#524D59] leading-relaxed">
                  {col.points.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ),
    },
    {
      id: 4,
      kicker: 'UI / UX Design Identity',
      title: 'Refined Blush-Pink Visual System',
      speakerNotes:
        'We intentionally designed Libra Management System to feel like a serene, high-end commercial library platform rather than a generic student template. It uses Playfair Display for editorial headings, Plus Jakarta Sans for clean UI scannability, and JetBrains Mono with tabular numerals for ISBNs, copy barcodes, and PKR amounts.',
      render: () => (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-5">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#34313A] flex items-center gap-2">
                <Palette className="w-5 h-5 text-[#B76E79]" /> Color Palette Tokens
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                {[
                  { name: 'Blush Pink', hex: '#F4C6D7' },
                  { name: 'Dusty Rose', hex: '#D98EAA' },
                  { name: 'Rose Gold', hex: '#B76E79' },
                  { name: 'Deep Rose', hex: '#8F4D57' },
                  { name: 'Soft Canvas', hex: '#FFF9FB' },
                  { name: 'Pure White', hex: '#FFFFFF' },
                  { name: 'Border Pink', hex: '#F0DCE5' },
                  { name: 'Dark Charcoal', hex: '#34313A' },
                ].map((c) => (
                  <div key={c.hex} className="space-y-1.5">
                    <div className="h-12 rounded-xl border border-[#E6D1DB]" style={{ backgroundColor: c.hex }} />
                    <div className="text-[11px] font-semibold text-[#34313A]">{c.name}</div>
                    <div className="text-[10px] font-mono text-[#6F6976]">{c.hex}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-[#F5E8EE] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div><div className="text-[#85808A]">Display Headings</div><div className="font-display text-lg font-semibold mt-0.5">Playfair Display</div></div>
              <div><div className="text-[#85808A]">Interface Body</div><div className="text-base font-semibold mt-0.5">Plus Jakarta Sans</div></div>
              <div><div className="text-[#85808A]">ISBN &amp; Ledgers</div><div className="font-mono text-sm font-semibold mt-1">JetBrains Mono</div></div>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <img src={IMAGE_ASSETS.coverClassics} alt="Classic cover art" referrerPolicy="no-referrer" className="w-full h-44 object-cover rounded-2xl border border-[#F0DCE5]" />
            <img src={IMAGE_ASSETS.coverFantasy} alt="Fantasy cover art" referrerPolicy="no-referrer" className="w-full h-44 object-cover rounded-2xl border border-[#F0DCE5]" />
            <img src={IMAGE_ASSETS.coverMystery} alt="Mystery cover art" referrerPolicy="no-referrer" className="w-full h-44 object-cover rounded-2xl border border-[#F0DCE5]" />
            <img src={IMAGE_ASSETS.coverScience} alt="Science cover art" referrerPolicy="no-referrer" className="w-full h-44 object-cover rounded-2xl border border-[#F0DCE5]" />
          </div>
        </div>
      ),
    },
    {
      id: 5,
      kicker: 'Frontend Modules',
      title: '16 Integrated Functional Pages',
      speakerNotes:
        'Every navigation item in the sidebar maps to a fully functional screen with real validation, search, filtering, modals, and live state updates — zero dead links or placeholder buttons.',
      render: () => (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
          {[
            ['Login & Sign Up', 'Google Auth, email/password, role preview'],
            ['Admin Dashboard', '10 live KPIs, 6 Chart.js charts, activity feed'],
            ['Books Collection', 'Grid/table views, pagination, copy barcodes'],
            ['Categories', 'CRUD taxonomy across shelf zones'],
            ['Authors', 'Bios, nationality, many-to-many titles'],
            ['Publishers', 'Publishing houses, contact info & linked books'],
            ['Members Directory', '32 patrons, tiers, profile drawer & limits'],
            ['Borrow Books', 'Copy selection, limit checks, 14-day due date'],
            ['Return Books', 'Auto overdue calculation & queue promotion'],
            ['Reservations', 'FIFO queue with Pending/Available/Collected'],
            ['Overdue Tracker', 'Late loan dashboard with instant check-in'],
            ['Fines & Payments', 'PKR ledger, partial/full receipts, waivers'],
            ['Reports (10 Tabs)', 'Category filters, charts & CSV exports'],
            ['Staff Management', 'Admin, Librarian & Member permissions'],
            ['Activity History', 'Searchable chronological audit trail'],
            ['Database & Models', 'Live Flask-SQLAlchemy schema blueprint'],
          ].map(([name, desc]) => (
            <div key={name} className="bg-white rounded-2xl border border-[#F0DCE5] p-4 space-y-1">
              <div className="font-semibold text-[#34313A]">{name}</div>
              <p className="text-[11px] text-[#6F6976] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 6,
      kicker: 'Backend Engineering',
      title: 'Clean Modular Flask Structure',
      speakerNotes:
        'Rather than placing everything in one Python script, the Flask backend in rosewood_library/ separates configuration, ORM models, business services, authentication routes, templates, seeding scripts, and automated tests.',
      render: () => (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <pre className="lg:col-span-6 bg-[#24181E] text-[#FCEAF1] rounded-2xl p-5 font-mono text-xs leading-relaxed overflow-x-auto">{`rosewood_library/
├── config.py                # PostgreSQL + security config
├── run.py                   # Flask entry & shell context
├── requirements.txt         # Flask, SQLAlchemy, psycopg3
├── .env.example             # Environment variable template
├── app/
│   ├── __init__.py          # App factory, Migrate, CSRF
│   ├── models.py            # 15 normalized ORM models
│   ├── services/
│   │   └── library_service.py  # Atomic borrow/return/fine logic
│   ├── routes/
│   │   └── auth.py          # Flask-Login & RBAC decorator
│   └── templates/auth/
│       └── login.html       # Bootstrap 5 Jinja2 login
├── scripts/
│   └── seed_database.py     # Roles, books, copies, members
└── tests/
    └── test_models.py       # Pytest integrity checks`}</pre>
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-[#F0DCE5] p-5 space-y-2 text-xs text-[#524D59]">
              <h3 className="font-display text-lg font-semibold text-[#34313A]">Key Engineering Patterns</h3>
              <p><strong>Application Factory:</strong> <code className="font-mono text-[#8F4D57]">create_app()</code> cleanly supports development, production, and testing configs.</p>
              <p><strong>Row-Level Locking:</strong> <code className="font-mono text-[#8F4D57]">SELECT ... FOR UPDATE</code> prevents race conditions when issuing or returning copies.</p>
              <p><strong>Decimal Precision:</strong> All PKR fines and payments use <code className="font-mono text-[#8F4D57]">NUMERIC(10, 2)</code> instead of floating-point numbers.</p>
              <p><strong>Environment Isolation:</strong> Secrets stay inside <code className="font-mono text-[#8F4D57]">.env</code>; <code className="font-mono text-[#8F4D57]">.env.example</code> carries safe placeholders only.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 7,
      kicker: 'Relational Database Design',
      title: '15 Normalized PostgreSQL Tables',
      speakerNotes:
        'Our schema follows Third Normal Form (3NF) to avoid duplicate data. Notably, Book stores title metadata while BookCopy stores each individual barcoded copy so we can trace exactly which copy was lent, damaged, reserved, or returned.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            ['roles & users', 'RBAC roles linked 1:N to hashed user accounts'],
            ['categories & publishers', 'Lookup tables linked 1:N to books'],
            ['authors & book_authors', 'M:N junction supporting co-authored books'],
            ['books', 'Unique ISBN, copy bounds check & status enum'],
            ['book_copies', 'Unique barcode per physical copy (CASCADE)'],
            ['members', 'Tiers (Student/Regular/Premium/Faculty) & limits'],
            ['borrow_records', 'Partial unique index prevents double-lending'],
            ['reservations', 'FIFO index on (book_id, status, date)'],
            ['fines & payments', '1:1 loan→fine, 1:N fine→payments (partial pay)'],
          ].map(([tbl, rel]) => (
            <div key={tbl} className="bg-white rounded-2xl border border-[#F0DCE5] p-4">
              <div className="font-mono font-semibold text-[#8F4D57]">{tbl}</div>
              <p className="text-[11px] text-[#6F6976] mt-1 leading-relaxed">{rel}</p>
            </div>
          ))}
          <div className="md:col-span-2 lg:col-span-3 bg-[#FFF5F9] rounded-2xl border border-[#F0DCE5] p-4 text-xs text-[#524D59]">
            <strong>Critical Database Constraints:</strong>{' '}
            <code className="font-mono text-[#8F4D57]">available_copies &gt;= 0 AND available_copies &lt;= total_copies</code> ·{' '}
            <code className="font-mono text-[#8F4D57]">paid_amount_pkr &lt;= amount_pkr</code> ·{' '}
            <code className="font-mono text-[#8F4D57]">UNIQUE(book_copy_id) WHERE status IN (&apos;Borrowed&apos;, &apos;Overdue&apos;)</code>
          </div>
        </div>
      ),
    },
    {
      id: 8,
      kicker: 'Core Workflows',
      title: 'Borrowing, Returns, Fines & Reservations',
      speakerNotes:
        'Let us walk through what happens under the hood during a return: the copy is unlocked, overdue days are computed against the due date, a Rs. 20/day fine is assessed if late, and if another member is waiting in the FIFO queue, the copy automatically moves to Reserved for them.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-semibold text-[#34313A]">
              <ArrowRightLeft className="w-5 h-5 text-[#B76E79]" /> Book Issue Pipeline
            </div>
            <ol className="space-y-2 text-xs text-[#524D59] list-decimal list-inside leading-relaxed">
              <li>Verify member is <strong>Active</strong> and membership is not expired.</li>
              <li>Confirm active loans are below member’s tier limit (4 / 5 / 8 / 12).</li>
              <li>Verify chosen physical copy barcode status is <strong>Available</strong>.</li>
              <li>Calculate due date automatically (default +14 days).</li>
              <li>Insert loan, flip copy to <strong>Borrowed</strong> &amp; log audit event atomically.</li>
            </ol>
          </div>
          <div className="bg-white rounded-2xl border border-[#F0DCE5] p-6 space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-semibold text-[#34313A]">
              <BarChart3 className="w-5 h-5 text-[#B76E79]" /> Return &amp; Fine Pipeline
            </div>
            <ol className="space-y-2 text-xs text-[#524D59] list-decimal list-inside leading-relaxed">
              <li>Block duplicate return if status is already <strong>Returned</strong>.</li>
              <li>Compute overdue days: <code className="font-mono">max(0, return - due)</code>.</li>
              <li>Assess PKR fine automatically at <strong>Rs. 20 / day</strong> (configurable).</li>
              <li>Check oldest <strong>Pending</strong> reservation in FIFO queue.</li>
              <li>Auto-hold copy as <strong>Reserved</strong> or restore to <strong>Available</strong>.</li>
            </ol>
          </div>
          <div className="md:col-span-2 bg-[#FFF5F9] rounded-2xl border border-[#F0DCE5] p-4 flex flex-wrap justify-between gap-4 text-xs tabular-nums">
            <span>Available copies right now: <strong>{availableCopies}</strong></span>
            <span>Active open loans: <strong>{activeLoans}</strong></span>
            <span>Configured loan period: <strong>{db.settings.defaultLoanDays} days</strong></span>
            <span>Daily fine rate: <strong>{formatPkr(db.settings.dailyFineRatePkr)} / day</strong></span>
          </div>
        </div>
      ),
    },
    {
      id: 9,
      kicker: 'Security & Cloud Sync',
      title: 'Authentication & Hardened Access Rules',
      speakerNotes:
        'Security is enforced on both layers: the Flask backend uses scrypt password hashing, Flask-WTF CSRF tokens, and HttpOnly cookies. The live web app also connects Firebase Google Sign-In and deployed Firestore rules that isolate member PII strictly to admins.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          {[
            {
              title: 'Password & Session Security',
              items: [
                'scrypt password hashing (never plaintext)',
                'Flask-WTF CSRF tokens on forms',
                'HttpOnly & SameSite session cookies',
                'Safe redirect validation on login',
              ],
            },
            {
              title: 'Role-Based Access Control',
              items: [
                'Admin: full system, staff & settings',
                'Librarian: catalog, loans, fines & reports',
                'Member: catalog browse & own reservations',
                'Server-verified Firebase email check',
              ],
            },
            {
              title: 'Hardened Firestore Rules',
              items: [
                'Default-deny catch-all safety net',
                'Strict hasAll/hasOnly schema blueprints',
                'PII isolated (/members admin-only)',
                'Immutable append-only activity logs',
              ],
            },
          ].map((card) => (
            <div key={card.title} className="bg-white rounded-2xl border border-[#F0DCE5] p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#34313A]">{card.title}</h3>
              <ul className="space-y-2 text-[#524D59]">
                {card.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6E4E] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 10,
      kicker: 'Quality Assurance & Testing',
      title: 'Validation, Tests & Edge-Case Handling',
      speakerNotes:
        'We wrote automated pytest tests in rosewood_library/tests/test_models.py to verify relational constraints and transaction guards, and verified our live TypeScript build, lint checks, and Firestore security rules via ESLint.',
      render: () => (
        <div className="bg-white rounded-2xl border border-[#F0DCE5] overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#FFF5F9] border-b border-[#F0DCE5] text-left text-[#6F6976]">
              <tr>
                <th className="py-3 px-4 font-semibold">Scenario Tested</th>
                <th className="py-3 px-4 font-semibold">Protection Layer</th>
                <th className="py-3 px-4 font-semibold">Expected Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E8EE] text-[#34313A]">
              <tr><td className="py-3 px-4">Duplicate ISBN creation</td><td className="py-3 px-4 font-mono text-[#8F4D57]">UNIQUE constraint + UI check</td><td className="py-3 px-4">Rejected with clear message</td></tr>
              <tr><td className="py-3 px-4">Borrowing beyond member limit</td><td className="py-3 px-4 font-mono text-[#8F4D57]">library_service.py</td><td className="py-3 px-4">Blocked; limit displayed</td></tr>
              <tr><td className="py-3 px-4">Returning same loan twice</td><td className="py-3 px-4 font-mono text-[#8F4D57]">Status guard + test suite</td><td className="py-3 px-4">Raises LibraryError cleanly</td></tr>
              <tr><td className="py-3 px-4">Late return (e.g. 3 days)</td><td className="py-3 px-4 font-mono text-[#8F4D57]">Auto fine calculator</td><td className="py-3 px-4">Creates Rs. 60.00 fine record</td></tr>
              <tr><td className="py-3 px-4">Overpaying a fine balance</td><td className="py-3 px-4 font-mono text-[#8F4D57]">CHECK paid &lt;= amount</td><td className="py-3 px-4">Rejected before commit</td></tr>
              <tr><td className="py-3 px-4">Unauthorized PII / admin write</td><td className="py-3 px-4 font-mono text-[#8F4D57]">firestore.rules (ESLint clean)</td><td className="py-3 px-4">PERMISSION_DENIED</td></tr>
            </tbody>
          </table>
        </div>
      ),
    },
    {
      id: 11,
      kicker: 'Live Demonstration Script',
      title: 'Step-by-Step Demo Walkthrough',
      speakerNotes:
        'During the live presentation, follow these six steps in order so evaluators see authentication, analytics, CRUD, transactional circulation, PKR payments, and database schema inspection in under four minutes.',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {[
            ['Step 1 · Login Page', 'Show split-screen editorial sign-in, Google Auth button & Admin/Librarian/Member roles.'],
            ['Step 2 · Dashboard', 'Highlight 10 live KPIs and 6 Chart.js charts (borrowing, genres, growth, copies, fines).'],
            ['Step 3 · Add a Book', 'Open Books Collection → Add New Book → inspect generated RW-CP barcodes.'],
            ['Step 4 · Issue & Return', 'Borrow a copy, watch KPIs update, return an overdue title to trigger Rs. 20/day fine.'],
            ['Step 5 · Fines & CSV', 'Record a partial PKR payment, then export a report CSV from Reports & Analytics.'],
            ['Step 6 · Backend Code', 'Open Database & Models tab to walk through SQLAlchemy models & PostgreSQL setup.'],
          ].map(([step, detail]) => (
            <div key={step} className="bg-white rounded-2xl border border-[#F0DCE5] p-5 space-y-1.5">
              <div className="font-display text-base font-semibold text-[#8F4D57]">{step}</div>
              <p className="text-[#524D59] leading-relaxed">{detail}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 12,
      kicker: 'Conclusion',
      title: 'Thank You & Questions',
      speakerNotes:
        'To summarize, Libra Management System combines an elevated pink editorial interface with rigorous relational database engineering, live analytics, role-based authentication, and thorough validation. I am happy to answer any questions about the frontend, backend, or database design.',
      render: () => (
        <div className="h-full min-h-[380px] rounded-2xl rose-subtle-gradient border border-[#F0DCE5] flex flex-col items-center justify-center text-center p-10 space-y-5">
          <div className="w-14 h-14 rounded-2xl rose-gradient-btn flex items-center justify-center shadow-sm">
            <BookOpen className="w-7 h-7 text-white" />
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#34313A]">Thank You</h2>
          <p className="text-sm sm:text-base text-[#524D59] max-w-xl leading-relaxed">
            <strong>Libra Management System</strong> — Built with React, Chart.js, Python Flask, SQLAlchemy, PostgreSQL, and Cloud Firestore.
          </p>
          <div className="pt-4 border-t border-[#E6D1DB] text-xs text-[#6F6976] flex flex-wrap justify-center gap-x-4 gap-y-1">
            <span>Future Roadmap: Email overdue reminders</span>
            <span aria-hidden="true">·</span>
            <span>Barcode scanner input</span>
            <span aria-hidden="true">·</span>
            <span>Online fine payment gateway</span>
          </div>
        </div>
      ),
    },
  ];

  const current = slides[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      if (e.key === 'Escape' && fullscreen) setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, slides.length]);

  return (
    <div className={fullscreen ? 'fixed inset-0 z-50 bg-[#FFF9FB] p-6 overflow-y-auto flex flex-col' : 'space-y-5'}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#34313A]">Presentation Slides</h1>
          <p className="text-xs text-[#6F6976] mt-0.5 tabular-nums">
            Slide {index + 1} of {slides.length} · Use arrow keys or click Next/Prev to present
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              showNotes ? 'bg-[#FCEAF1] border-[#D98EAA] text-[#8F4D57]' : 'bg-white border-[#F0DCE5] text-[#524D59]'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" /> Speaker Notes
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#F0DCE5] bg-white hover:bg-[#FFF5F9] text-xs font-semibold text-[#524D59] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 rose-gradient-btn px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {fullscreen ? 'Exit Fullscreen' : 'Present'}
          </button>
        </div>
      </div>

      {/* Active Slide Canvas */}
      <div className="bg-white rounded-3xl border border-[#F0DCE5] p-6 sm:p-8 shadow-sm flex-1 flex flex-col justify-between min-h-[500px]">
        {current.id !== 1 && (
          <div className="mb-6 pb-4 border-b border-[#F5E8EE] flex items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#8F4D57]">{current.kicker}</div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#34313A] mt-0.5">{current.title}</h2>
            </div>
            <span className="font-mono text-xs text-[#85808A] tabular-nums shrink-0">
              {String(current.id).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
          </div>
        )}
        <div className="flex-1 flex flex-col justify-center">{current.render()}</div>
        <div className="mt-6 pt-4 border-t border-[#F5E8EE] flex items-center justify-between text-xs text-[#85808A] print:hidden">
          <span className="font-display text-[#8F4D57]">Libra Management System</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#F0DCE5] bg-white disabled:opacity-40 cursor-pointer text-[#34313A]"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={index === slides.length - 1}
              onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rose-gradient-btn px-3 py-1.5 rounded-lg disabled:opacity-40 cursor-pointer font-semibold"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Speaker Notes */}
      {showNotes && (
        <div className="bg-[#FFF5F9] rounded-2xl border border-[#F0DCE5] p-4 text-xs text-[#524D59] leading-relaxed print:hidden">
          <span className="font-semibold text-[#8F4D57]">Speaker Notes (Slide {current.id}): </span>
          {current.speakerNotes}
        </div>
      )}

      {/* Slide Strip Jumper */}
      <div className="flex flex-wrap gap-1.5 print:hidden">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setIndex(idx)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
              idx === index ? 'bg-[#B76E79] text-white' : 'bg-white border border-[#F0DCE5] text-[#524D59] hover:bg-[#FCEAF1]'
            }`}
          >
            {s.id}. {s.kicker}
          </button>
        ))}
      </div>
    </div>
  );
};
