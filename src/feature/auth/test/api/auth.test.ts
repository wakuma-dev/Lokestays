import {
    describe,
    beforeEach,
    afterEach,
    vi,
    it,
    expect,
} from "vitest";

import {
    createUserWithEmailAndPassword,
    signOut,
} from "firebase/auth";

import { runTransaction } from "firebase/firestore";

import { signup } from "@/feature/auth";

import type { RegisterDataType } from "@/feature/auth";

// Mock Firebase Auth
vi.mock("firebase/auth", () => ({
    createUserWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
}));

// Mock Firestore
vi.mock("firebase/firestore", async (importOriginal) => {
    const actual = await importOriginal<typeof import("firebase/firestore")>();

    return {
        ...actual,
        runTransaction: vi.fn(),
    };
});

describe("signup", () => {
    const registerData: RegisterDataType = {
        fullName: "Wakuma Hailu",
        email: "wakuma@example.com",
        password: "Password123",
        confirmPassword: "Password123",
        initialRole: "guest",
        agreeTerms: true,
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    it("should throw an error when Firebase registration fails", async () => {
        // Arrange
        const firebaseError = new Error("Email already exists");

        vi.mocked(createUserWithEmailAndPassword)
            .mockRejectedValue(firebaseError);

        // Act & Assert
        await expect(signup(registerData))
            .rejects.toThrow("Email already exists");

        // Verify Firebase registration was called
        expect(createUserWithEmailAndPassword)
            .toHaveBeenCalledTimes(1);

        // Profile synchronization should never happen
        expect(runTransaction)
            .not.toHaveBeenCalled();

        // User should not be signed out
        expect(signOut)
            .not.toHaveBeenCalled();
    });
});