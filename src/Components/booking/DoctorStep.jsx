import { useEffect, useId, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { FaChevronDown, FaChevronRight, FaHospital, FaSearch, FaTimesCircle } from "react-icons/fa";
import { bookingApi } from "../../services/bookingApi";
import { Alert, DoctorAvatar, SecondaryButton, Skeleton, StepHeading } from "./ui";

/** Doctors come from the booking API (the database), not the static website list. */
export default function DoctorStep({ selectedId, onSelect }) {
  const [doctors, setDoctors] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState(null);
  const [department, setDepartment] = useState("");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const searchId = useId();
  const deptId = useId();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      bookingApi.doctors({ signal: controller.signal }),
      bookingApi.departments({ signal: controller.signal }),
    ])
      .then(([docs, depts]) => {
        setDoctors(docs);
        // Only departments that have at least one doctor.
        setDepartments(depts.filter((d) => docs.some((doc) => doc.departments.some((x) => x.slug === d.slug))));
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
        (!q ||
          d.name.toLowerCase().includes(q) ||
          d.specialty.toLowerCase().includes(q) ||
          d.departments.some((x) => x.name.toLowerCase().includes(q)))
    );
  }, [doctors, department, query]);

  return (
    <div className="pb-6">
      <StepHeading title="Who would you like to see?" subtitle="Search by name, speciality or department." />

      {error ? (
        <div className="space-y-4">
          <Alert title="Couldn't load doctors">{error}</Alert>
          <SecondaryButton onClick={() => setAttempt((n) => n + 1)}>Try again</SecondaryButton>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor={searchId} className="sr-only">
                Search doctors
              </label>
              <FaSearch
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search doctors or specialities"
                className="block w-full rounded-xl border-0 bg-white py-3 pl-11 pr-10 text-base text-slate-900 ring-1 ring-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                >
                  <FaTimesCircle aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="relative sm:w-64">
              <label htmlFor={deptId} className="sr-only">
                Department
              </label>
              <FaHospital
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                id={deptId}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={`block w-full appearance-none rounded-xl border-0 bg-white py-3 pl-11 pr-10 text-base ring-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 sm:text-sm ${
                  department ? "font-semibold text-emerald-800 ring-emerald-300" : "text-slate-700 ring-slate-200"
                }`}
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
              <FaChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400"
              />
            </div>
          </div>

          <div className="mt-4 mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500" aria-live="polite">
              {doctors ? `${shown.length} doctor${shown.length === 1 ? "" : "s"}` : "Loading doctors…"}
            </p>
            {(query || department) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setDepartment("");
                }}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {!doctors ? (
            <Skeleton rows={4} />
          ) : shown.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-6 py-10 text-center">
              <p className="font-medium text-slate-700">No doctor matches your search.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setDepartment("");
                }}
                className="mt-2 text-sm font-semibold text-emerald-700 hover:underline"
              >
                Show all doctors
              </button>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {shown.map((d) => {
                const active = d.id === selectedId;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(d)}
                      className={`group flex h-full w-full items-center gap-3 rounded-2xl p-3.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                        active
                          ? "bg-emerald-50 ring-2 ring-emerald-600"
                          : "bg-white ring-1 ring-slate-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-emerald-300"
                      }`}
                    >
                      <DoctorAvatar doctor={d} size="h-14 w-14" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-slate-900">{d.name}</span>
                        <span className="line-clamp-1 block text-sm text-emerald-700">
                          {d.specialty}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block text-xs text-slate-500">
                          {d.departments.map((x) => x.name).join(" · ")}
                        </span>
                      </span>
                      <FaChevronRight
                        aria-hidden="true"
                        className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

DoctorStep.propTypes = { selectedId: PropTypes.string, onSelect: PropTypes.func.isRequired };
