import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AppointmentContext } from "./appointmentContext";
import useCall from "./useCall";
import { PHONES } from "../utils/phone";
import { SITE_CONFIG } from "../config/site";

// Only downloaded when online booking is switched on and someone opens it.
const BookingModal = lazy(() => import("../Components/booking/BookingModal"));

/**
 * Owns "Book Appointment" for the whole site. With online booking on (SITE_CONFIG.flags.onlineBooking)
 * it opens the online booking flow; with it off it calls the appointments number directly.
 */
export default function AppointmentProvider({ children }) {
  const [state, setState] = useState({ open: false, doctorWebId: null, session: 0 });
  const { startCall } = useCall();

  const openAppointment = useCallback(
    (options = {}) => {
      if (!SITE_CONFIG.flags.onlineBooking) {
        startCall({ number: PHONES.appointments, label: "our appointments desk" });
        return;
      }
      setState((s) => ({
        open: true,
        doctorWebId: options.doctorWebId ?? null,
        session: s.session + 1,
      }));
    },
    [startCall]
  );
  const closeAppointment = useCallback(
    () => setState((s) => ({ ...s, open: false, doctorWebId: null })),
    []
  );

  const value = useMemo(
    () => ({ openAppointment, closeAppointment }),
    [openAppointment, closeAppointment]
  );

  return (
    <AppointmentContext.Provider value={value}>
      {children}
      {state.open && (
        <Suspense fallback={null}>
          <BookingModal
            key={state.session}
            isOpen={state.open}
            onClose={closeAppointment}
            doctorWebId={state.doctorWebId ?? undefined}
          />
        </Suspense>
      )}
    </AppointmentContext.Provider>
  );
}

AppointmentProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
