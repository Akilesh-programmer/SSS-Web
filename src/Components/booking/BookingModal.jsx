import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";
import { FaTimes } from "react-icons/fa";
import useFocusTrap from "../../hooks/useFocusTrap";
import BookingFlow from "./BookingFlow";

/**
 * Online booking dialog (VITE_ONLINE_BOOKING=true). Full screen on phones, centred card on
 * larger screens. Focus stays inside; Escape or the close button closes it.
 */
export default function BookingModal({ isOpen, onClose, doctorWebId }) {
  const panelRef = useRef(null);
  useFocusTrap(panelRef, isOpen, onClose);

  // Escape from anywhere (the focus trap handles it inside the panel and stops it there).
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-stretch justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-white shadow-2xl outline-none sm:h-auto sm:max-h-[92vh] sm:max-w-2xl sm:rounded-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3 sm:rounded-t-2xl sm:px-6">
          <h2 id="booking-title" className="text-lg font-bold text-emerald-900">
            Book an Appointment
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking"
            className="flex h-10 w-10 items-center justify-center rounded-full text-emerald-900 hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </header>
        <BookingFlow initialDoctorWebId={doctorWebId} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
}

BookingModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  doctorWebId: PropTypes.number,
};
