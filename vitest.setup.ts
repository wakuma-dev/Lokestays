import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

vi.stubEnv("VITE_APP_NAME", "LokeStays Test");
vi.stubEnv("VITE_APP_ENV", "development");
vi.stubEnv("VITE_SHOW_ERROR_DETAILS", "false");
vi.stubEnv("VITE_FIREBASE_API_KEY", "test-api-key");
vi.stubEnv("VITE_FIREBASE_AUTH_DOMAIN", "test-project.firebaseapp.com");
vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "test-project");
vi.stubEnv("VITE_FIREBASE_STORAGE_BUCKET", "test-project.appspot.com");
vi.stubEnv("VITE_FIREBASE_MESSAGING_SENDER_ID", "1234567890");
vi.stubEnv("VITE_FIREBASE_APP_ID", "1:1234567890:web:abcdef123456");
vi.stubEnv("VITE_FIREBASE_MEASUREMENT_ID", "G-TEST123456");

afterEach(() => {
  cleanup();
});