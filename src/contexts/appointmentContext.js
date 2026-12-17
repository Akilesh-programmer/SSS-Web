import { createContext } from "react";

/** { openAppointment({ doctorWebId? }), closeAppointment() } — see AppointmentProvider. */
export const AppointmentContext = createContext(null);
