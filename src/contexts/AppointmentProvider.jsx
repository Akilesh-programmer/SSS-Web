import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AppointmentContext } from "./appointmentContext";
import CallModal from "../Components/ui/CallModal";
import { PHONES } from "../utils/phone";
import { SITE_CONFIG } from "../config/site";

// Only downloaded when online booking is switched on and someone opens it.
const BookingModal = lazy(() => import("../Components/booking/BookingModal"));

/**
 * Owns the "Book Appointment" dialog for the whole site. With VITE_ONLINE_BOOKING=true it opens
 * the online booking flow; otherwise booking is by phone/WhatsApp through the call options modal.
 */
export default function AppointmentProvider({ children }) {
  const [state, setState] = useState({ open: false, doctorWebId: null, session: 0 });

  const openAppointment = useCallback((options = {}) => {
    setState((s) => ({ open: true, doctorWebId: options.doctorWebId ?? null, session: s.session + 1 }));
  }, []);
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
      {SITE_CONFIG.flags.onlineBooking ? (
        state.open && (
          <Suspense fallback={null}>
            <BookingModal
              key={state.session}
              isOpen={state.open}
              onClose={closeAppointment}
              doctorWebId={state.doctorWebId ?? undefined}
            />
          </Suspense>
        )
      ) : (
        <CallModal
          isOpen={state.open}
          onClose={closeAppointment}
          title="Book an Appointment"
          primaryNumber={PHONES.appointments}
          secondaryNumber={PHONES.hospital}
          whatsappNumber={PHONES.appointments}
        />
      )}
    </AppointmentContext.Provider>
  );
}

AppointmentProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
