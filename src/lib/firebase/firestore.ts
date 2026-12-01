import { initializeFirestore, type Firestore } from "firebase/firestore";
import app from "./config.";

export const db: Firestore = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
