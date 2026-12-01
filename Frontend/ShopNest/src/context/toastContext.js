import { createContext, useContext } from "react";

export const ToastContext = createContext(null);

export const useToast = () => {
  const toast = useContext(ToastContext);
  if (!toast) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return toast;
};
