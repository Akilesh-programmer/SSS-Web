import { useEffect, useId, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { FaChevronRight, FaSearch } from "react-icons/fa";
import { bookingApi } from "../../services/bookingApi";
import { Alert, DoctorAvatar, SecondaryButton, Spinner } from "./ui";

/** Doctors come from the booking API (the database), not the static website list. */
export default function DoctorStep({ onSelect }) {
  const [doctors, setDoctors] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState(null);
  const [department, setDepartment] = useState("");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const deptId = useId();
  const searchId = useId();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      bookingApi.doctors({ signal: controller.signal }),
      bookingApi.departments({ signal: controller.signal }),
    ])
      .then(([docs, depts]) => {
        setDoctors(docs);
        setDepartments(depts);
        setError(null);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      });
    return () => controller.abort();
  }, [attempt]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (doctors ?? []).filter(
      (d) =>
        (!department || d.departments.some((x) => x.slug === department)) &&
        (!q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q))
    );
  }, [doctors, department, query]);

  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <SecondaryButton onClick={() => setAttempt((n) => n + 1)}>Try again</SecondaryButton>
      </div>
    );
  }
  if (!doctors) {
    return <Spinner label="Loading doctors…" />;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Choose the doctor you would like to see.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={deptId} className="mb-1 block text-sm font-medium text-slate-700">
            Department
          </label>
          <select
            id={deptId}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="block w-full rounded-xl border-0 bg-white px-3 py-2.5 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-emerald-600"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={searchId} className="mb-1 block text-sm font-medium text-slate-700">
            Search
          </label>
          <div className="relative">
            <FaSearch
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Doctor name or speciality"
              className="block w-full rounded-xl border-0 bg-white py-2.5 pl-9 pr-3 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500" aria-live="polite">
        {shown.length} doctor{shown.length === 1 ? "" : "s"}
      </p>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No doctor matches. Try another department or name.
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => onSelect(d)}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:ring-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <DoctorAvatar doctor={d} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900">{d.name}</span>
                  <span className="block text-sm text-emerald-700">{d.specialty}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {d.departments.map((x) => x.name).join(", ")}
                  </span>
                </span>
                <FaChevronRight aria-hidden="true" className="shrink-0 text-slate-400" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

DoctorStep.propTypes = { onSelect: PropTypes.func.isRequired };
