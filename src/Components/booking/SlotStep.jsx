import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FaChevronLeft, FaChevronRight, FaCloudSun, FaRegCalendarAlt, FaSun } from "react-icons/fa";
import CalendarPicker from "./CalendarPicker";
import { bookingApi } from "../../services/bookingApi";
import { addDays, dateParts, formatLongDate, formatTime } from "../../utils/bookingFormat";
import {
  Alert,
  MiniSummary,
  PrimaryButton,
  SecondaryButton,
  Spinner,
  StepFooter,
  StepHeading,
} from "./ui";

const WEEK = 7;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "December 2026", or "Dec – Jan 2027" when the week spans two months. */
function monthLabel(days) {
  if (days.length === 0) {
    return "";
  }
  const [y1, m1] = days[0].date.split("-").map(Number);
  const [y2, m2] = days[days.length - 1].date.split("-").map(Number);
  if (y1 === y2 && m1 === m2) {
    return `${MONTHS[m1 - 1]} ${y1}`;
  }
  return `${MONTHS[m1 - 1].slice(0, 3)} – ${MONTHS[m2 - 1].slice(0, 3)} ${y2}`;
}

/** Week strip of dates (earliest = minDate from the server), then the slot grid for one day. */
export default function SlotStep({ doctor, selected, notice, onFee, onSelect, onBack }) {
  const [from, setFrom] = useState(selected?.date ?? null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(selected?.date ?? null);
  const [picked, setPicked] = useState(selected ?? null);
  const [attempt, setAttempt] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const closeCalendar = useCallback(() => setCalendarOpen(false), []);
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
        onFee?.(res.consultationFeePaise);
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
  }, [doctor.id, from, attempt, onFee]);

  const days = data?.days ?? [];
  const firstDate = days[0]?.date;
  const lastDate = days[days.length - 1]?.date;
  const canGoBack = data && firstDate > data.minDate;
  const canGoForward = data && lastDate && lastDate < data.maxDate;
  const day = days.find((d) => d.date === date);
  const slots = day?.slots ?? [];
  const morning = slots.filter((s) => s.time < "12:00");
  const afternoon = slots.filter((s) => s.time >= "12:00");

  /** Arrow keys move between slots; Up/Down jump a row (column count read from the layout). */
  const onGridKey = (e, index) => {
    const buttons = slotRefs.current.filter(Boolean);
    const top = buttons[index]?.offsetTop;
    const cols = Math.max(1, buttons.filter((b) => b.offsetTop === top).length);
    const moves = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: cols,
      ArrowUp: -cols,
      Home: -index,
      End: buttons.length - 1 - index,
    };
    if (!(e.key in moves)) {
      return;
    }
    e.preventDefault();
    const next = Math.min(buttons.length - 1, Math.max(0, index + moves[e.key]));
    buttons[next]?.focus();
  };

  const isPicked = (s) => picked && picked.date === date && picked.time === s.time;
  const pickedIndex = slots.findIndex(isPicked);
  const focusIndex = pickedIndex >= 0 ? pickedIndex : Math.max(0, slots.findIndex((s) => s.available));

  const slotButton = (s) => {
    const i = slots.indexOf(s);
    const chosen = isPicked(s);
    return (
      <button
        key={s.time}
        ref={(el) => {
          slotRefs.current[i] = el;
        }}
        type="button"
        tabIndex={i === focusIndex ? 0 : -1}
        aria-disabled={!s.available}
        aria-pressed={Boolean(chosen)}
        aria-label={`${formatTime(s.time)}${s.available ? "" : ", booked"}`}
        onKeyDown={(e) => onGridKey(e, i)}
        onClick={() => s.available && setPicked({ date, time: s.time })}
        onDoubleClick={() => s.available && onSelect({ date, time: s.time })}
        className={`min-h-[46px] rounded-xl text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
          !s.available
            ? "cursor-not-allowed bg-slate-50 text-slate-300 line-through decoration-slate-300"
            : chosen
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
              : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-800 hover:ring-emerald-300"
        }`}
      >
        {formatTime(s.time)}
      </button>
    );
  };

  const group = (label, Icon, list) =>
    list.length > 0 && (
      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          <Icon aria-hidden="true" className="text-amber-500" />
          {label}
          <span className="font-normal normal-case text-slate-400">
            · {list.filter((s) => s.available).length} free
          </span>
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{list.map(slotButton)}</div>
      </div>
    );

  return (
    <div>
      <MiniSummary doctor={doctor} />
      <StepHeading title="Pick a date and time" subtitle={`Consultation with ${doctor.name}`} />
      {notice && (
        <div className="mb-4">
          <Alert tone="warning">{notice}</Alert>
        </div>
      )}

      {error ? (
        <div className="space-y-3">
          <Alert title="Couldn't load available times">{error}</Alert>
          <SecondaryButton onClick={() => setAttempt((n) => n + 1)}>Try again</SecondaryButton>
        </div>
      ) : !data ? (
        <Spinner label="Loading available times…" />
      ) : (
        <div
          aria-busy={loading}
          className={`space-y-6 transition-opacity ${loading ? "pointer-events-none opacity-60" : ""}`}
        >
          <section aria-labelledby="pick-date">
            <div className="relative mb-3 flex items-center justify-between gap-3">
              <h4 id="pick-date" className="font-semibold text-slate-900">
                {monthLabel(days)}
              </h4>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCalendarOpen((o) => !o)}
                  aria-expanded={calendarOpen}
                  className={`mr-1 inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ring-1 transition ${
                    calendarOpen
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-300"
                      : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <FaRegCalendarAlt aria-hidden="true" />
                  Calendar
                </button>
                <button
                  type="button"
                  disabled={!canGoBack}
                  onClick={() =>
                    setFrom(addDays(firstDate, -WEEK) < data.minDate ? data.minDate : addDays(firstDate, -WEEK))
                  }
                  aria-label="Earlier dates"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-35"
                >
                  <FaChevronLeft aria-hidden="true" className="text-xs" />
                </button>
                <button
                  type="button"
                  disabled={!canGoForward}
                  onClick={() => setFrom(addDays(lastDate, 1))}
                  aria-label="Later dates"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-35"
                >
                  <FaChevronRight aria-hidden="true" className="text-xs" />
                </button>
              </div>
              {calendarOpen && (
                <CalendarPicker
                  value={date}
                  min={data.minDate}
                  max={data.maxDate}
                  onClose={closeCalendar}
                  onSelect={(d) => {
                    setFrom(d);
                    setDate(d);
                    setCalendarOpen(false);
                  }}
                />
              )}
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="group" aria-label="Dates">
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
                    className={`flex flex-col items-center rounded-2xl px-0.5 py-2.5 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      active
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                        : disabled
                          ? "cursor-not-allowed bg-slate-50 text-slate-300"
                          : "bg-white text-slate-800 ring-1 ring-slate-200 hover:ring-emerald-400"
                    }`}
                  >
                    <span className={`text-[11px] font-semibold uppercase ${active ? "text-emerald-100" : "text-slate-500"} ${disabled ? "text-slate-300" : ""}`}>
                      {p.weekday}
                    </span>
                    <span className="text-lg font-bold leading-tight sm:text-xl">{p.day}</span>
                    <span
                      className={`mt-0.5 hidden text-[10px] font-medium sm:block ${
                        active ? "text-emerald-50" : d.onLeave ? "text-amber-600" : open === 0 ? "text-slate-400" : "text-emerald-700"
                      }`}
                    >
                      {d.onLeave ? "Leave" : open === 0 ? "Full" : `${open} free`}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-1.5 w-1.5 rounded-full sm:hidden ${
                        active ? "bg-white" : d.onLeave ? "bg-amber-400" : open === 0 ? "bg-slate-300" : "bg-emerald-500"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Online booking opens from {formatLongDate(data.minDate)}. For today or tomorrow, please call us.
            </p>
          </section>

          <section aria-labelledby="pick-time" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 id="pick-time" className="font-semibold text-slate-900">
                {date ? formatLongDate(date) : "Choose a time"}
              </h4>
              <div className="flex items-center gap-3 text-xs text-slate-500" aria-hidden="true">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-white ring-1 ring-slate-300" /> Free
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-600" /> Selected
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-slate-100" /> Booked
                </span>
              </div>
            </div>
            {!day ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No dates available in this week. Try later dates.
              </p>
            ) : day.onLeave ? (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">The doctor is on leave this day.</p>
            ) : slots.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No consultation hours this day.</p>
            ) : (
              <div className="space-y-5" role="group" aria-label="Times">
                {group("Morning", FaSun, morning)}
                {group("Afternoon", FaCloudSun, afternoon)}
              </div>
            )}
          </section>
        </div>
      )}

      <StepFooter>
        <SecondaryButton onClick={onBack}>Change doctor</SecondaryButton>
        <div className="flex items-center gap-4">
          {picked && (
            <p className="hidden text-right text-sm text-slate-600 sm:block" aria-live="polite">
              <span className="font-semibold text-slate-900">{formatTime(picked.time)}</span>
              {" · "}
              {formatLongDate(picked.date)}
            </p>
          )}
          <PrimaryButton
            className="w-full sm:w-auto"
            disabled={!picked}
            onClick={() => picked && onSelect(picked)}
          >
            {picked ? (
              <>
                Continue<span className="sm:hidden"> · {formatTime(picked.time)}</span>
              </>
            ) : (
              "Continue"
            )}
          </PrimaryButton>
        </div>
      </StepFooter>
    </div>
  );
}

SlotStep.propTypes = {
  doctor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string }).isRequired,
  selected: PropTypes.shape({ date: PropTypes.string, time: PropTypes.string }),
  notice: PropTypes.string,
  onFee: PropTypes.func,
  onSelect: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
};
