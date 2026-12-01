import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ToastContext } from "../context/toastContext";

const toastSymbols = {
  success: "✓",
  error: "!",
  warning: "⚠",
  info: "i",
};

const ToastNotification = ({ toast, onDismiss }) => {
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => onDismiss(toast.id),
      toast.type === "error" ? 6000 : 4500,
    );
    return () => window.clearTimeout(timeoutId);
  }, [onDismiss, toast.id, toast.type]);

  return (
    <div
      className={`toast-notification toast-${toast.type}`}
      role={toast.type === "error" ? "alert" : "status"}
    >
      <span className="toast-symbol" aria-hidden="true">
        {toastSymbols[toast.type]}
      </span>
      <p className="toast-message">{toast.message}</p>
      <button
        aria-label="Dismiss notification"
        className="toast-dismiss"
        onClick={() => onDismiss(toast.id)}
        type="button"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
};

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((currentToasts) =>
      currentToasts.filter((toast) => toast.id !== id),
    );
  }, []);

  const addToast = useCallback((type, message) => {
    const id = nextId.current;
    nextId.current += 1;
    setToasts((currentToasts) =>
      [...currentToasts, { id, type, message }].slice(-4),
    );
  }, []);

  const toast = useMemo(
    () => ({
      success: (message) => addToast("success", message),
      error: (message) => addToast("error", message),
      warning: (message) => addToast("warning", message),
      info: (message) => addToast("info", message),
    }),
    [addToast],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-label="Notifications"
        className="toast-viewport"
        role="region"
      >
        {toasts.map((notification) => (
          <ToastNotification
            key={notification.id}
            onDismiss={dismissToast}
            toast={notification}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
