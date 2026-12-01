import { useEffect, useId, useRef } from "react";
import "../styles/confirmDialog.css";

const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loadingLabel = "Working…",
  isLoading = false,
  variant = "danger",
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (event) => {
    event.preventDefault();
    if (!isLoading) {
      onCancel();
    }
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isLoading) {
      onCancel();
    }
  };

  return (
    <dialog
      aria-describedby={messageId}
      aria-labelledby={titleId}
      className={`confirm-dialog confirm-dialog-${variant}`}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      ref={dialogRef}
      role={variant === "danger" ? "alertdialog" : "dialog"}
    >
      <div className="confirm-dialog-content">
        <span className="confirm-dialog-icon" aria-hidden="true">
          {variant === "danger" ? "!" : "?"}
        </span>
        <div className="confirm-dialog-copy">
          <h2 id={titleId}>{title}</h2>
          <p id={messageId}>{message}</p>
        </div>
        <div className="confirm-dialog-actions">
          <button
            className="confirm-dialog-cancel"
            disabled={isLoading}
            onClick={onCancel}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className="confirm-dialog-confirm"
            disabled={isLoading}
            onClick={onConfirm}
            type="button"
          >
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
