import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { createPortal } from "react-dom";
import { FaPhoneSlash, FaTimes, FaCopy, FaCheck, FaPhone } from "react-icons/fa";
import useFocusTrap from "../../hooks/useFocusTrap";
import { toDialString, toTelHref } from "../../utils/phone";

/**
 * Shown when someone clicks a call button on a laptop or desktop, where tel: links usually
 * have no app to open them. Gives the number to copy instead of silently doing nothing.
 */
const CallUnavailableDialog = ({ isOpen, number, label, onClose }) => {
  const dialogRef = useRef(null);
  const [copied, setCopied] = useState(false);
  useFocusTrap(dialogRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  const copy = async () => {
    const text = toDialString(number);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers: fall back to a temporary text field.
      const field = document.createElement("textarea");
      field.value = text;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
  };

  return createPortal(
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="call-unavailable-title"
        aria-describedby="call-unavailable-text"
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-2 text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <FaTimes className="text-sm" />
        </button>

        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
          <FaPhoneSlash className="text-xl text-amber-600" aria-hidden="true" />
        </div>
        <h2
          id="call-unavailable-title"
          className="text-center text-lg font-semibold text-slate-800"
        >
          Calling isn&apos;t available on this device
        </h2>
        <p
          id="call-unavailable-text"
          className="mt-2 text-center text-sm text-slate-600"
        >
          This computer has no app that can make phone calls. Please call
          {label ? ` ${label}` : " us"} from your phone:
        </p>

        <p className="mt-4 text-center text-2xl font-bold tracking-wide text-emerald-700 select-all">
          {number}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={copy}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />}
            {copied ? "Number copied" : "Copy number"}
          </button>
          <a
            href={toTelHref(number)}
            onClick={onClose}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <FaPhone aria-hidden="true" />
            I have a calling app on this computer
          </a>
        </div>
        <p className="sr-only" aria-live="polite">
          {copied ? "Number copied to clipboard" : ""}
        </p>
      </div>
    </div>,
    document.body
  );
};

CallUnavailableDialog.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  number: PropTypes.string.isRequired,
  label: PropTypes.string,
  onClose: PropTypes.func.isRequired,
};

export default CallUnavailableDialog;
