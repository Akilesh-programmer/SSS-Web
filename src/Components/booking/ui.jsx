import PropTypes from "prop-types";

export function Spinner({ label = "Loading…" }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-slate-600">
      <span
        className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}
Spinner.propTypes = { label: PropTypes.string };

export function Alert({ tone = "error", children }) {
  const styles = {
    error: "bg-rose-50 text-rose-800 ring-rose-200",
    warning: "bg-amber-50 text-amber-900 ring-amber-200",
    info: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm ring-1 ${styles[tone]}`}
    >
      {children}
    </div>
  );
}
Alert.propTypes = { tone: PropTypes.oneOf(["error", "warning", "info"]), children: PropTypes.node };

export function PrimaryButton({ children, busy, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:bg-emerald-300 ${className}`}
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
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:text-slate-400 ${className}`}
    >
      {children}
    </button>
  );
}
SecondaryButton.propTypes = { children: PropTypes.node, className: PropTypes.string };

/** Doctor photo from the website's assets, or initials. */
export function DoctorAvatar({ doctor, size = "h-14 w-14" }) {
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
      width="56"
      height="56"
      loading="lazy"
      decoding="async"
      className={`${size} shrink-0 rounded-full border-2 border-emerald-100 object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800`}
    >
      {initials || "Dr"}
    </span>
  );
}
DoctorAvatar.propTypes = {
  doctor: PropTypes.shape({ name: PropTypes.string, imagePath: PropTypes.string }).isRequired,
  size: PropTypes.string,
};

export function Summary({ doctor, children }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 p-3 ring-1 ring-emerald-100">
      <DoctorAvatar doctor={doctor} size="h-12 w-12" />
      <div className="min-w-0 text-sm">
        <p className="truncate font-semibold text-slate-900">{doctor.name}</p>
        <div className="text-slate-600">{children ?? doctor.specialty}</div>
      </div>
    </div>
  );
}
Summary.propTypes = {
  doctor: PropTypes.shape({ name: PropTypes.string, specialty: PropTypes.string }).isRequired,
  children: PropTypes.node,
};
