import { vi } from "vitest";
import type { Analytics } from "firebase/analytics";
import type { FirebaseApp, FirebaseOptions } from "firebase/app";
import type { Auth, User } from "firebase/auth";
export interface MockAuthState {
    currentUser: User | null;
    app: FirebaseApp;
    name: string;
    config: Record<string, unknown>;
}
export const mockFirebaseApp: FirebaseApp = {
    name: "[DEFAULT]",
    options: {} as FirebaseOptions,
    automaticDataCollectionEnabled: false,
}
export const mockAnalytics = {} as Analytics;
export const mockAuth: MockAuthState = {
    currentUser: null,
    app: mockFirebaseApp,
    name: "[DEFAULT]",
    config: {}
}
export const MockGoogleAuthProvider = vi.fn<() => Record<string, never>>(
    () => ({})
);
export const MockFacebookAuthProvider = vi.fn<() => Record<string, never>>(
    () => ({})
);
export const mockGetAuth = vi.fn<() => Auth>(() => mockAuth as unknown as Auth);
export const mockGetApps = vi.fn<() => FirebaseApp[]>(() => []);
export const mockGetApp = vi.fn<() => FirebaseApp>(() => mockFirebaseApp);
export const mockInitializeApp = vi.fn<(options?: FirebaseOptions) => FirebaseApp>(() => mockFirebaseApp);
export const mockGetAnalytics = vi.fn<() => Analytics>(() => mockAnalytics);
export const mockIsSupported = vi.fn<() => Promise<boolean>>(() => Promise.resolve(false));
export function resetFirebaseMocks(): void {
  mockAuth.currentUser = null;
  MockGoogleAuthProvider.mockClear();
  MockFacebookAuthProvider.mockClear();
  mockGetAuth.mockReset().mockReturnValue(mockAuth as unknown as Auth);
  mockGetApps.mockReset().mockReturnValue([]);
  mockGetApp.mockReset().mockReturnValue(mockFirebaseApp);
  mockInitializeApp.mockReset().mockReturnValue(mockFirebaseApp);
  mockGetAnalytics.mockReset().mockReturnValue(mockAnalytics);
  mockIsSupported.mockReset().mockResolvedValue(false);
}
export function setMockAuthUser(user: Partial<User> | null): void {
    mockAuth.currentUser = user as User | null;
}
export function registerFirebaseModuleMocks(): void {
    vi.mock("firebase/app", () => ({
    initializeApp: mockInitializeApp,
    getApps: mockGetApps,
    getApp: mockGetApp,
  }));
  vi.mock("firebase/auth", () => ({
    getAuth: mockGetAuth,
    GoogleAuthProvider: MockGoogleAuthProvider,
    FacebookAuthProvider: MockFacebookAuthProvider
  }));
  vi.mock("firebase/analytics", () => ({
    getAnalytics: mockGetAnalytics,
    isSupported: mockIsSupported,
  }));
}