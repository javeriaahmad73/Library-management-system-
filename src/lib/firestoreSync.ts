import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { Book, LibrarySettings, Member } from '../types/library';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'javeriaahmad1237@gmail.com';

export async function ensureUserProfile(fullName: string, email: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName: fullName.slice(0, 120) || 'Reader',
        email: email.slice(0, 160),
        role: 'Member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncSettingsToCloud(settings: LibrarySettings): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.email !== BOOTSTRAPPED_ADMIN_EMAIL || !auth.currentUser?.emailVerified) return;
  const path = 'library_settings/default';
  try {
    const snap = await getDoc(doc(db, 'library_settings', 'default'));
    const payload = {
      libraryName: settings.libraryName.slice(0, 120),
      defaultLoanDays: Math.min(90, Math.max(1, Math.round(settings.defaultLoanDays))),
      dailyFineRatePkr: Math.min(1000, Math.max(0, Number(settings.dailyFineRatePkr))),
      reservationHoldDays: Math.min(30, Math.max(1, Math.round(settings.reservationHoldDays))),
      maxRenewals: Math.min(10, Math.max(0, Math.round(settings.maxRenewals))),
      currencySymbol: settings.currencySymbol.slice(0, 10),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(doc(db, 'library_settings', 'default'), payload);
    } else {
      await setDoc(doc(db, 'library_settings', 'default'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncBookToCloud(book: Book): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.email !== BOOTSTRAPPED_ADMIN_EMAIL || !auth.currentUser?.emailVerified) return;
  const docId = book.bookCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `books/${docId}`;
  try {
    const ref = doc(db, 'books', docId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: book.title.slice(0, 220),
        isbn: book.isbn.slice(0, 24),
        isDemoIsbn: Boolean(book.isDemoIsbn),
        categoryId: book.categoryId,
        publisherId: book.publisherId,
        publicationYear: book.publicationYear,
        language: (book.language || 'English').slice(0, 50),
        edition: (book.edition || 'Standard').slice(0, 60),
        pageCount: Math.max(1, book.pageCount),
        shelfNumber: (book.shelfNumber || 'S-01').slice(0, 32),
        sectionLocation: (book.sectionLocation || 'Zone A').slice(0, 80),
        description: (book.description || '').slice(0, 2000),
        isArchived: Boolean(book.isArchived),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        bookCode: book.bookCode.slice(0, 32),
        isbn: book.isbn.slice(0, 24),
        isDemoIsbn: Boolean(book.isDemoIsbn),
        title: book.title.slice(0, 220),
        categoryId: book.categoryId,
        publisherId: book.publisherId,
        publicationYear: book.publicationYear,
        language: (book.language || 'English').slice(0, 50),
        edition: (book.edition || 'Standard').slice(0, 60),
        pageCount: Math.max(1, book.pageCount),
        shelfNumber: (book.shelfNumber || 'S-01').slice(0, 32),
        sectionLocation: (book.sectionLocation || 'Zone A').slice(0, 80),
        description: (book.description || '').slice(0, 2000),
        isArchived: Boolean(book.isArchived),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncMemberToCloud(member: Member): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.email !== BOOTSTRAPPED_ADMIN_EMAIL || !auth.currentUser?.emailVerified) return;
  const docId = member.memberCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `members/${docId}`;
  try {
    const ref = doc(db, 'members', docId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        fullName: member.fullName.slice(0, 120),
        email: member.email.slice(0, 160),
        phone: member.phone.slice(0, 32),
        address: member.address.slice(0, 255),
        membershipType: member.membershipType,
        borrowingLimit: member.borrowingLimit,
        expiryDate: member.expiryDate.slice(0, 20),
        status: member.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        memberCode: member.memberCode.slice(0, 32),
        fullName: member.fullName.slice(0, 120),
        email: member.email.slice(0, 160),
        phone: member.phone.slice(0, 32),
        address: member.address.slice(0, 255),
        membershipType: member.membershipType,
        borrowingLimit: member.borrowingLimit,
        registrationDate: member.registrationDate.slice(0, 20),
        expiryDate: member.expiryDate.slice(0, 20),
        status: member.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logActivityToCloud(
  actorName: string,
  action: string,
  entityType: string,
  description: string,
  entityId?: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `activity_logs/${docId}`;
  try {
    await setDoc(doc(db, 'activity_logs', docId), {
      actorUid: uid,
      actorName: actorName.slice(0, 120),
      action: action.slice(0, 80),
      entityType: entityType.slice(0, 60),
      ...(entityId ? { entityId: entityId.slice(0, 60) } : {}),
      description: description.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadSettingsFromCloud(): Promise<Partial<LibrarySettings> | null> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return null;
  const path = 'library_settings/default';
  try {
    const snap = await getDoc(doc(db, 'library_settings', 'default'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      libraryName: d.libraryName,
      defaultLoanDays: d.defaultLoanDays,
      dailyFineRatePkr: d.dailyFineRatePkr,
      reservationHoldDays: d.reservationHoldDays,
      maxRenewals: d.maxRenewals,
      currencySymbol: d.currencySymbol,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
