import { z } from "zod";

const envSchema = z.object({
  VITE_APP_NAME: z.string().min(1, "VITE_APP_NAME is required"),
  VITE_APP_ENV: z.enum(["development", "staging", "production"]),
  VITE_SHOW_ERROR_DETAILS: z.enum(["true", "false"]),
  VITE_FIREBASE_API_KEY: z.string().min(1, "VITE_FIREBASE_API_KEY is required"),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().min(1, "VITE_FIREBASE_AUTH_DOMAIN is required"),
  VITE_FIREBASE_PROJECT_ID: z.string().min(1, "VITE_FIREBASE_PROJECT_ID is required"),
  VITE_FIREBASE_STORAGE_BUCKET: z.string().min(1, "VITE_FIREBASE_STORAGE_BUCKET is required"),
  VITE_FIREBASE_MESSAGING_SENDER_ID: z
    .string()
    .min(1, "VITE_FIREBASE_MESSAGING_SENDER_ID is required"),
  VITE_FIREBASE_APP_ID: z.string().min(1, "VITE_FIREBASE_APP_ID is required"),
  VITE_FIREBASE_MEASUREMENT_ID: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

// Validates environment once at module load. Time: O(k) for k schema keys; Space: O(1).
function parseEnvironment(rawEnv: Record<string, unknown>) {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    console.error(
      "Invalid environment configuration:",
      result.error.flatten().fieldErrors,
    );
    throw new Error("Application configuration is invalid.");
  }

  return result.data;
}

const parsedEnv = parseEnvironment(import.meta.env as Record<string, unknown>);

// Object.freeze is shallow; freeze both `firebase` and the root `env` object.
const firebaseConfig = Object.freeze({
  apiKey: parsedEnv.VITE_FIREBASE_API_KEY,
  authDomain: parsedEnv.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: parsedEnv.VITE_FIREBASE_PROJECT_ID,
  storageBucket: parsedEnv.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: parsedEnv.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: parsedEnv.VITE_FIREBASE_APP_ID,
  measurementId: parsedEnv.VITE_FIREBASE_MEASUREMENT_ID,
});

export const env = Object.freeze({
  appName: parsedEnv.VITE_APP_NAME,
  appEnvironment: parsedEnv.VITE_APP_ENV,
  showErrorDetails: parsedEnv.VITE_SHOW_ERROR_DETAILS === "true",
  firebase: firebaseConfig,
});