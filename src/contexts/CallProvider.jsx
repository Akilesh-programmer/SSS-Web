import { useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { CallContext } from "./callContext";
import { canPlaceCalls, toTelHref } from "../utils/phone";
import CallUnavailableDialog from "../Components/ui/CallUnavailableDialog";

export default function CallProvider({ children }) {
  const [pending, setPending] = useState(null);

  const startCall = useCallback(({ number, label }) => {
    if (canPlaceCalls()) {
      window.location.href = toTelHref(number);
      return;
    }
    setPending({ number, label });
  }, []);

  const close = useCallback(() => setPending(null), []);
  const value = useMemo(() => ({ startCall }), [startCall]);

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallUnavailableDialog
        isOpen={pending !== null}
        number={pending?.number ?? ""}
        label={pending?.label}
        onClose={close}
      />
    </CallContext.Provider>
  );
}

CallProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
