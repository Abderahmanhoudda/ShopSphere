// ShopSphere - confirmation dialog for destructive actions
// Escape closes, focus moves to the safe action, backdrop click closes.

import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
    open: boolean;
    title: string;
    message: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    /** Disables the confirm button while an async action is running */
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    busy = false,
    onConfirm,
    onCancel,
}: Props) {
    const cancelRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        cancelRef.current?.focus();
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, onCancel]);

    if (!open) return null;

    return (
        <div className="dialog-backdrop" onMouseDown={onCancel}>
            <div
                className="dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                onMouseDown={(e) => e.stopPropagation()}
            >
                <h2 className="dialog__title" id="confirm-title">
                    {title}
                </h2>
                <div className="dialog__message">{message}</div>
                <div className="dialog__actions">
                    <button
                        ref={cancelRef}
                        type="button"
                        className="btn btn--ghost"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy ? 'Working…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
