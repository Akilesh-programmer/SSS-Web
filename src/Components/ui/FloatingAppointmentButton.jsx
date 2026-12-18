import { motion } from "framer-motion";
import { FaCalendarCheck, FaPhone } from "react-icons/fa";
import useAppointment from "../../contexts/useAppointment";
import CallLink from "./CallLink";
import { PHONES } from "../../utils/phone";

/**
 * Bottom-right actions: "Book Appointment" everywhere, plus a smaller direct-call button on
 * phones and tablets (hidden on large screens, where most computers can't place calls).
 */
const FloatingAppointmentButton = () => {
  const { openAppointment } = useAppointment();

  return (
    <div className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 flex flex-col items-center gap-3">
      <CallLink
        number={PHONES.appointments}
        label="the hospital"
        className="lg:hidden flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-700 shadow-lg ring-1 ring-emerald-200 active:scale-95 transition-transform"
        aria-label={`Call now: ${PHONES.appointments}`}
      >
        <FaPhone className="text-base" aria-hidden="true" />
      </CallLink>

      <motion.button
        type="button"
        onClick={() => openAppointment()}
        className="group relative bg-gradient-to-r from-emerald-500 to-emerald-600 text-white w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-full shadow-lg"
        initial={{ opacity: 0, scale: 0, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Book Appointment"
      >
        <FaCalendarCheck className="text-lg sm:text-2xl" aria-hidden="true" />

        {/* Pulse animation */}
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          animate={{
            scale: [1, 1.35, 1],
            opacity: [0, 0.45, 0],
          }}
          style={{
            backgroundColor: "rgba(16,185,129,0.28)",
          }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Tooltip - hidden on mobile */}
        <span className="hidden sm:block absolute right-20 top-1/2 -translate-y-1/2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 pointer-events-none">
          Book Appointment
          <span className="absolute -right-3 top-1/2 -translate-y-1/2 border-4 border-transparent border-l-gray-900" />
        </span>
      </motion.button>
    </div>
  );
};

export default FloatingAppointmentButton;
