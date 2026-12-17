/**
 * Public booking API (SSS-Appointments). Contract: SSS-Appointments/docs/API.md.
 * No secrets here: only public endpoints, no cookies.
 */
import { SITE_CONFIG } from "../config/site";

const BASE = SITE_CONFIG.api.baseUrl.replace(/\/$/, "");
const TIMEOUT_MS = 15000;

const FRIENDLY = {
  NETWORK:
    "We couldn't reach the booking service. Please check your internet connection and try again.",
  TIMEOUT: "The booking service is taking too long to answer. Please try again.",
  INTERNAL_ERROR: "Something went wrong on our side. Please try again, or call us to book.",
  RATE_LIMITED: "Too many attempts. Please wait a minute and try again.",
};

export class BookingApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK" } = {}) {
    super(message);
    this.name = "BookingApiError";
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = "GET", body, signal } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: "omit",
    });
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    const code = timedOut ? "TIMEOUT" : "NETWORK";
    throw new BookingApiError(FRIENDLY[code], { code });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const code = data?.error?.code ?? `HTTP_${res.status}`;
    const message =
      FRIENDLY[code] ?? data?.error?.message ?? "Something went wrong. Please try again.";
    throw new BookingApiError(message, { status: res.status, code });
  }
  return data;
}

export const bookingApi = {
  departments: (opts) => request("/api/public/departments", opts),

  doctors: (opts) => request("/api/public/doctors", opts),

  availability: (doctorId, { from, days = 7 } = {}, opts) => {
    const params = new URLSearchParams({ days: String(days) });
    if (from) {
      params.set("from", from);
    }
    return request(
      `/api/public/doctors/${encodeURIComponent(doctorId)}/availability?${params}`,
      opts
    );
  },

  createBooking: (body) => request("/api/public/bookings", { method: "POST", body }),

  verifyPayment: (bookingId, response) =>
    request(`/api/public/bookings/${encodeURIComponent(bookingId)}/verify`, {
      method: "POST",
      body: {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      },
    }),
};

/** Errors that mean "pick another slot" rather than "fix the form". */
export const SLOT_ERRORS = new Set([
  "SLOT_TAKEN",
  "DOCTOR_ON_LEAVE",
  "INVALID_SLOT",
  "DATE_NOT_BOOKABLE",
]);
