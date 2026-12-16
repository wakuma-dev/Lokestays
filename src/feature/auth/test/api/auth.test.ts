import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
  type UserCredential,
} from "firebase/auth";
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  type DocumentSnapshot,
  type Transaction,
} from "firebase/firestore";
import { facebookProvider, googleProvider } from "@/lib/firebase/auth";
import { db } from "@/lib/firebase/firestore";
import {
  handleAuthRedirectResult,
  login,
  loginWithFacebook,
  loginWithFacebookRedirect,
  loginWithGoogle,
  loginWithGoogleRedirect,
  loginWithProvider,
  logout,
  signup,
} from "@/feature/auth/api/auth.api";
import type { LoginDataType, RegisterDataType } from "@/feature/auth";

const mockAuth = vi.hoisted(() => ({
  currentUser: null as unknown,
}));

vi.mock("@/lib/firebase/auth", () => ({
  auth: mockAuth,
  googleProvider: { providerId: "google.com" },
  facebookProvider: { providerId: "facebook.com" },
}));
vi.mock("@/lib/firebase/firestore/", () => ({
  db: { type: "mock-firestore" },
}));
vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...actual,
    doc: vi.fn((_db, collectionName: string, id: string) => ({
      path: `${collectionName}/${id}`,
    })),
    runTransaction: vi.fn(),
    getDoc: vi.fn(),
    serverTimestamp: vi.fn(() => "MOCK_SERVER_TIMESTAMP"),
  };
});

const createMockUser = (overrides: Partial<User> = {}): User =>
  ({
    uid: "user-123",
    email: "wakuma@example.com",
    displayName: "Wakuma Hailu",
    ...overrides,
  }) as User;

const createMockCredential = (user: User): UserCredential =>
  ({
    user,
    providerId: "password",
    operationType: "signIn",
  }) as UserCredential;

const createMockDocSnapshot = (
  exists: boolean,
  data?: Record<string, unknown>,
): DocumentSnapshot =>
  ({
    exists: () => exists,
    data: () => data,
  }) as unknown as DocumentSnapshot;

const registerData: RegisterDataType = {
  fullName: "Wakuma Hailu",
  email: "  wakuma@example.com  ",
  password: "Password123",
  confirmPassword: "Password123",
  initialRole: "guest",
  agreeTerms: true,
};
const loginData: LoginDataType = {
  email: "  wakuma@example.com  ",
  password: "Password123",
};
let mockTransaction: {
  get: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.currentUser = null;
  mockTransaction = {
    get: vi.fn(),
    set: vi.fn(),
  };
  vi.mocked(runTransaction).mockImplementation(async (_firestore, callback) => {
    mockTransaction.get
      .mockResolvedValueOnce(createMockDocSnapshot(false))
      .mockResolvedValueOnce(createMockDocSnapshot(false));
    return callback(mockTransaction as unknown as Transaction);
  });
  vi.mocked(getDoc).mockResolvedValue(
    createMockDocSnapshot(true, { status: "active" }),
  );
  vi.mocked(signOut).mockResolvedValue(undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("signup", () => {
  it("throws when Firebase registration fails", async () => {
    vi.mocked(createUserWithEmailAndPassword).mockRejectedValue(
      new Error("Email already exists"),
    );

    await expect(signup(registerData)).rejects.toThrow("Email already exists");
    expect(createUserWithEmailAndPassword).toHaveBeenCalledTimes(1);
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth,
      "wakuma@example.com",
      "Password123",
    );
    expect(runTransaction).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });
  it("creates user and public host profile documents and signs out", async () => {
    vi.mocked(createUserWithEmailAndPassword).mockResolvedValue(
      createMockCredential(createMockUser({ displayName: null })),
    );

    await signup(registerData);

    expect(doc).toHaveBeenCalledWith(db, "users", "user-123");
    expect(doc).toHaveBeenCalledWith(db, "publicHostProfiles", "user-123");
    expect(serverTimestamp).toHaveBeenCalled();
    expect(mockTransaction.set).toHaveBeenCalledTimes(2);
    expect(signOut).toHaveBeenCalledWith(mockAuth);
  });
  it("throws when profile sync fails due to missing email", async () => {
    vi.mocked(createUserWithEmailAndPassword).mockResolvedValue(
      createMockCredential(createMockUser({ email: null })),
    );

    await expect(signup(registerData)).rejects.toThrow(
      "An email address is required to create a user profile.",
    );
    expect(runTransaction).not.toHaveBeenCalled();
  });
});

describe("login", () => {
  it("authenticates, syncs profile, validates status, and returns the user", async () => {
    const mockUser = createMockUser();
    vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
      createMockCredential(mockUser),
    );

    await expect(login(loginData)).resolves.toBe(mockUser);
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth,
      "wakuma@example.com",
      "Password123",
    );
  });
  it("signs out when the account is suspended", async () => {
    vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
      createMockCredential(createMockUser()),
    );
    vi.mocked(getDoc).mockResolvedValue(
      createMockDocSnapshot(true, { status: "suspended" }),
    );

    await expect(login(loginData)).rejects.toThrow(
      "Your account has been suspended.",
    );
    expect(signOut).toHaveBeenCalledWith(mockAuth);
  });
  it("throws when the profile does not exist", async () => {
    vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
      createMockCredential(createMockUser()),
    );
    vi.mocked(getDoc).mockResolvedValue(createMockDocSnapshot(false));

    await expect(login(loginData)).rejects.toThrow(
      "User profile does not exist.",
    );
  });
});

describe("provider and redirect authentication", () => {
  it("logs in through Google and Facebook providers", async () => {
    const googleUser = createMockUser({ uid: "google-user" });
    const facebookUser = createMockUser({ uid: "facebook-user" });
    vi.mocked(signInWithPopup)
      .mockResolvedValueOnce(createMockCredential(googleUser))
      .mockResolvedValueOnce(createMockCredential(facebookUser));

    await expect(loginWithGoogle()).resolves.toBe(googleUser);
    await expect(loginWithFacebook()).resolves.toBe(facebookUser);
  });
  it("supports a custom default role", async () => {
    const hostUser = createMockUser({ uid: "host-user" });
    vi.mocked(signInWithPopup).mockResolvedValue(
      createMockCredential(hostUser),
    );

    await expect(
      loginWithProvider(googleProvider, "host"),
    ).resolves.toBe(hostUser);
  });
  it("triggers Google and Facebook redirects", async () => {
    await loginWithGoogleRedirect();
    await loginWithFacebookRedirect();

    expect(signInWithRedirect).toHaveBeenNthCalledWith(
      1,
      mockAuth,
      googleProvider,
    );
    expect(signInWithRedirect).toHaveBeenNthCalledWith(
      2,
      mockAuth,
      facebookProvider,
    );
  });
  it("returns null without a redirect result", async () => {
    vi.mocked(getRedirectResult).mockResolvedValue(null);

    await expect(handleAuthRedirectResult()).resolves.toBeNull();
  });
  it("syncs and validates a redirect credential", async () => {
    const redirectUser = createMockUser({ uid: "redirect-user" });
    vi.mocked(getRedirectResult).mockResolvedValue(
      createMockCredential(redirectUser),
    );

    await expect(handleAuthRedirectResult()).resolves.toBe(redirectUser);
  });
});

describe("logout", () => {
  it("calls signOut with auth", async () => {
    await logout();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith(mockAuth);
  });
});
