// ShopSphere - empty & loading states (UX rule: never show a blank area)

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconPackage } from './Icons';

interface EmptyProps {
    title: string;
    message: string;
    actionLabel?: string;
    actionTo?: string;
    icon?: ReactNode;
}

export function EmptyState({ title, message, actionLabel, actionTo, icon }: EmptyProps) {
    return (
        <div className="empty-state" role="status">
            <span className="empty-state__icon" aria-hidden="true">
                {icon ?? <IconPackage size={34} />}
            </span>
            <h2 className="empty-state__title">{title}</h2>
            <p className="empty-state__message">{message}</p>
            {actionLabel && actionTo && (
                <Link to={actionTo} className="btn btn--primary">
                    {actionLabel}
                </Link>
            )}
        </div>
    );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
    return (
        <div className="loading-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span className="sr-only">{label}</span>
        </div>
    );
}

export function ErrorState({
    message,
    onRetry,
}: {
    message: string;
    onRetry?: () => void;
}) {
    return (
        <div className="error-state" role="alert">
            <p className="error-state__message">{message}</p>
            {onRetry && (
                <button type="button" className="btn btn--secondary" onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    );
}
