// ShopSphere - formatting helpers

// Money is stored as integer cents everywhere on the server.
const moneyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});

export const formatMoney = (cents: number): string => moneyFormatter.format(cents / 100);

// Parse a user-typed dollar amount ("19.99") into integer cents.
// Returns null when the value is not a valid positive price.
export const dollarsToCents = (value: string): number | null => {
    const trimmed = value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
    const cents = Math.round(parseFloat(trimmed) * 100);
    return cents > 0 ? cents : null;
};

// Cents back to a plain dollar string for editing in forms.
export const centsToDollars = (cents: number): string => (cents / 100).toFixed(2);

export const formatDate = (iso: string): string => {
    const date = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

export const formatDateTime = (iso: string): string => {
    const date = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

// Human label for order statuses (used in badges and selects).
export const statusLabel = (status: string): string =>
    status.charAt(0).toUpperCase() + status.slice(1);
