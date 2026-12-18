import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import { formatLongDate } from "../../utils/bookingFormat";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

/**
 * Month calendar to jump to any bookable date (between `min` and `max`, both "YYYY-MM-DD").
 * Escape or a click outside closes it without closing the booking window.
 */
export default function CalendarPicker({ value, min, max, onSelect, onClose }) {
  const start = value || min;
  const [view, setView] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 });
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el?.querySelector('[aria-pressed="true"], button[data-day]:not(:disabled)')?.focus();
    // Native listener on the popover itself, so Escape stops here and does not reach the
    // booking window's own Escape handler.
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    // Clicks in the row that holds the toggle button are handled by that button.
    const onDown = (e) => {
      const area = el?.parentElement ?? el;
      if (area && !area.contains(e.target)) {
        onClose();
      }
    };
    el?.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      el?.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthStart = iso(view.y, view.m, 1);
  const monthEnd = iso(view.y, view.m, daysInMonth);
  const canPrev = monthStart > min;
  const canNext = monthEnd < max;
  const shift = (delta) =>
    setView(({ y, m }) => {
      const t = m + delta;
      return { y: y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
    });

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Choose a date"
      className="absolute right-0 top-full z-30 mt-2 w-[19rem] rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200"
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={!canPrev}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30"
        >
          <FaChevronLeft aria-hidden="true" className="text-xs" />
        </button>
        <p className="font-semibold text-slate-900" aria-live="polite">
          {MONTHS[view.m]} {view.y}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shift(1)}
            disabled={!canNext}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30"
          >
            <FaChevronRight aria-hidden="true" className="text-xs" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <FaTimes aria-hidden="true" className="text-xs" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pb-1 text-[11px] font-semibold text-slate-400">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) {
            return <span key={`x${i}`} />;
          }
          const date = iso(view.y, view.m, d);
          const disabled = date < min || date > max;
          const selected = date === value;
          return (
            <button
              key={date}
              type="button"
              data-day
              disabled={disabled}
              aria-pressed={selected}
              aria-label={formatLongDate(date)}
              onClick={() => onSelect(date)}
              className={`h-9 rounded-xl text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                selected
                  ? "bg-emerald-600 text-white shadow-sm"
                  : disabled
                    ? "cursor-not-allowed text-slate-300"
                    : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Bookable from {formatLongDate(min)} to {formatLongDate(max)}.
      </p>
    </div>
  );
}

CalendarPicker.propTypes = {
  value: PropTypes.string,
  min: PropTypes.string.isRequired,
  max: PropTypes.string.isRequired,
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};
