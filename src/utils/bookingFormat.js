const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parse = (date) => new Date(`${date}T00:00:00Z`);

/** "2026-12-20" -> { weekday: "Sun", day: 20, month: "Dec" } */
export function dateParts(date) {
  const d = parse(date);
  return { weekday: DAYS[d.getUTCDay()], day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] };
}

/** "2026-12-20" -> "Sunday, 20 Dec 2026" */
export function formatLongDate(date) {
  const d = parse(date);
  return `${LONG_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "14:30" -> "2:30 PM" */
export function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const formatRupees = (paise) =>
  `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

export function addDays(date, days) {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const icsStamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** A calendar file for the appointment (IST = UTC+5:30, no daylight saving). */
export function appointmentIcs({ reference, doctorName, date, time, address }) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const start = new Date(Date.UTC(y, mo - 1, d, h, mi) - 330 * 60000);
  const end = new Date(start.getTime() + 15 * 60000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SSS Hospital//Appointments//EN",
    "BEGIN:VEVENT",
    `UID:${reference}@ssshospitals.in`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${icsText(`Appointment with ${doctorName}`)}`,
    `DESCRIPTION:${icsText(`SSS Super Speciality Hospital. Booking reference ${reference}.`)}`,
    `LOCATION:${icsText(address)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Start/end of the 15-minute visit as UTC "YYYYMMDDTHHMMSSZ" (IST is UTC+5:30). */
function visitUtc(date, time) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const start = new Date(Date.UTC(y, mo - 1, d, h, mi) - 330 * 60000);
  const end = new Date(start.getTime() + 15 * 60000);
  return { start, end };
}

/** Opens a pre-filled event in Google Calendar (works on any computer or phone). */
export function googleCalendarUrl({ reference, doctorName, date, time, address }) {
  const { start, end } = visitUtc(date, time);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Appointment with ${doctorName}`,
    dates: `${icsStamp(start)}/${icsStamp(end)}`,
    details: `SSS Super Speciality Hospital. Booking reference ${reference}.`,
    location: address,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Opens a pre-filled event in Outlook on the web (Outlook.com / Microsoft 365). */
export function outlookCalendarUrl({ reference, doctorName, date, time, address }) {
  const { start, end } = visitUtc(date, time);
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: `Appointment with ${doctorName}`,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
    body: `SSS Super Speciality Hospital. Booking reference ${reference}.`,
    location: address,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
}
