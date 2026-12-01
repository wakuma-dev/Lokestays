import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/feature/auth";
import {
  createReservationRequest,
  getReservationPaymentProofUrl,
  getReservationRequestsForHost,
  updateReservationRequestStatus,
  type ReservationRequestRecord,
} from "@/feature/properties/api/reservation.api";

const PAYMENT_METHODS: Record<
  string,
  { label: string; accountLabel: string; inputType: "tel" | "text" }
> = {
  telebirr: {
    label: "Telebirr",
    accountLabel: "Telebirr phone number",
    inputType: "tel",
  },
  mpesa: {
    label: "M-Pesa",
    accountLabel: "M-Pesa phone number",
    inputType: "tel",
  },
  cbe: {
    label: "Commercial Bank of Ethiopia",
    accountLabel: "CBE account number",
    inputType: "text",
  },
  awash: {
    label: "Awash Bank",
    accountLabel: "Awash Bank account number",
    inputType: "text",
  },
  dashen: {
    label: "Dashen Bank",
    accountLabel: "Dashen Bank account number",
    inputType: "text",
  },
  abyssinia: {
    label: "Bank of Abyssinia",
    accountLabel: "Bank of Abyssinia account number",
    inputType: "text",
  },
};

interface ReservationPanelProps {
  propertyId: string;
  hostId: string;
  guestCapacity: number;
  pricePerNight: number;
  paymentProvider?: string | null;
  paymentAccount?: string | null;
}

interface ReservationDates {
  checkIn: string;
  checkOut: string;
}

function getTodayDate(): string {
  const now = new Date();
  const localDate = new Date(
    now.getTime() - now.getTimezoneOffset() * 60_000,
  );
  return localDate.toISOString().slice(0, 10);
}

function getDayAfter(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1))
    .toISOString()
    .slice(0, 10);
}

function readSavedDates(propertyId: string): ReservationDates {
  try {
    const saved = sessionStorage.getItem("lokestays-reservation-draft");

    if (saved) {
      const parsed: unknown = JSON.parse(saved);

      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "propertyId" in parsed &&
        parsed.propertyId === propertyId &&
        "checkIn" in parsed &&
        typeof parsed.checkIn === "string" &&
        "checkOut" in parsed &&
        typeof parsed.checkOut === "string"
      ) {
        return {
          checkIn: parsed.checkIn,
          checkOut: parsed.checkOut,
        };
      }
    }
  } catch (error: unknown) {
    console.error("Could not restore the reservation dates:", error);
  }

  return { checkIn: "", checkOut: "" };
}

function getNightCount({ checkIn, checkOut }: ReservationDates): number {
  if (!checkIn || !checkOut) {
    return 0;
  }

  const [startYear, startMonth, startDay] = checkIn.split("-").map(Number);
  const [endYear, endMonth, endDay] = checkOut.split("-").map(Number);
  const start = Date.UTC(startYear, startMonth - 1, startDay);
  const end = Date.UTC(endYear, endMonth - 1, endDay);
  const nights = (end - start) / 86_400_000;

  return Number.isInteger(nights) && nights > 0 ? nights : 0;
}

