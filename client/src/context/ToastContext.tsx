// ShopSphere - toast notifications
// Lightweight accessible toasts: aria-live region, auto-dismiss,
// single source of feedback for cart/wishlist/form actions.

import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

export type ToastType = 'success' | 'error' | 'info';

interface Toast {
    id: number;
    message: string;
    type: ToastType;
}

interface ToastContextValue {
    toast: (message: string, type?: ToastType) => void;
    dismiss: (id: number) => void;
    toasts: Toast[];
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_DURATION_MS = 3200;

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(1);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback(
        (message: string, type: ToastType = 'info') => {
            const id = nextId.current++;
            setToasts((current) => [...current, { id, message, type }]);
            window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
        },
        [dismiss]
    );

    const value = useMemo(() => ({ toast, dismiss, toasts }), [toast, dismiss, toasts]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="toast-region" role="status" aria-live="polite" aria-atomic="false">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`toast toast--${t.type}`}
                        role={t.type === 'error' ? 'alert' : undefined}
                    >
                        <span className="toast__message">{t.message}</span>
                        <button
                            type="button"
                            className="toast__close"
                            aria-label="Dismiss notification"
                            onClick={() => dismiss(t.id)}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}
