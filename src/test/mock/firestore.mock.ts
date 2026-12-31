import { vi } from "vitest";
import type {
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  Query,
  QueryConstraint,
  QuerySnapshot,
  Transaction,
  Unsubscribe,
  UpdateData,
  WithFieldValue,
  WriteBatch,
} from "firebase/firestore";
export type FirestoreUnsubscribe = Unsubscribe;
export interface MockFirestoreMocks {
  collection: typeof mockCollection;
  doc: typeof mockDoc;
  getDoc: typeof mockGetDoc;
  getDocs: typeof mockGetDocs;
  addDoc: typeof mockAddDoc;
  setDoc: typeof mockSetDoc;
  updateDoc: typeof mockUpdateDoc;
  deleteDoc: typeof mockDeleteDoc;
  query: typeof mockQuery;
  where: typeof mockWhere;
  orderBy: typeof mockOrderBy;
  limit: typeof mockLimit;
  onSnapshot: typeof mockOnSnapshot;
  serverTimestamp: typeof mockServerTimestamp;
  writeBatch: typeof mockWriteBatch;
  runTransaction: typeof mockRunTransaction;
}
export const mockCollection = vi.fn<
  (firestore: Firestore, path: string, ...pathSegments: string[]) => unknown>();
export const mockDoc = vi.fn<
  (firestore: Firestore, path: string, ...pathSegments: string[]) => DocumentReference<DocumentData>>();
export const mockGetDoc = vi.fn<
  (reference: DocumentReference<DocumentData>) => Promise<DocumentSnapshot<DocumentData>>>();
export const mockGetDocs = vi.fn<
  (query: Query<DocumentData>) => Promise<QuerySnapshot<DocumentData>>>();
export const mockAddDoc = vi.fn<
  (reference: unknown, data: WithFieldValue<DocumentData>) => Promise<DocumentReference<DocumentData>>>();
export const mockSetDoc = vi.fn<
  (reference: DocumentReference<DocumentData>, data: WithFieldValue<DocumentData>) => Promise<void>>();
export const mockUpdateDoc = vi.fn<
  (reference: DocumentReference<DocumentData>, data: UpdateData<DocumentData>) => Promise<void>>();
export const mockDeleteDoc = vi.fn<
  (reference: DocumentReference<DocumentData>) => Promise<void>>();
export const mockQuery = vi.fn<
  (query: unknown, ...queryConstraints: QueryConstraint[]) => Query<DocumentData>>();
export const mockWhere = vi.fn<(...args: unknown[]) => QueryConstraint>();
export const mockOrderBy = vi.fn<(...args: unknown[]) => QueryConstraint>();
export const mockLimit = vi.fn<(...args: unknown[]) => QueryConstraint>();
export const mockOnSnapshot = vi.fn<(...args: unknown[]) => Unsubscribe>();
export const mockServerTimestamp = vi.fn<() => unknown>();
export const mockWriteBatch = vi.fn<(firestore: Firestore) => WriteBatch>();
export const mockRunTransaction = vi.fn<
  <T>(firestore: Firestore, updateFunction: (transaction: Transaction) => Promise<T>) => Promise<T>>();
export function resetFirestoreMocks(): void {
const firestoreMockList = [
    mockCollection,
    mockDoc,
    mockGetDoc,
    mockGetDocs,
    mockAddDoc,
    mockSetDoc,
    mockUpdateDoc,
    mockDeleteDoc,
    mockQuery,
    mockWhere,
    mockOrderBy,
    mockLimit,
    mockOnSnapshot,
    mockServerTimestamp,
    mockWriteBatch,
    mockRunTransaction,
  ];
  for(const mockFn of firestoreMockList){
    mockFn.mockReset();
  }
  mockOnSnapshot.mockReturnValue(vi.fn<() => void>());
  mockServerTimestamp.mockReturnValue({ __mockServerTimestamp: true })
}
export function registerFirestoreModuleMocks(): void {
  vi.mock("firebase/firestore", () => ({
    collection: mockCollection,
    doc: mockDoc,
    getDoc: mockGetDoc,
    getDocs: mockGetDocs,
    addDoc: mockAddDoc,
    setDoc: mockSetDoc,
    updateDoc: mockUpdateDoc,
    deleteDoc: mockDeleteDoc,
    query: mockQuery,
    where: mockWhere,
    orderBy: mockOrderBy,
    limit: mockLimit,
    onSnapshot: mockOnSnapshot,
    serverTimestamp: mockServerTimestamp,
    writeBatch: mockWriteBatch,
    runTransaction: mockRunTransaction,
  }));
}