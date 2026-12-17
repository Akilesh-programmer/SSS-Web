/** Patient form for online booking: same rules as the API, so most mistakes are caught before sending. */
export const emptyPatient = {
  name: "",
  phone: "",
  age: "",
  gender: "",
  email: "",
  reason: "",
  consent: false,
};

const digitsOnly = (phone) =>
  phone.replace(/[\s()-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0(?=\d{10}$))/, "");

export function validatePatient(v) {
  const errors = {};
  const name = v.name.trim();
  if (name.length < 2) {
    errors.name = "Please enter the patient's full name.";
  } else if (/[<>]/.test(name)) {
    errors.name = "The name contains characters that are not allowed.";
  }
  if (!/^[6-9]\d{9}$/.test(digitsOnly(v.phone))) {
    errors.phone = "Enter a 10-digit Indian mobile number.";
  }
  const age = Number(v.age);
  if (v.age === "" || !Number.isInteger(age) || age < 0 || age > 120) {
    errors.age = "Enter the age in years (0–120).";
  }
  if (!v.gender) {
    errors.gender = "Please choose one.";
  }
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
    errors.email = "This email address does not look right.";
  }
  if (v.reason.length > 500) {
    errors.reason = "Please keep it under 500 characters.";
  }
  if (!v.consent) {
    errors.consent = "Please agree so we can arrange your appointment.";
  }
  return errors;
}
