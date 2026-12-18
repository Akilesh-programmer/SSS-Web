import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  FaCalendarCheck,
  FaCheck,
  FaHashtag,
  FaRegCalendarAlt,
  FaRegClock,
  FaRupeeSign,
  FaTimes,
  FaUserMd,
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

function SummaryRow({ icon: Icon, label, children, empty }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          empty ? "bg-slate-100 text-slate-400" : "bg-emerald-50 text-emerald-700"
        }`}
      >
        <Icon className="text-sm" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        {empty ? (
          <p className="mt-0.5 h-4 w-24 rounded border border-dashed border-slate-300" aria-label="Not chosen yet" />
        ) : (
          <p className="truncate text-sm font-semibold text-slate-900">{children}</p>
        )}
      </div>
    </div>
  );
}
SummaryRow.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  children: PropTypes.node,
  empty: PropTypes.bool,
};

/** Right-hand summary on large screens: what has been chosen so far. */
function Summary({ doctor, slot, feePaise, reference }) {
  return (
    <aside
      aria-label="Your appointment"
      className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-100 bg-slate-50 p-5 lg:flex"
    >
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-600 px-5 pb-5 pt-4 text-white">
          <p className="text-[11px] font-semibold tracking-wider text-emerald-50 uppercase">
            Your appointment
          </p>
          {doctor ? (
            <div className="mt-3 flex items-center gap-3">
              <DoctorAvatar doctor={doctor} size="h-14 w-14" ring="ring-2 ring-white/70" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold">{doctor.name}</p>
                <p className="line-clamp-2 text-xs text-emerald-50">{doctor.specialty}</p>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/40">
                <FaUserMd aria-hidden="true" className="text-xl" />
              </span>
              <p className="text-sm text-emerald-50">Choose a doctor to begin</p>
            </div>
          )}
        </div>
        <div className="divide-y divide-slate-100 px-4">
          <SummaryRow icon={FaRegCalendarAlt} label="Date" empty={!slot}>
            {slot && formatLongDate(slot.date)}
          </SummaryRow>
          <SummaryRow icon={FaRegClock} label="Time" empty={!slot}>
            {slot && formatTime(slot.time)}
          </SummaryRow>
          <SummaryRow icon={FaRupeeSign} label="Consultation fee" empty={!feePaise}>
            {feePaise && formatRupees(feePaise)}
          </SummaryRow>
          {reference && (
            <SummaryRow icon={FaHashtag} label="Booking reference">
              <span className="font-mono">{reference}</span>
            </SummaryRow>
          )}
        </div>
      </div>
      <p className="mt-4 px-1 text-xs leading-relaxed text-slate-500">
        {slot
          ? "Check the details, then continue to confirm your visit."
          : "Your choices appear here as you go."}
      </p>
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
