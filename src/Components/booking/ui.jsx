import PropTypes from "prop-types";

const cx = (...parts) => parts.filter(Boolean).join(" ");

export function Spinner({ label = "Loading…" }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-slate-500"
    >
      <span
        className="h-8 w-8 animate-spin rounded-full border-[3px] border-emerald-100 border-t-emerald-600"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}
Spinner.propTypes = { label: PropTypes.string };

/** Grey placeholder blocks while a list loads. */
export function Skeleton({ rows = 4, className = "h-20" }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cx("animate-pulse rounded-2xl bg-slate-100", className)} />
      ))}
    </div>
  );
}
Skeleton.propTypes = { rows: PropTypes.number, className: PropTypes.string };

export function Alert({ tone = "error", title, children }) {
  const styles = {
    error: "bg-rose-50 text-rose-800 ring-rose-200",
    warning: "bg-amber-50 text-amber-900 ring-amber-200",
    info: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("rounded-xl px-4 py-3 text-sm leading-relaxed ring-1", styles[tone])}
    >
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}
Alert.propTypes = {
  tone: PropTypes.oneOf(["error", "warning", "info"]),
  title: PropTypes.node,
  children: PropTypes.node,
};

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

export function PrimaryButton({ children, busy, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      className={cx(
        "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-[15px] font-semibold text-white shadow-sm shadow-emerald-600/20 transition",
        "hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none",
        focusRing,
        className
      )}
    >
      {busy && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
PrimaryButton.propTypes = {
  children: PropTypes.node,
  busy: PropTypes.bool,
  className: PropTypes.string,
  disabled: PropTypes.bool,
};

export function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-[15px] sm:px-5 font-semibold text-slate-700 ring-1 ring-slate-200 transition",
        "hover:bg-slate-50 hover:ring-slate-300 disabled:cursor-not-allowed disabled:text-slate-400",
        focusRing,
        className
      )}
    >
      {children}
    </button>
  );
}
SecondaryButton.propTypes = { children: PropTypes.node, className: PropTypes.string };

/**
 * The step's buttons, stuck to the bottom of the scrolling area so the main action is always
 * visible (phones included). Secondary action on the left, primary on the right.
 */
export function StepFooter({ children }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-slate-100 bg-white px-4 py-3 shadow-[0_-6px_16px_-12px_rgba(15,23,42,0.25)] sm:-mx-6 sm:px-6">
      <div className="flex items-center justify-between gap-3 [&>*:last-child]:flex-1 sm:[&>*:last-child]:flex-none">
        {children}
      </div>
    </div>
  );
}
StepFooter.propTypes = { children: PropTypes.node };

export function StepHeading({ title, subtitle }) {
  return (
    <div className="mb-4">
      <h3 className="font-display text-lg font-bold text-slate-900 sm:text-xl">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}
StepHeading.propTypes = { title: PropTypes.node.isRequired, subtitle: PropTypes.node };

/** Doctor photo from the website's assets, or initials. */
export function DoctorAvatar({ doctor, size = "h-14 w-14", ring = "ring-2 ring-white" }) {
  const initials = doctor.name
    .replace(/^Dr\.?\s*/i, "")
    .split(/\s+/)
    .filter((p) => p.length > 1)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  return doctor.imagePath ? (
    <img
      src={doctor.imagePath}
      alt=""
      width="64"
      height="64"
      loading="lazy"
      decoding="async"
      className={cx(size, ring, "shrink-0 rounded-full bg-slate-100 object-cover shadow-sm")}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cx(
        size,
        ring,
        "flex shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800 shadow-sm"
      )}
    >
      {initials || "Dr"}
    </span>
  );
}
DoctorAvatar.propTypes = {
  doctor: PropTypes.shape({ name: PropTypes.string, imagePath: PropTypes.string }).isRequired,
  size: PropTypes.string,
  ring: PropTypes.string,
};

/** Compact doctor + date line shown above a step on screens without the side summary. */
export function MiniSummary({ doctor, children }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100 lg:hidden">
      <DoctorAvatar doctor={doctor} size="h-11 w-11" />
      <div className="min-w-0 text-sm">
        <p className="truncate font-semibold text-slate-900">{doctor.name}</p>
        <div className="truncate text-slate-500">{children ?? doctor.specialty}</div>
      </div>
    </div>
  );
}
MiniSummary.propTypes = {
  doctor: PropTypes.shape({ name: PropTypes.string, specialty: PropTypes.string }).isRequired,
  children: PropTypes.node,
};
