import PropTypes from "prop-types";
import { FaCalendarCheck } from "react-icons/fa";
import useAppointment from "../../contexts/useAppointment";
import { SITE_CONFIG } from "../../config/site";

/**
 * "Book Appointment" for one doctor card. Renders nothing while online booking is off
 * (VITE_ONLINE_BOOKING), so the cards look exactly as before until booking goes live.
 */
export default function BookDoctorButton({ doctorWebId, doctorName, onBeforeOpen, className = "" }) {
  const { openAppointment } = useAppointment();
  if (!SITE_CONFIG.flags.onlineBooking) {
    return null;
  }
  return (
    <button
      type="button"
      aria-label={`Book an appointment with ${doctorName}`}
      onClick={(e) => {
        e.stopPropagation();
        onBeforeOpen?.();
        openAppointment({ doctorWebId });
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${className}`}
    >
      <FaCalendarCheck aria-hidden="true" />
      Book Appointment
    </button>
  );
}

BookDoctorButton.propTypes = {
  doctorWebId: PropTypes.number.isRequired,
  doctorName: PropTypes.string.isRequired,
  onBeforeOpen: PropTypes.func,
  className: PropTypes.string,
};
