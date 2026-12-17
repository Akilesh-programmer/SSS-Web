import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { bookingApi } from "../../services/bookingApi";
import { addDays, dateParts, formatLongDate, formatTime } from "../../utils/bookingFormat";
import { Alert, SecondaryButton, Spinner, Summary } from "./ui";

const WEEK = 7;

/** Week strip of dates (earliest = minDate from the server), then the slot grid for one day. */
export default function SlotStep({ doctor, selected, notice, onSelect, onBack }) {
  const [from, setFrom] = useState(selected?.date ?? null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [date, setDate] = useState(selected?.date ?? null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const slotRefs = useRef([]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    bookingApi
      .availability(doctor.id, { from: from ?? undefined, days: WEEK }, { signal: controller.signal })
      .then((res) => {
        setData(res);
        setError(null);
        setLoading(false);
        setDate((current) => {
          if (current && res.days.some((d) => d.date === current)) {
            return current;
          }
          const firstOpen = res.days.find((d) => !d.onLeave && d.slots.some((s) => s.available));
          return firstOpen?.date ?? res.days[0]?.date ?? null;
        });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [doctor.id, from, attempt]);

  const days = data?.days ?? [];
  const firstDate = days[0]?.date;
  const lastDate = days[days.length - 1]?.date;
  const canGoBack = data && firstDate > data.minDate;
  const canGoForward = data && lastDate && lastDate < data.maxDate;
  const day = days.find((d) => d.date === date);
  const slots = day?.slots ?? [];

  /** Arrow keys move between slots; Up/Down jump a row (column count read from the layout). */
  const onGridKey = (e, index) => {
    const buttons = slotRefs.current.filter(Boolean);
    const top = buttons[0]?.offsetTop;
    const cols = Math.max(1, buttons.filter((b) => b.offsetTop === top).length);
    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -index, End: buttons.length - 1 - index };
    if (!(e.key in moves)) {
      return;
    }
    e.preventDefault();
    const next = Math.min(buttons.length - 1, Math.max(0, index + moves[e.key]));
    buttons[next]?.focus();
  };

  const selectedIndex = slots.findIndex((s) => selected && s.time === selected.time && date === selected.date);
  const focusIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, slots.findIndex((s) => s.available));

  return (
    <div className="space-y-4">
      <Summary doctor={doctor} />
      {notice && <Alert tone="warning">{notice}</Alert>}

      {error ? (
        <div className="space-y-3">
          <Alert>{error}</Alert>
          <SecondaryButton onClick={() => setAttempt((n) => n + 1)}>Try again</SecondaryButton>
        </div>
      ) : !data ? (
        <Spinner label="Loading available times…" />
      ) : (
        <div
          aria-busy={loading}
          className={`space-y-4 transition-opacity ${loading ? "pointer-events-none opacity-60" : ""}`}
        >
          <section aria-labelledby="pick-date">
            <div className="mb-2 flex items-center justify-between">
              <h3 id="pick-date" className="text-sm font-semibold text-slate-900">
                Choose a date
              </h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={!canGoBack}
                  onClick={() => setFrom(addDays(firstDate, -WEEK) < data.minDate ? data.minDate : addDays(firstDate, -WEEK))}
                  aria-label="Earlier dates"
                  className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-40"
                >
                  <FaChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!canGoForward}
                  onClick={() => setFrom(addDays(lastDate, 1))}
                  aria-label="Later dates"
                  className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-40"
                >
                  <FaChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2" role="group" aria-label="Dates">
              {days.map((d) => {
                const p = dateParts(d.date);
                const open = d.slots.filter((s) => s.available).length;
                const disabled = d.onLeave || open === 0;
                const active = d.date === date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    aria-label={`${formatLongDate(d.date)}, ${d.onLeave ? "doctor on leave" : open === 0 ? "fully booked" : `${open} times free`}`}
                    onClick={() => setDate(d.date)}
                    className={`flex flex-col items-center rounded-xl px-0.5 py-2 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                      active
                        ? "bg-emerald-600 text-white shadow"
                        : disabled
                          ? "cursor-not-allowed bg-slate-50 text-slate-400"
                          : "bg-white text-slate-800 ring-1 ring-slate-200 hover:ring-emerald-400"
                    }`}
                  >
                    <span className="text-[11px] uppercase">{p.weekday}</span>
                    <span className="text-lg font-bold leading-tight">{p.day}</span>
                    <span className="text-[11px]">{p.month}</span>
                    <span className={`mt-0.5 text-[10px] ${active ? "text-emerald-50" : ""}`}>
                      {d.onLeave ? "Leave" : open === 0 ? "Full" : `${open} free`}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Online booking opens from {formatLongDate(data.minDate)}. For today or tomorrow, please call us.
            </p>
          </section>

          <section aria-labelledby="pick-time">
            <h3 id="pick-time" className="mb-2 text-sm font-semibold text-slate-900">
              {date ? `Times on ${formatLongDate(date)}` : "Choose a time"}
            </h3>
            {!day ? (
              <p className="text-sm text-slate-500">No dates available in this week. Try later dates.</p>
            ) : day.onLeave ? (
              <p className="text-sm text-slate-500">The doctor is on leave this day.</p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-slate-500">No consultation hours this day.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="group" aria-label="Times">
                {slots.map((s, i) => {
                  const isSelected = selected && selected.date === date && selected.time === s.time;
                  return (
                    <button
                      key={s.time}
                      ref={(el) => {
                        slotRefs.current[i] = el;
                      }}
                      type="button"
                      tabIndex={i === focusIndex ? 0 : -1}
                      aria-disabled={!s.available}
                      aria-pressed={Boolean(isSelected)}
                      aria-label={`${formatTime(s.time)}${s.available ? "" : ", taken"}`}
                      onKeyDown={(e) => onGridKey(e, i)}
                      onClick={() => s.available && onSelect({ date, time: s.time }, data.consultationFeePaise)}
                      className={`min-h-[44px] rounded-xl text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                        !s.available
                          ? "cursor-not-allowed bg-slate-100 text-slate-400 line-through"
                          : isSelected
                            ? "bg-emerald-600 text-white"
                            : "bg-white text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50"
                      }`}
                    >
                      {formatTime(s.time)}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <div className="pt-2">
        <SecondaryButton onClick={onBack}>Change doctor</SecondaryButton>
      </div>
    </div>
  );
}

SlotStep.propTypes = {
  doctor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string }).isRequired,
  selected: PropTypes.shape({ date: PropTypes.string, time: PropTypes.string }),
  notice: PropTypes.string,
  onSelect: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
};
