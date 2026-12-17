import { useId, useState } from "react";
import PropTypes from "prop-types";
import { formatLongDate, formatRupees, formatTime } from "../../utils/bookingFormat";
import { validatePatient } from "../../utils/bookingPatient";
import { Alert, PrimaryButton, SecondaryButton, Summary } from "./ui";

function Field({ id, label, error, hint, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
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
  `block w-full rounded-xl border-0 bg-white px-3 py-2.5 text-base sm:text-sm ring-1 focus:ring-2 focus:ring-emerald-600 ${
    error ? "ring-rose-400" : "ring-slate-300"
  }`;

export default function DetailsStep({ doctor, slot, feePaise, value, onChange, onBack, onSubmit, submitting, error }) {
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
      document.getElementById(id(first))?.focus();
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
    <form onSubmit={submit} noValidate className="space-y-4">
      <Summary doctor={doctor}>
        {formatLongDate(slot.date)} at {formatTime(slot.time)}
      </Summary>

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
            />
          </Field>
        </div>
        <Field id={id("phone")} label="Mobile number" error={errors.phone} hint="We will call and send the confirmation SMS here.">
          <div className="flex">
            <span className="inline-flex items-center rounded-l-xl bg-slate-50 px-3 text-sm text-slate-600 ring-1 ring-slate-300">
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
              placeholder="98765 43210"
            />
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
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
            />
          </Field>
          <Field id={id("gender")} label="Gender" error={errors.gender}>
            <select
              id={id("gender")}
              value={value.gender}
              onChange={(e) => set({ gender: e.target.value })}
              aria-invalid={Boolean(errors.gender)}
              aria-describedby={describe("gender")}
              className={inputClass(errors.gender)}
            >
              <option value="">Select</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>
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
            />
          </Field>
        </div>
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm text-slate-700">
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
          <p id={`${id("consent")}-error`} className="mt-1 pl-8 text-xs text-rose-700">
            {errors.consent}
          </p>
        )}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
        <SecondaryButton onClick={onBack}>Change time</SecondaryButton>
        <PrimaryButton type="submit" busy={submitting}>
          {feePaise ? `Continue to pay ${formatRupees(feePaise)}` : "Continue to payment"}
        </PrimaryButton>
      </div>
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
