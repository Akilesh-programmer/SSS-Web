import PropTypes from "prop-types";
import useCall from "../../contexts/useCall";
import { toTelHref } from "../../utils/phone";

/**
 * A real tel: link (so it still works without JavaScript and is crawlable), that on
 * laptops/desktops shows "calling isn't available" with the number instead of failing silently.
 */
const CallLink = ({ number, label, onClick, children, ...rest }) => {
  const { startCall } = useCall();
  return (
    <a
      href={toTelHref(number)}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        startCall({ number, label });
      }}
      {...rest}
    >
      {children}
    </a>
  );
};

CallLink.propTypes = {
  number: PropTypes.string.isRequired,
  label: PropTypes.string,
  onClick: PropTypes.func,
  children: PropTypes.node.isRequired,
};

export default CallLink;
