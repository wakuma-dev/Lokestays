import {
  getDocs,
  collection,
  doc,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";

import { db } from "@/lib/firebase/firestore";
import { storage } from "@/lib/firebase/storage";

const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface CreateReservationRequestInput {
  propertyId: string;
  hostId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  totalAmount: number;
  paymentProvider: string;
  paymentAccount: string;
  paymentProof: File;
}

export interface ReservationRequestRecord {
  id: string;
  propertyId: string;
  hostId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestCount: number;
  totalAmount: number;
  currency: "ETB";
  paymentProvider: string;
  paymentAccount: string;
  paymentProofPath: string;
  status: "payment_submitted" | "confirmed" | "declined";
  createdAt: Date;
}

function getNightCount(checkIn: string, checkOut: string): number {
  const [checkInYear, checkInMonth, checkInDay] = checkIn
    .split("-")
    .map(Number);
  const [checkOutYear, checkOutMonth, checkOutDay] = checkOut
    .split("-")
    .map(Number);
  const start = Date.UTC(checkInYear, checkInMonth - 1, checkInDay);
  const end = Date.UTC(checkOutYear, checkOutMonth - 1, checkOutDay);
  return (end - start) / 86_400_000;
}

export async function createReservationRequest(
  input: CreateReservationRequestInput,
): Promise<void> {
  if (
    !input.propertyId.trim() ||
    !input.hostId.trim() ||
    !input.guestId.trim() ||
    !input.paymentAccount.trim()
  ) {
    throw new Error("Reservation details are incomplete.");
  }

  const nights = getNightCount(input.checkIn, input.checkOut);

  if (!Number.isInteger(nights) || nights < 1) {
    throw new Error("Choose a valid check-in and check-out date.");
  }

  if (!Number.isInteger(input.guestCount) || input.guestCount < 1) {
    throw new Error("Choose at least one guest.");
  }

  if (
    !Number.isSafeInteger(input.totalAmount) ||
    input.totalAmount < 1
  ) {
    throw new Error("The reservation total is invalid.");
  }

  if (!ALLOWED_PROOF_TYPES.has(input.paymentProof.type)) {
    throw new Error("Upload a JPG, PNG, or WebP payment screenshot.");
  }

  if (
    input.paymentProof.size < 1 ||
    input.paymentProof.size > MAX_PROOF_SIZE_BYTES
  ) {
    throw new Error("The payment screenshot must be under 5 MB.");
  }

  const requestId = crypto.randomUUID();
  const fileExtension = input.paymentProof.type.split("/")[1];
  const proofPath =
    `payment-proofs/${input.propertyId}/${input.guestId}/` +
    `${requestId}.${fileExtension}`;
  const proofRef = ref(storage, proofPath);

  await uploadBytes(proofRef, input.paymentProof, {
    contentType: input.paymentProof.type,
    customMetadata: {
      propertyId: input.propertyId,
      guestId: input.guestId,
      requestId,
    },
  });

  try {
    await setDoc(doc(collection(db, "reservationRequests"), requestId), {
      requestId,
      propertyId: input.propertyId,
      hostId: input.hostId,
      guestId: input.guestId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights,
      guestCount: input.guestCount,
      totalAmount: input.totalAmount,
      currency: "ETB",
      paymentProvider: input.paymentProvider,
      paymentAccount: input.paymentAccount,
      paymentProofPath: proofPath,
      status: "payment_submitted",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error: unknown) {
    try {
      await deleteObject(proofRef);
    } catch (cleanupError: unknown) {
      console.error(
        "Failed to clean up an unlinked payment screenshot:",
        cleanupError,
      );
    }

    throw error;
  }
}

export async function getReservationRequestsForHost(
  hostId: string,
): Promise<ReservationRequestRecord[]> {
  if (!hostId.trim()) {
    throw new Error("A valid host ID is required.");
  }

  const snapshot = await getDocs(
    query(
      collection(db, "reservationRequests"),
      where("hostId", "==", hostId),
    ),
  );

  return snapshot.docs.map((document) => {
    const data = document.data();

    if (
      typeof data.propertyId !== "string" ||
      typeof data.hostId !== "string" ||
      typeof data.guestId !== "string" ||
      typeof data.checkIn !== "string" ||
      typeof data.checkOut !== "string" ||
      typeof data.nights !== "number" ||
      typeof data.guestCount !== "number" ||
      typeof data.totalAmount !== "number" ||
      data.currency !== "ETB" ||
      typeof data.paymentProvider !== "string" ||
      typeof data.paymentAccount !== "string" ||
      typeof data.paymentProofPath !== "string" ||
      !["payment_submitted", "confirmed", "declined"].includes(data.status) ||
      !(data.createdAt instanceof Date) &&
        typeof data.createdAt?.toDate !== "function"
    ) {
      throw new Error(
        `Reservation request ${document.id} contains invalid data.`,
      );
    }

    return {
      id: document.id,
      propertyId: data.propertyId,
      hostId: data.hostId,
      guestId: data.guestId,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      nights: data.nights,
      guestCount: data.guestCount,
      totalAmount: data.totalAmount,
      currency: data.currency,
      paymentProvider: data.paymentProvider,
      paymentAccount: data.paymentAccount,
      paymentProofPath: data.paymentProofPath,
      status: data.status,
      createdAt:
        data.createdAt instanceof Date
          ? data.createdAt
          : data.createdAt.toDate(),
    };
  });
}

export async function getReservationPaymentProofUrl(
  proofPath: string,
): Promise<string> {
  if (!proofPath.startsWith("payment-proofs/")) {
    throw new Error("Invalid payment screenshot path.");
  }

  return getDownloadURL(ref(storage, proofPath));
}

export async function updateReservationRequestStatus(
  requestId: string,
  status: "confirmed" | "declined",
): Promise<void> {
  if (!requestId.trim()) {
    throw new Error("A valid reservation request ID is required.");
  }

  await updateDoc(doc(db, "reservationRequests", requestId), {
    status,
    updatedAt: serverTimestamp(),
  });
}
