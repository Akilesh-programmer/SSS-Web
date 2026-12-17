/**
 * Loads Razorpay Checkout only when the payment step opens (BUILD_BRIEF §6), once per page.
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
