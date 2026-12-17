import { useContext } from "react";
import { AppointmentContext } from "./appointmentContext";

/**
 * openAppointment() opens "Book Appointment". Pass { doctorWebId } (the doctor's `id` in
 * DoctorDepartmentData.js) to pre-select a doctor.
 */
export default function useAppointment() {
  const ctx = useContext(AppointmentContext);
  if (!ctx) {
    throw new Error("useAppointment must be used inside <AppointmentProvider>");
  }
  return ctx;
}
