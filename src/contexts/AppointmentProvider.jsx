import { useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AppointmentContext } from "./appointmentContext";
import CallModal from "../Components/ui/CallModal";
import { PHONES } from "../utils/phone";

/**
 * Owns the "Book Appointment" dialog for the whole site. Until online booking is switched on
 * (VITE_ONLINE_BOOKING=true), booking is by phone/WhatsApp through the call options modal.
 */
export default function AppointmentProvider({ children }) {
  const [state, setState] = useState({ open: false, doctorWebId: null });

  const openAppointment = useCallback((options = {}) => {
    setState({ open: true, doctorWebId: options.doctorWebId ?? null });
  }, []);
  const closeAppointment = useCallback(
    () => setState({ open: false, doctorWebId: null }),
    []
  );

  const value = useMemo(
    () => ({ openAppointment, closeAppointment }),
    [openAppointment, closeAppointment]
  );

  return (
    <AppointmentContext.Provider value={value}>
      {children}
      <CallModal
        isOpen={state.open}
        onClose={closeAppointment}
        title="Book an Appointment"
        primaryNumber={PHONES.appointments}
        secondaryNumber={PHONES.hospital}
        whatsappNumber={PHONES.appointments}
      />
    </AppointmentContext.Provider>
  );
}

AppointmentProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
