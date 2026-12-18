import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { FaCalendarPlus, FaCheck, FaMapMarkerAlt } from "react-icons/fa";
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

  const rows = [
    ["Patient", result.patientName],
    ["Doctor", result.doctor.name],
    ["Date", formatLongDate(result.date)],
    ["Time", formatTime(result.time)],
  ];

  return (
    <div className="mx-auto max-w-md pb-8 pt-2 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 ring-8 ring-emerald-50">
        <FaCheck aria-hidden="true" className="text-2xl text-emerald-600" />
      </span>
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="mt-5 font-display text-2xl font-bold text-slate-900 outline-none"
      >
        Appointment confirmed
      </h3>
      <p className="mt-1 text-slate-600">Our team will contact you shortly.</p>

      <div className="mt-6 overflow-hidden rounded-2xl text-left ring-1 ring-slate-200">
        <div className="bg-emerald-50 px-5 py-4 text-center">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Booking reference
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-emerald-900">
            {result.reference}
          </p>
        </div>
        <dl className="divide-y divide-slate-100 bg-white text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 px-5 py-3">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-right font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="mt-4 flex items-start justify-center gap-2 text-xs text-slate-500">
        <FaMapMarkerAlt aria-hidden="true" className="mt-0.5 shrink-0" />
        {SITE_CONFIG.contact.address.full}
      </p>
      <p className="mt-2 text-xs text-slate-500">
        A confirmation SMS is on its way. Please bring the reference number to the hospital.
      </p>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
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
