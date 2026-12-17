# SSS-Web (PUBLIC)

Public website of SSS Super Speciality Hospital, Erode (ssshospitals.in).
React 19 + Vite + Tailwind CSS 4 + React Router 7 + framer-motion, deployed on Vercel.
Branches: `dev` for work, `main` is production (merged by PR from `dev`).

Commands: `npm run dev` (:5173), `npm run lint`, `npm run build`. Never run `npm run deploy` or `vercel` from Claude Code.

## Online booking (added for the appointments project)

- This repo is PUBLIC. Only the patient booking UI belongs here. No secrets, no server code, no admin dashboard.
- The booking backend is the private sibling repo `../SSS-Appointments`; its API contract is `../SSS-Appointments/docs/API.md`.
- Booking work happens only on branch `feature/online-booking`, created from `dev`. Do not commit to `dev` or `main` directly, do not run `npm run deploy` or `vercel`.
- Booking is behind `VITE_ONLINE_BOOKING` (default false). Every "Book Appointment" button calls `openAppointment()` from `useAppointment()` (`src/contexts/AppointmentProvider.jsx`). With the flag off it opens the "Book an Appointment" modal that lists the phone numbers; with it on it opens the online booking flow.
- Phone calls go through `CallLink` / `useCall().startCall()` (`src/contexts/CallProvider.jsx`). On a phone it dials; on a computer it shows "Calling isn't available on this device" with the number and a copy button. Do not add raw `tel:` links; numbers live in `src/utils/phone.js`.
- API base URL comes from `siteConfig.api.baseUrl` (`VITE_API_URL`). Locally: `http://localhost:4000`.
- Do not change the static doctor pages, SEO pre-rendering or sitemap in this phase. `src/data/DoctorDepartmentData.js` stays as is; the booking flow gets doctors from the API and matches website doctors by `webId` (= website `id`).
- Booking flow: `src/Components/booking/` (`BookingModal` lazy-loaded by `AppointmentProvider`, `BookingFlow` steps doctor → slot → details → payment → done). API calls only through `src/services/bookingApi.js`; helpers in `src/utils/bookingFormat.js`, `bookingPatient.js` (same validation rules as the API), `razorpay.js` (loads Checkout on demand). Amount, dates and slot rules always come from the API.
- `BookDoctorButton` adds "Book Appointment" to doctor cards only while the flag is on (the cards' old buttons were removed on request; with the flag off they look unchanged).
- `vercel.json` CSP allows `checkout.razorpay.com` (script, frame), `api.razorpay.com` (frame) and `api.ssshospitals.in` + `lumberjack.razorpay.com` (connect). Change it if the API URL changes.
- Copy `.env.example` to `.env.local` to try booking locally (needs the SSS-Appointments API running).
- Run `npm run lint` and `npm run build` before committing.
