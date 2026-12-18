/**
 * Phone helpers shared by every "call" button on the site.
 */

/** Numbers shown on the site (display form) — keep in sync with SITE_CONFIG.contact. */
export const PHONES = {
  /** The one number every "Call Now" button dials (appointments and enquiries; also WhatsApp) */
  appointments: "+91 7729 888777",
  /** 24/7 emergency: used only by the Emergency buttons */
  emergency: "+91 89259 31193",
};

/** "0424 - 2888777" -> "04242888777", "+91 7729 888777" -> "+917729888777" */
export function toDialString(number) {
  return String(number).replace(/[^0-9+]/g, "");
}

export function toTelHref(number) {
  return `tel:${toDialString(number)}`;
}

/**
 * Best guess whether this device can place a phone call from a tel: link.
 * Phones (and iPads, which hand calls to a paired iPhone) can; laptops and desktops
 * usually cannot, and clicking tel: there either does nothing or shows an OS error.
 */
export function canPlaceCalls() {
  if (typeof navigator === "undefined") {
    return false;
  }
  if (navigator.userAgentData && navigator.userAgentData.mobile === true) {
    return true;
  }
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPod|iPad|Windows Phone|IEMobile|Opera Mini|Mobile/i.test(ua)) {
    return true;
  }
  // iPadOS 13+ identifies as a Mac; tell it apart by touch support.
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) {
    return true;
  }
  return false;
}