export default function ReservationPanel({
  propertyId,
  hostId,
  guestCapacity,
  pricePerNight,
  paymentProvider,
  paymentAccount,
}: ReservationPanelProps) {
  const user = useAuthStore((state) => state.user);
  const authLoading = useAuthStore((state) => state.loading);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dates, setDates] = useState<ReservationDates>(() =>
    readSavedDates(propertyId),
  );
  const [guestCount, setGuestCount] = useState(1);
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [reviewingRequestId, setReviewingRequestId] = useState("");
  const [hostActionError, setHostActionError] = useState("");
  const hostRequestsQuery = useQuery({
    queryKey: ["reservationRequests", "host", hostId],
    queryFn: () => getReservationRequestsForHost(hostId),
    enabled: user?.uid === hostId,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 30,
  });

  const paymentMethod = paymentProvider
    ? PAYMENT_METHODS[paymentProvider]
    : undefined;
  const nights = getNightCount(dates);
  const totalAmount = nights * pricePerNight;
  const minimumCheckOut = dates.checkIn
    ? getDayAfter(dates.checkIn)
    : getTodayDate();
  const hostRequests =
    hostRequestsQuery.data?.filter(
      (request) => request.propertyId === propertyId,
    ) ?? [];

  function updateDates(nextDates: ReservationDates) {
    setDates(nextDates);
    setErrorMessage("");
    sessionStorage.setItem(
      "lokestays-reservation-draft",
      JSON.stringify({ propertyId, ...nextDates }),
    );
  }

  async function handleReserve() {
    setErrorMessage("");
    setSuccessMessage("");

    if (authLoading) {
      return;
    }

    if (!user) {
      sessionStorage.setItem(
        "lokestays-reservation-draft",
        JSON.stringify({ propertyId, ...dates }),
      );
      await navigate({
        to: "/login",
        search: {
          redirect: `${window.location.pathname}${window.location.search}`,
        },
      });
      return;
    }

    if (nights < 1) {
      setErrorMessage("Choose a check-in and a later check-out date.");
      return;
    }

    if (dates.checkIn < getTodayDate()) {
      setErrorMessage("Check-in must be today or a future date.");
      return;
    }

    if (guestCount > guestCapacity) {
      setErrorMessage(`This place can host up to ${guestCapacity} guests.`);
      return;
    }

    if (!paymentMethod || !paymentAccount?.trim()) {
      setErrorMessage(
        "The host has not added a payment method for this property yet.",
      );
      return;
    }

    setShowPaymentDetails(true);
  }

  async function handlePaymentProofSubmit() {
    if (!user || !paymentMethod || !paymentProvider || !paymentAccount) {
      setErrorMessage("Your reservation details could not be verified.");
      return;
    }

    if (!paymentProof) {
      setErrorMessage("Upload a screenshot of your payment first.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await createReservationRequest({
        propertyId,
        hostId,
        guestId: user.uid,
        checkIn: dates.checkIn,
        checkOut: dates.checkOut,
        guestCount,
        totalAmount,
        paymentProvider,
        paymentAccount,
        paymentProof,
      });

      sessionStorage.removeItem("lokestays-reservation-draft");
      setSuccessMessage(
        "Your payment screenshot was submitted. The host must verify it and confirm your stay.",
      );
      setShowPaymentDetails(false);
      setPaymentProof(null);
    } catch (error: unknown) {
      console.error("Could not submit the reservation request:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not submit your payment screenshot. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleShowProof(request: ReservationRequestRecord) {
    setHostActionError("");

    try {
      const url = await getReservationPaymentProofUrl(
        request.paymentProofPath,
      );
      setProofUrls((current) => ({ ...current, [request.id]: url }));
    } catch (error: unknown) {
      console.error("Could not load a reservation payment screenshot:", error);
      setHostActionError(
        error instanceof Error
          ? error.message
          : "Could not load the payment screenshot.",
      );
    }
  }

  async function handleHostDecision(
    requestId: string,
    status: "confirmed" | "declined",
  ) {
    setReviewingRequestId(requestId);
    setHostActionError("");

    try {
      await updateReservationRequestStatus(requestId, status);
      await queryClient.invalidateQueries({
        queryKey: ["reservationRequests", "host", hostId],
      });
    } catch (error: unknown) {
      console.error("Could not update the reservation request:", error);
      setHostActionError(
        error instanceof Error
          ? error.message
          : "Could not update this reservation request.",
      );
    } finally {
      setReviewingRequestId("");
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-border p-5">
      {user?.uid === hostId ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Reservation requests</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the payment screenshot before confirming a stay.
            </p>
          </div>

          {hostRequestsQuery.isPending && (
            <p className="text-sm text-muted-foreground">
              Loading reservation requests...
            </p>
          )}
          {hostRequestsQuery.isError && (
            <p role="alert" className="text-sm text-destructive">
              Could not load reservation requests:{" "}
              {hostRequestsQuery.error.message}
            </p>
          )}
          {!hostRequestsQuery.isPending &&
            !hostRequestsQuery.isError &&
            hostRequests.length === 0 && (
              <p className="text-sm text-muted-foreground">
                There are no reservation requests for this property yet.
              </p>
            )}

          {hostRequests.map((request) => (
            <article
              key={request.id}
              className="space-y-3 rounded-lg border border-border p-4"
            >
              <div>
                <p className="font-medium">
                  {request.guestCount}{" "}
                  {request.guestCount === 1 ? "guest" : "guests"} ·{" "}
                  {request.nights} {request.nights === 1 ? "night" : "nights"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.checkIn} to {request.checkOut}
                </p>
                <p className="text-sm font-medium">
                  {new Intl.NumberFormat("en-ET").format(request.totalAmount)}{" "}
                  ETB · {PAYMENT_METHODS[request.paymentProvider]?.label ??
                    request.paymentProvider}
                </p>
                <p className="text-xs capitalize text-muted-foreground">
                  {request.status.replaceAll("_", " ")}
                </p>
              </div>

              {proofUrls[request.id] ? (
                <img
                  src={proofUrls[request.id]}
                  alt="Guest payment screenshot"
                  className="max-h-96 w-full rounded-md border border-border object-contain"
                />
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleShowProof(request)}
                >
                  View payment screenshot
                </Button>
              )}

              {request.status === "payment_submitted" && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={reviewingRequestId === request.id}
                    onClick={() =>
                      void handleHostDecision(request.id, "confirmed")
                    }
                  >
                    Confirm stay
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={reviewingRequestId === request.id}
                    onClick={() =>
                      void handleHostDecision(request.id, "declined")
                    }
                  >
                    Decline
                  </Button>
                </div>
              )}
            </article>
          ))}

          {hostActionError && (
            <p role="alert" className="text-sm text-destructive">
              {hostActionError}
            </p>
          )}
        </div>
      ) : (
        <>
      <div>
        <h2 className="text-lg font-semibold">Choose your dates</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The host will confirm your request after checking your payment.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          Check-in
          <input
            type="date"
            min={getTodayDate()}
            value={dates.checkIn}
            onChange={(event) =>
              updateDates({
                checkIn: event.target.value,
                checkOut:
                  dates.checkOut && dates.checkOut > event.target.value
                    ? dates.checkOut
                    : "",
              })
            }
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-normal"
          />
        </label>

        <label className="space-y-1 text-sm font-medium">
          Check-out
          <input
            type="date"
            min={minimumCheckOut}
            value={dates.checkOut}
            onChange={(event) =>
              updateDates({ ...dates, checkOut: event.target.value })
            }
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-normal"
          />
        </label>
      </div>

      <label className="block space-y-1 text-sm font-medium">
        Guests
        <select
          value={guestCount}
          onChange={(event) => setGuestCount(Number(event.target.value))}
          className="w-full rounded-md border border-input bg-background px-3 py-2 font-normal"
        >
          {Array.from({ length: guestCapacity }, (_, index) => index + 1).map(
            (count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? "guest" : "guests"}
              </option>
            ),
          )}
        </select>
      </label>

      {nights > 0 && (
        <p className="text-sm font-medium">
          Total for {nights} {nights === 1 ? "night" : "nights"}:{" "}
          {new Intl.NumberFormat("en-ET").format(totalAmount)} ETB
        </p>
      )}

      {!showPaymentDetails && !successMessage && (
        <Button
          type="button"
          onClick={() => void handleReserve()}
          disabled={authLoading}
          className="h-12 w-full rounded-full bg-[#519A4E] text-base text-white hover:bg-[#438341]"
        >
          {authLoading ? "Checking account..." : "Reserve"}
        </Button>
      )}

      {showPaymentDetails && paymentMethod && paymentAccount && (
        <div className="space-y-4 border-t border-border pt-4">
          <div>
            <h3 className="font-medium">Send payment to the host</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Transfer {new Intl.NumberFormat("en-ET").format(totalAmount)} ETB
              using {paymentMethod.label}, then upload your payment screenshot.
            </p>
          </div>

          <div className="rounded-md bg-muted p-3">
            <p className="text-sm text-muted-foreground">
              {paymentMethod.accountLabel}
            </p>
            <input
              aria-label={paymentMethod.accountLabel}
              type={paymentMethod.inputType}
              value={paymentAccount}
              readOnly
              className="w-full bg-transparent font-medium outline-none"
            />
          </div>

          <label className="block space-y-1 text-sm font-medium">
            Payment screenshot
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                setPaymentProof(event.target.files?.[0] ?? null)
              }
              className="block w-full text-sm font-normal file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2"
            />
            <span className="block text-xs font-normal text-muted-foreground">
              JPG, PNG, or WebP; maximum 5 MB.
            </span>
          </label>

          <Button
            type="button"
            onClick={() => void handlePaymentProofSubmit()}
            disabled={isSubmitting}
            className="h-12 w-full rounded-full bg-[#519A4E] text-base text-white hover:bg-[#438341]"
          >
            {isSubmitting ? "Submitting..." : "Send payment screenshot"}
          </Button>
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p role="status" className="text-sm text-green-700">
          {successMessage}
        </p>
      )}
        </>
      )}
    </section>
  );
}
