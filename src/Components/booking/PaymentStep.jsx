import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FaLock, FaRegClock, FaShieldAlt } from "react-icons/fa";
import { bookingApi } from "../../services/bookingApi";
import { loadRazorpay } from "../../utils/razorpay";
import { formatLongDate, formatRupees, formatTime } from "../../utils/bookingFormat";
import {
  Alert,
  MiniSummary,
  PrimaryButton,
  SecondaryButton,
  StepFooter,
  StepHeading,
} from "./ui";

const pad = (n) => String(n).padStart(2, "0");

/**
 * Razorpay Checkout for the order the server created. The slot is held until
 * holdExpiresAt; a dismissed or failed payment can be retried with the same order.
 */
export default function PaymentStep({ booking, doctor, slot, onPaid, onChooseAnotherTime }) {
  const [status, setStatus] = useState("loading"); // loading | ready | open | verifying | not-completed | verify-error | slot-gone | load-error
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
        ondismiss: () => setStatus((s) => (s === "verifying" ? s : "not-completed")),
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
  const urgent = remaining < 120;

  return (
    <div>
      <MiniSummary doctor={doctor}>
        {formatLongDate(slot.date)} · {formatTime(slot.time)}
      </MiniSummary>
      <StepHeading title="Pay to confirm" subtitle="Your slot is reserved while you pay." />

      <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-4 bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
          <div>
            <p className="text-sm text-emerald-50">Consultation fee</p>
            <p className="font-display text-3xl font-bold">{formatRupees(booking.payment.amount)}</p>
          </div>
          <FaShieldAlt aria-hidden="true" className="text-4xl text-white/30" />
        </div>
        <dl className="divide-y divide-slate-100 bg-white text-sm">
          <div className="flex justify-between gap-4 px-5 py-3">
            <dt className="text-slate-500">Booking reference</dt>
            <dd className="font-mono font-semibold text-slate-900">{booking.reference}</dd>
          </div>
          <div className="flex justify-between gap-4 px-5 py-3 lg:hidden">
            <dt className="text-slate-500">Appointment</dt>
            <dd className="text-right font-medium text-slate-900">
              {formatLongDate(slot.date)}, {formatTime(slot.time)}
            </dd>
          </div>
        </dl>
      </div>

      {!expired && status !== "slot-gone" && (
        <div
          className={`mt-4 flex items-center gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${
            urgent ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-emerald-50 text-emerald-900 ring-emerald-100"
          }`}
          role="timer"
          aria-live="off"
        >
          <FaRegClock aria-hidden="true" className="shrink-0 text-base" />
          <span>
            Slot held for{" "}
            <strong className="font-mono text-base tabular-nums">
              {pad(Math.floor(remaining / 60))}:{pad(remaining % 60)}
            </strong>{" "}
            — complete the payment before then.
          </span>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {status === "verifying" && (
          <Alert tone="info">Confirming your payment… please don&apos;t close this window.</Alert>
        )}
        {status === "not-completed" && !expired && (
          <Alert tone="warning" title="Payment not completed">
            {message ?? "No money was taken."} You can try again while your slot is held.
          </Alert>
        )}
        {status === "load-error" && <Alert title="Payment window didn't open">{message}</Alert>}
        {status === "verify-error" && (
          <Alert title="We couldn't confirm the payment yet">
            {message} If money was deducted, your booking is safe: try again, or call us with
            reference <strong>{booking.reference}</strong>.
          </Alert>
        )}
        {status === "slot-gone" && <Alert tone="warning">{message}</Alert>}
        {expired && (
          <Alert tone="warning" title="Your hold has run out">
            The slot is no longer reserved. Please choose a time again. If you were charged, we will
            confirm or refund it automatically; you can also call us with reference{" "}
            <strong>{booking.reference}</strong>.
          </Alert>
        )}
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <FaLock aria-hidden="true" />
        Payments are processed securely by Razorpay: UPI, cards and net banking.
      </p>

      <StepFooter>
        <SecondaryButton disabled={busy} onClick={() => onChooseAnotherTime(null)}>
          Choose another time
        </SecondaryButton>
        {status === "verify-error" ? (
          <PrimaryButton onClick={() => verify(lastResponse.current)}>Try confirming again</PrimaryButton>
        ) : (
          !expired &&
          status !== "slot-gone" && (
            <PrimaryButton busy={busy || status === "loading"} disabled={status === "open"} onClick={open}>
              <FaLock aria-hidden="true" className="text-sm" />
              {status === "not-completed" || status === "load-error"
                ? "Try payment again"
                : `Pay ${formatRupees(booking.payment.amount)}`}
            </PrimaryButton>
          )
        )}
      </StepFooter>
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
