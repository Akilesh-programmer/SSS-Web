import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { bookingApi, SLOT_ERRORS } from "../../services/bookingApi";
import DoctorStep from "./DoctorStep";
import SlotStep from "./SlotStep";
import DetailsStep from "./DetailsStep";
import { emptyPatient } from "../../utils/bookingPatient";
import PaymentStep from "./PaymentStep";
import SuccessStep from "./SuccessStep";
import { Spinner } from "./ui";

const STEPS = [
  { key: "doctor", label: "Doctor" },
  { key: "slot", label: "Date & time" },
  { key: "details", label: "Your details" },
  { key: "payment", label: "Payment" },
];

function Progress({ step }) {
  const index = STEPS.findIndex((s) => s.key === step);
  return (
    <ol className="flex gap-1.5 px-4 pt-3 sm:px-6" aria-label="Booking steps">
      {STEPS.map((s, i) => (
        <li key={s.key} className="flex-1" aria-current={i === index ? "step" : undefined}>
          <span
            className={`block h-1.5 rounded-full ${i <= index ? "bg-emerald-500" : "bg-slate-200"}`}
          />
          <span
            className={`mt-1 hidden text-xs sm:block ${
              i === index ? "font-semibold text-emerald-800" : "text-slate-500"
            }`}
          >
            {s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

Progress.propTypes = { step: PropTypes.string.isRequired };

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
    setDoctor(d);
    setSlot(null);
    setSlotNotice(null);
    setStep("slot");
  };

  const chooseSlot = (s, feePaise) => {
    setSlot(s);
    setFee(feePaise);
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

  if (step === "resolving") {
    return <Spinner label="Loading the doctor's calendar…" />;
  }

  return (
    <>
      {step !== "done" && <Progress step={step} />}
      <div
        ref={bodyRef}
        tabIndex={-1}
        className="flex-1 overflow-y-auto px-4 py-4 outline-none sm:px-6 sm:py-5"
      >
        {step === "doctor" && <DoctorStep onSelect={chooseDoctor} />}
        {step === "slot" && doctor && (
          <SlotStep
            doctor={doctor}
            selected={slot}
            notice={slotNotice}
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
    </>
  );
}

BookingFlow.propTypes = {
  initialDoctorWebId: PropTypes.number,
  onClose: PropTypes.func.isRequired,
};
