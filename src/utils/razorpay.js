/**
 * Loads Razorpay Checkout once per page, only inside the booking flow (BUILD_BRIEF §6):
 * preloaded when the patient-details step opens so the payment window is ready by the time
 * the patient reaches it, and awaited on the payment step.
 */
const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loading = null;

export function loadRazorpay() {
  if (typeof window !== "undefined" && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = CHECKOUT_SRC;
      script.async = true;
      script.onload = () =>
        window.Razorpay
          ? resolve(window.Razorpay)
          : reject(new Error("The payment window did not load."));
      script.onerror = () => {
        loading = null;
        script.remove();
        reject(
          new Error(
            "We couldn't load the payment window. Please check your connection and try again."
          )
        );
      };
      document.body.appendChild(script);
    });
  }
  return loading;
}

/** Starts loading Checkout in the background; a failure is reported later by loadRazorpay(). */
export function preloadRazorpay() {
  loadRazorpay().catch(() => {});
}
