import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { FaCalendarPlus, FaCheckCircle } from "react-icons/fa";
import { SITE_CONFIG } from "../../config/site";
import { appointmentIcs, formatLongDate, formatTime } from "../../utils/bookingFormat";
import { PrimaryButton, SecondaryButton } from "./ui";

export default function SuccessStep({ result, onClose }) {
  const headingRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);

  const addToCalendar = () => {
    const ics = appointmentIcs({
      reference: result.reference,
      doctorName: result.doctor.name,
      date: result.date,
      time: result.time,
      address: SITE_CONFIG.contact.address.full,
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `appointment-${result.reference}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-5 py-2 text-center">
      <FaCheckCircle aria-hidden="true" className="mx-auto text-5xl text-emerald-500" />
      <div>
        <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-slate-900 outline-none">
          Appointment confirmed
        </h3>
        <p className="mt-1 text-sm text-slate-600">Our team will contact you shortly.</p>
      </div>
      <dl className="mx-auto max-w-sm divide-y divide-slate-100 rounded-xl bg-slate-50 text-left text-sm ring-1 ring-slate-200">
        {[
          ["Reference", <span key="r" className="font-mono text-base font-bold">{result.reference}</span>],
          ["Patient", result.patientName],
          ["Doctor", result.doctor.name],
          ["Date", formatLongDate(result.date)],
          ["Time", formatTime(result.time)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-slate-500">
        A confirmation SMS is on its way. Please bring the reference number to the hospital.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <SecondaryButton onClick={addToCalendar}>
          <FaCalendarPlus aria-hidden="true" /> Add to calendar
        </SecondaryButton>
        <PrimaryButton onClick={onClose}>Done</PrimaryButton>
      </div>
    </div>
  );
}

SuccessStep.propTypes = {
  result: PropTypes.shape({
    reference: PropTypes.string.isRequired,
    patientName: PropTypes.string,
    doctor: PropTypes.shape({ name: PropTypes.string }).isRequired,
    date: PropTypes.string.isRequired,
    time: PropTypes.string.isRequired,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};
