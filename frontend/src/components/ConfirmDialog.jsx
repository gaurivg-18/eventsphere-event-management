import { useEffect, useRef } from 'react';

// Accessible confirmation dialog. The page keeps the focus inside the dialog
// and closes it with Escape, the Cancel button or a click on the backdrop.
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmTone = 'danger',
  busy = false,
  busyLabel = 'Deleting…',
  error = '',
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const handlers = useRef({ busy, onCancel });
  handlers.current = { busy, onCancel };

  useEffect(() => {
    if (!open) return undefined;

    const previous = document.activeElement;
    cancelRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !handlers.current.busy) {
        handlers.current.onCancel();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget && !busy) {
      onCancel();
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdropClick}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-text"
      >
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-text" className="modal-text">
          {description}
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button
            ref={cancelRef}
            type="button"
            className="btn btn--outline"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn--${confirmTone}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
