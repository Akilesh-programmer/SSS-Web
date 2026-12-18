import { useEffect, useId, useState } from "react";
import PropTypes from "prop-types";
import { FaLock } from "react-icons/fa";
import { formatLongDate, formatRupees, formatTime } from "../../utils/bookingFormat";
import { validatePatient } from "../../utils/bookingPatient";
import { preloadRazorpay } from "../../utils/razorpay";
import {
  Alert,
  MiniSummary,
  PrimaryButton,
  SecondaryButton,
  StepFooter,
  StepHeading,
} from "./ui";

function Field({ id, label, error, hint, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {optional && <span className="font-normal text-slate-400"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
Field.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  error: PropTypes.string,
  hint: PropTypes.string,
  optional: PropTypes.bool,
  children: PropTypes.node,
};

const inputClass = (error) =>
  `block w-full rounded-xl border-0 bg-white px-3.5 py-3 text-base text-slate-900 ring-1 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 sm:text-sm ${
    error ? "ring-rose-400" : "ring-slate-200"
  }`;

const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
];

export default function DetailsStep({
  doctor,
  slot,
  feePaise,
  value,
  onChange,
  onBack,
  onSubmit,
  submitting,
  error,
}) {
  useEffect(preloadRazorpay, []);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);
  const uid = useId();
  const id = (name) => `${uid}-${name}`;
  const set = (patch) => {
    const next = { ...value, ...patch };
    onChange(next);
    if (touched) {
      setErrors(validatePatient(next));
    }
  };
  const describe = (name) => (errors[name] ? `${id(name)}-error` : undefined);

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    const found = validatePatient(value);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      const target =
        first === "gender"
          ? document.querySelector(`[name="${id("gender")}"]`)
          : document.getElementById(id(first));
      target?.focus();
      return;
    }
    onSubmit({
      patient: {
        name: value.name.trim(),
        phone: value.phone,
        age: Number(value.age),
        gender: value.gender,
        ...(value.email.trim() ? { email: value.email.trim() } : {}),
      },
      ...(value.reason.trim() ? { reason: value.reason.trim() } : {}),
      consent: true,
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <MiniSummary doctor={doctor}>
        {formatLongDate(slot.date)} · {formatTime(slot.time)}
      </MiniSummary>
      <StepHeading title="Patient details" subtitle="Who is the appointment for?" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field id={id("name")} label="Patient's full name" error={errors.name}>
            <input
              id={id("name")}
              autoComplete="name"
              maxLength={100}
              value={value.name}
              onChange={(e) => set({ name: e.target.value })}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={describe("name")}
              className={inputClass(errors.name)}
              placeholder="As on the ID card"
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            id={id("phone")}
            label="Mobile number"
            error={errors.phone}
            hint="We will call you and send the confirmation SMS to this number."
          >
            <div className="flex">
              <span className="inline-flex items-center rounded-l-xl bg-slate-50 px-3.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200">
                +91
              </span>
              <input
                id={id("phone")}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={16}
                value={value.phone}
                onChange={(e) => set({ phone: e.target.value })}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={describe("phone") ?? `${id("phone")}-hint`}
                className={`${inputClass(errors.phone)} rounded-l-none`}
                placeholder="10-digit mobile number"
              />
            </div>
          </Field>
        </div>
        <Field id={id("age")} label="Age" error={errors.age}>
          <input
            id={id("age")}
            type="number"
            inputMode="numeric"
            min={0}
            max={120}
            value={value.age}
            onChange={(e) => set({ age: e.target.value })}
            aria-invalid={Boolean(errors.age)}
            aria-describedby={describe("age")}
            className={inputClass(errors.age)}
            placeholder="Years"
          />
        </Field>
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-slate-700">Gender</legend>
          <div
            className={`grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 ${errors.gender ? "ring-1 ring-rose-400" : ""}`}
            role="radiogroup"
            aria-describedby={describe("gender")}
          >
            {GENDERS.map((g) => (
              <label
                key={g.value}
                className={`flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-600 ${
                  value.gender === g.value
                    ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <input
                  type="radio"
                  name={id("gender")}
                  value={g.value}
                  checked={value.gender === g.value}
                  onChange={() => set({ gender: g.value })}
                  className="sr-only"
                />
                {g.label}
              </label>
            ))}
          </div>
          {errors.gender && (
            <p id={`${id("gender")}-error`} className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.gender}
            </p>
          )}
        </fieldset>
        <div className="sm:col-span-2">
          <Field id={id("email")} label="Email" optional error={errors.email}>
            <input
              id={id("email")}
              type="email"
              autoComplete="email"
              maxLength={254}
              value={value.email}
              onChange={(e) => set({ email: e.target.value })}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={describe("email")}
              className={inputClass(errors.email)}
              placeholder="name@example.com"
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field id={id("reason")} label="Reason for visit" optional error={errors.reason}>
            <textarea
              id={id("reason")}
              rows={2}
              maxLength={500}
              value={value.reason}
              onChange={(e) => set({ reason: e.target.value })}
              aria-describedby={describe("reason")}
              className={inputClass(errors.reason)}
              placeholder="e.g. knee pain for two weeks"
            />
          </Field>
        </div>
      </div>

      <div
        className={`mt-5 rounded-2xl p-4 ring-1 ${errors.consent ? "bg-rose-50/60 ring-rose-200" : "bg-slate-50 ring-slate-100"}`}
      >
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-700">
          <input
            id={id("consent")}
            type="checkbox"
            checked={value.consent}
            onChange={(e) => set({ consent: e.target.checked })}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={describe("consent")}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
          />
          <span>
            I agree that SSS Super Speciality Hospital may use these details to arrange this
            appointment and contact me about it. They are kept securely and are not shared for
            marketing.
          </span>
        </label>
        {errors.consent && (
          <p id={`${id("consent")}-error`} className="mt-1.5 pl-8 text-xs font-medium text-rose-600">
            {errors.consent}
          </p>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <StepFooter>
        <SecondaryButton onClick={onBack}>Change time</SecondaryButton>
        <PrimaryButton type="submit" busy={submitting}>
          <FaLock aria-hidden="true" className="text-sm" />
          {feePaise ? `Continue to pay ${formatRupees(feePaise)}` : "Continue to payment"}
        </PrimaryButton>
      </StepFooter>
    </form>
  );
}

DetailsStep.propTypes = {
  doctor: PropTypes.object.isRequired,
  slot: PropTypes.shape({ date: PropTypes.string, time: PropTypes.string }).isRequired,
  feePaise: PropTypes.number,
  value: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  submitting: PropTypes.bool,
  error: PropTypes.string,
};
