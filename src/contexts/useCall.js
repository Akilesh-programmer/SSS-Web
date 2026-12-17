import { useContext } from "react";
import { CallContext } from "./callContext";

/**
 * startCall({ number, label }): dials on phones; on laptops/desktops shows a dialog
 * explaining that no calling app is available, with the number to copy.
 */
export default function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error("useCall must be used inside <CallProvider>");
  }
  return ctx;
}
