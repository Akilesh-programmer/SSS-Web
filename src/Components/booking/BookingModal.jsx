import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";
import useFocusTrap from "../../hooks/useFocusTrap";
import BookingFlow from "./BookingFlow";

/**
 * Online booking dialog. Full screen on phones; a centred two-column window (steps + summary)
 * on larger screens. Focus stays inside; Escape, the close button or the backdrop close it.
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
      className="fixed inset-0 z-[70] flex items-stretch justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-6"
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
        className="flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl outline-none sm:h-[min(90vh,780px)] sm:max-w-2xl sm:rounded-3xl lg:max-w-5xl"
      >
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
