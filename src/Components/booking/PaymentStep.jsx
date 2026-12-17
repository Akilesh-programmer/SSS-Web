import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FaLock } from "react-icons/fa";
import { bookingApi } from "../../services/bookingApi";
import { loadRazorpay } from "../../utils/razorpay";
import { formatLongDate, formatRupees, formatTime } from "../../utils/bookingFormat";
import { Alert, PrimaryButton, SecondaryButton, Summary } from "./ui";

const pad = (n) => String(n).padStart(2, "0");

/**
 * Razorpay Checkout for the order the server created. The slot is held until
 * holdExpiresAt; a dismissed or failed payment can be retried with the same order.
 */
export default function PaymentStep({ booking, doctor, slot, onPaid, onChooseAnotherTime }) {
  const [status, setStatus] = useState("loading"); // loading | ready | open | verifying | not-completed | verify-error | slot-gone | expired | load-error
  const [message, setMessage] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const lastResponse = useRef(null);
  const autoOpened = useRef(false);
  const expiresAt = new Date(booking.holdExpiresAt).getTime();
  const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
  const busy = status === "verifying";

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const verify = useCallback(
    async (response) => {
      lastResponse.current = response;
      setStatus("verifying");
      setMessage(null);
      try {
        onPaid(await bookingApi.verifyPayment(booking.bookingId, response));
      } catch (err) {
        if (err.code === "PAID_SLOT_UNAVAILABLE") {
          setStatus("slot-gone");
        } else if (err.code === "INVALID_SIGNATURE") {
          setStatus("not-completed");
        } else {
          setStatus("verify-error");
        }
        setMessage(err.message);
      }
    },
    [booking.bookingId, onPaid]
  );

  const open = useCallback(async () => {
    setMessage(null);
    let Razorpay;
    try {
      Razorpay = await loadRazorpay();
    } catch (err) {
      setStatus("load-error");
      setMessage(err.message);
      return;
    }
    const p = booking.payment;
    const checkout = new Razorpay({
      key: p.keyId,
      order_id: p.orderId,
      amount: p.amount,
      currency: p.currency,
      name: p.name,
      description: `Consultation · ${doctor.name}`,
      prefill: p.prefill,
      notes: { reference: booking.reference },
      theme: { color: "#059669" },
      handler: (response) => verify(response),
      modal: {
        ondismiss: () =>
          setStatus((s) => (s === "verifying" ? s : "not-completed")),
      },
    });
    checkout.on("payment.failed", (resp) => {
      setMessage(resp?.error?.description ?? null);
    });
    setStatus("open");
    checkout.open();
  }, [booking, doctor.name, verify]);

  // Load Checkout when this step opens, then open it once.
  useEffect(() => {
    loadRazorpay()
      .then(() => {
        setStatus("ready");
        if (!autoOpened.current) {
          autoOpened.current = true;
          open();
        }
      })
      .catch((err) => {
        setStatus("load-error");
        setMessage(err.message);
      });
  }, [open]);

  const expired = remaining === 0 && !["verifying", "slot-gone", "verify-error"].includes(status);

  return (
    <div className="space-y-4">
      <Summary doctor={doctor}>
        {formatLongDate(slot.date)} at {formatTime(slot.time)}
      </Summary>

      <div className="rounded-xl bg-slate-50 p-4 text-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-slate-600">Consultation fee</span>
          <span className="text-lg font-bold text-slate-900">
            {formatRupees(booking.payment.amount)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-slate-600">Booking reference</span>
          <span className="font-mono text-slate-900">{booking.reference}</span>
        </div>
      </div>

      {!expired && status !== "slot-gone" && (
        <div
          className={`rounded-xl px-4 py-3 text-sm ring-1 ${
            remaining < 120 ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-emerald-50 text-emerald-900 ring-emerald-200"
          }`}
          role="timer"
          aria-live="off"
        >
          Your slot is held for{" "}
          <strong className="font-mono text-base">
            {pad(Math.floor(remaining / 60))}:{pad(remaining % 60)}
          </strong>
          . Please complete the payment before then.
        </div>
      )}

      {status === "verifying" && <Alert tone="info">Confirming your payment… please don&apos;t close this window.</Alert>}
      {status === "not-completed" && !expired && (
        <Alert tone="warning">
          <strong>Payment not completed.</strong> {message ?? "No money was taken."} You can try again while your slot is held.
        </Alert>
      )}
      {status === "load-error" && <Alert>{message}</Alert>}
      {status === "verify-error" && (
        <Alert>
          {message} If money was deducted, your booking is safe: try again, or call us with reference{" "}
          <strong>{booking.reference}</strong>.
        </Alert>
      )}
      {status === "slot-gone" && <Alert tone="warning">{message}</Alert>}
      {expired && (
        <Alert tone="warning">
          Your hold has run out and the slot is no longer reserved. Please choose a time again.
          If you were charged, we will confirm or refund it automatically; you can also call us with
          reference <strong>{booking.reference}</strong>.
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
        <SecondaryButton disabled={busy} onClick={() => onChooseAnotherTime(null)}>
          Choose another time
        </SecondaryButton>
        {status === "verify-error" ? (
          <PrimaryButton onClick={() => verify(lastResponse.current)}>Try confirming again</PrimaryButton>
        ) : (
          !expired &&
          status !== "slot-gone" && (
            <PrimaryButton busy={busy || status === "loading"} disabled={status === "open"} onClick={open}>
              <FaLock aria-hidden="true" />
              {status === "not-completed" || status === "load-error" ? "Try payment again" : `Pay ${formatRupees(booking.payment.amount)}`}
            </PrimaryButton>
          )
        )}
      </div>
      <p className="text-center text-xs text-slate-500">
        Payments are processed securely by Razorpay (UPI, cards, net banking).
      </p>
    </div>
  );
}

PaymentStep.propTypes = {
  booking: PropTypes.shape({
    bookingId: PropTypes.string.isRequired,
    reference: PropTypes.string.isRequired,
    holdExpiresAt: PropTypes.string.isRequired,
    payment: PropTypes.object.isRequired,
  }).isRequired,
  doctor: PropTypes.object.isRequired,
  slot: PropTypes.object.isRequired,
  onPaid: PropTypes.func.isRequired,
  onChooseAnotherTime: PropTypes.func.isRequired,
};
