import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  FaCalendarCheck,
  FaCheck,
  FaCommentMedical,
  FaPhoneAlt,
  FaShieldAlt,
  FaTimes,
} from "react-icons/fa";
import { bookingApi, SLOT_ERRORS } from "../../services/bookingApi";
import { formatLongDate, formatRupees, formatTime } from "../../utils/bookingFormat";
import { emptyPatient } from "../../utils/bookingPatient";
import DoctorStep from "./DoctorStep";
import SlotStep from "./SlotStep";
import DetailsStep from "./DetailsStep";
import PaymentStep from "./PaymentStep";
import SuccessStep from "./SuccessStep";
import { DoctorAvatar, Spinner } from "./ui";

const STEPS = [
  { key: "doctor", label: "Doctor", title: "Choose a doctor" },
  { key: "slot", label: "Date & time", title: "Pick a date and time" },
  { key: "details", label: "Your details", title: "Patient details" },
  { key: "payment", label: "Payment", title: "Pay to confirm" },
];

function Stepper({ step }) {
  const index = STEPS.findIndex((s) => s.key === step);
  return (
    <ol
      className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 sm:px-6"
      aria-label="Booking steps"
    >
      {STEPS.map((s, i) => {
        const done = i < index;
        const current = i === index;
        return (
          <li
            key={s.key}
            className="flex min-w-0 flex-1 items-center gap-2"
            aria-current={current ? "step" : undefined}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                done
                  ? "bg-emerald-600 text-white"
                  : current
                    ? "bg-emerald-50 text-emerald-700 ring-2 ring-emerald-600"
                    : "bg-slate-100 text-slate-400"
              }`}
            >
              {done ? <FaCheck aria-hidden="true" className="text-[11px]" /> : i + 1}
            </span>
            <span
              className={`hidden truncate text-sm sm:block ${
                current ? "font-semibold text-slate-900" : done ? "text-slate-600" : "text-slate-400"
              }`}
            >
              {s.label}
            </span>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={`h-0.5 min-w-3 flex-1 rounded-full ${done ? "bg-emerald-500" : "bg-slate-200"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
Stepper.propTypes = { step: PropTypes.string.isRequired };

function SummaryRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{children}</dd>
    </div>
  );
}
SummaryRow.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

const pending = <span className="font-normal text-slate-400">Not chosen yet</span>;

/** Right-hand summary on large screens: what has been chosen so far. */
function Summary({ doctor, slot, feePaise, reference }) {
  return (
    <aside
      aria-label="Your appointment"
      className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-100 bg-slate-50/80 p-6 lg:flex"
    >
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
        Your appointment
      </p>
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        {doctor ? (
          <div className="flex items-center gap-3">
            <DoctorAvatar doctor={doctor} size="h-14 w-14" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{doctor.name}</p>
              <p className="line-clamp-2 text-sm text-emerald-700">{doctor.specialty}</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400">Choose a doctor to begin.</p>
        )}
        <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          <SummaryRow label="Date">{slot ? formatLongDate(slot.date) : pending}</SummaryRow>
          <SummaryRow label="Time">{slot ? formatTime(slot.time) : pending}</SummaryRow>
          <SummaryRow label="Consultation fee">
            {feePaise ? formatRupees(feePaise) : <span className="text-slate-400">—</span>}
          </SummaryRow>
          {reference && (
            <SummaryRow label="Reference">
              <span className="font-mono">{reference}</span>
            </SummaryRow>
          )}
        </dl>
      </div>
      <ul className="mt-6 space-y-3 text-sm text-slate-600">
        <li className="flex gap-3">
          <FaShieldAlt aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
          Secure online payment confirms your slot instantly.
        </li>
        <li className="flex gap-3">
          <FaCommentMedical aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
          You get a confirmation SMS with your booking reference.
        </li>
        <li className="flex gap-3">
          <FaPhoneAlt aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
          Our team calls you before your visit.
        </li>
      </ul>
    </aside>
  );
}
Summary.propTypes = {
  doctor: PropTypes.object,
  slot: PropTypes.shape({ date: PropTypes.string, time: PropTypes.string }),
  feePaise: PropTypes.number,
  reference: PropTypes.string,
};

/** The booking steps: doctor → date & time → details → payment → done. */
export default function BookingFlow({ initialDoctorWebId, onClose }) {
  const [step, setStep] = useState(initialDoctorWebId ? "resolving" : "doctor");
  const [doctor, setDoctor] = useState(null);
  const [slot, setSlot] = useState(null);
  const [fee, setFee] = useState(null);
  const [patient, setPatient] = useState(emptyPatient);
  const [booking, setBooking] = useState(null);
  const [result, setResult] = useState(null);
  const [slotNotice, setSlotNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const bodyRef = useRef(null);
  const firstStep = useRef(true);

  // A step change removes the focused button; move focus to the new step so keyboard and
  // screen-reader users are not left on <body> (where Escape would no longer reach the dialog).
  useEffect(() => {
    bodyRef.current?.scrollTo?.({ top: 0 });
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    if (step !== "done" && !bodyRef.current?.contains(document.activeElement)) {
      bodyRef.current?.focus();
    }
  }, [step]);

  // A "Book" button on a doctor card passes the website doctor id; the API knows it as webId.
  useEffect(() => {
    if (!initialDoctorWebId) {
      return undefined;
    }
    const controller = new AbortController();
    bookingApi
      .doctors({ signal: controller.signal })
      .then((doctors) => {
        const match = doctors.find((d) => d.webId === initialDoctorWebId);
        if (match) {
          setDoctor(match);
          setStep("slot");
        } else {
          setStep("doctor");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStep("doctor");
        }
      });
    return () => controller.abort();
  }, [initialDoctorWebId]);

  const chooseDoctor = (d) => {
    if (d.id !== doctor?.id) {
      setSlot(null);
    }
    setDoctor(d);
    setSlotNotice(null);
    setStep("slot");
  };

  const chooseSlot = (s) => {
    setSlot(s);
    setSlotNotice(null);
    setSubmitError(null);
    setStep("details");
  };

  const backToSlots = (message) => {
    setSlot(null);
    setBooking(null);
    setSlotNotice(message ?? null);
    setStep("slot");
  };

  const submitDetails = async (payload) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await bookingApi.createBooking({
        doctorId: doctor.id,
        date: slot.date,
        time: slot.time,
        ...payload,
      });
      setBooking(created);
      setStep("payment");
    } catch (err) {
      if (SLOT_ERRORS.has(err.code)) {
        backToSlots(err.message);
      } else {
        setSubmitError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const current = STEPS.find((s) => s.key === step);
  const stepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
        >
          <FaCalendarCheck />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="booking-title" className="font-display text-lg font-bold text-slate-900">
            Book an Appointment
          </h2>
          <p className="truncate text-xs text-slate-500 sm:text-sm">
            {step === "done"
              ? "All done"
              : current
                ? `Step ${stepIndex + 1} of ${STEPS.length} · ${current.title}`
                : "SSS Super Speciality Hospital, Erode"}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <FaTimes aria-hidden="true" />
        </button>
      </header>

      {current && <Stepper step={step} />}

      <div className="flex min-h-0 flex-1">
        <div
          ref={bodyRef}
          tabIndex={-1}
          className="min-w-0 flex-1 scroll-pt-4 scroll-pb-32 overflow-y-auto overscroll-contain px-4 pt-5 outline-none sm:px-6 sm:pt-6"
        >
          {step === "resolving" && <Spinner label="Loading the doctor's calendar…" />}
          {step === "doctor" && <DoctorStep selectedId={doctor?.id} onSelect={chooseDoctor} />}
          {step === "slot" && doctor && (
            <SlotStep
              doctor={doctor}
              selected={slot}
              notice={slotNotice}
              onFee={setFee}
              onSelect={chooseSlot}
              onBack={() => setStep("doctor")}
            />
          )}
          {step === "details" && doctor && slot && (
            <DetailsStep
              doctor={doctor}
              slot={slot}
              feePaise={fee}
              value={patient}
              onChange={setPatient}
              onBack={() => setStep("slot")}
              onSubmit={submitDetails}
              submitting={submitting}
              error={submitError}
            />
          )}
          {step === "payment" && booking && (
            <PaymentStep
              booking={booking}
              doctor={doctor}
              slot={slot}
              onPaid={(r) => {
                setResult(r);
                setStep("done");
              }}
              onChooseAnotherTime={backToSlots}
            />
          )}
          {step === "done" && result && <SuccessStep result={result} onClose={onClose} />}
        </div>
        {step !== "done" && (
          <Summary doctor={doctor} slot={slot} feePaise={fee} reference={booking?.reference} />
        )}
      </div>
    </>
  );
}

BookingFlow.propTypes = {
  initialDoctorWebId: PropTypes.number,
  onClose: PropTypes.func.isRequired,
};
