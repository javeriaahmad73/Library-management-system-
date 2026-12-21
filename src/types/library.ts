export type RoleName = 'Admin' | 'Librarian' | 'Member';

export type BookStatus = 'Available' | 'Low Stock' | 'Unavailable' | 'Archived';
export type CopyStatus = 'Available' | 'Borrowed' | 'Reserved' | 'Damaged' | 'Lost';
export type CopyCondition = 'New' | 'Good' | 'Fair' | 'Worn' | 'Damaged';
export type MembershipType = 'Student' | 'Regular' | 'Premium' | 'Faculty';
export type MemberStatus = 'Active' | 'Inactive' | 'Expired' | 'Suspended';
export type BorrowStatus = 'Borrowed' | 'Returned' | 'Overdue' | 'Lost';
export type ReservationStatus = 'Pending' | 'Available' | 'Collected' | 'Cancelled' | 'Expired';
export type FineStatus = 'Unpaid' | 'Partial' | 'Paid' | 'Waived';
export type PaymentMethod = 'Cash' | 'Card' | 'Bank Transfer' | 'Online';

export interface UserAccount {
  id: number;
  fullName: string;
  email: string;
  role: RoleName;
  phone: string;
  avatarUrl?: string;
  isActive: boolean;
  memberId?: number;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  shelfZone: string;
}

export interface Author {
  id: number;
  fullName: string;
  nationality: string;
  birthYear: number | null;
  biography: string;
}

export interface Publisher {
  id: number;
  name: string;
  country: string;
  contactEmail: string;
  phone: string;
  website: string;
}

export interface Book {
  id: number;
  bookCode: string;
  isbn: string;
  isDemoIsbn: boolean;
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
  isArchived: boolean;
  dateAdded: string;
}

export interface BookCopy {
  id: number;
  bookId: number;
  barcode: string;
  copyNumber: number;
  status: CopyStatus;
  condition: CopyCondition;
  shelfLocation: string;
  acquiredDate: string;
  notes?: string;
}

export interface Member {
  id: number;
  memberCode: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  membershipType: MembershipType;
  borrowingLimit: number;
  registrationDate: string;
  expiryDate: string;
  status: MemberStatus;
}

export interface BorrowRecord {
  id: number;
  transactionCode: string;
  memberId: number;
  bookId: number;
  bookCopyId: number;
  issuedByName: string;
  returnedByName?: string;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  status: BorrowStatus;
  renewalCount: number;
  notes?: string;
}

export interface Reservation {
  id: number;
  reservationCode: string;
  memberId: number;
  bookId: number;
  assignedCopyId: number | null;
  reservationDate: string;
  expiryDate: string;
  status: ReservationStatus;
  notes?: string;
}

export interface Fine {
  id: number;
  fineCode: string;
  borrowRecordId: number;
  memberId: number;
  overdueDays: number;
  dailyRatePkr: number;
  amountPkr: number;
  paidAmountPkr: number;
  status: FineStatus;
  assessedDate: string;
  settledAt?: string;
  notes?: string;
}

export interface Payment {
  id: number;
  receiptNo: string;
  fineId: number;
  memberId: number;
  receivedByName: string;
  amountPkr: number;
  paymentMethod: PaymentMethod;
  referenceNote?: string;
  paidAt: string;
}

export interface ActivityLog {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  description: string;
  createdAt: string;
}

export interface LibrarySettings {
  libraryName: string;
  defaultLoanDays: number;
  dailyFineRatePkr: number;
  reservationHoldDays: number;
  maxRenewals: number;
  currencySymbol: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'borrow' | 'return' | 'overdue' | 'reservation' | 'payment' | 'member' | 'system';
  createdAt: string;
  read: boolean;
}

export interface LibraryDatabase {
  users: UserAccount[];
  categories: Category[];
  authors: Author[];
  publishers: Publisher[];
  books: Book[];
  copies: BookCopy[];
  members: Member[];
  borrows: BorrowRecord[];
  reservations: Reservation[];
  fines: Fine[];
  payments: Payment[];
  activityLogs: ActivityLog[];
  settings: LibrarySettings;
  notifications: NotificationItem[];
}

export type NavPage =
  | 'dashboard'
  | 'books'
  | 'categories'
  | 'authors'
  | 'publishers'
  | 'members'
  | 'borrow'
  | 'returns'
  | 'reservations'
  | 'overdue'
  | 'fines'
  | 'reports'
  | 'staff'
  | 'activity'
  | 'database'
  | 'slides'
  | 'settings';
