// ShopSphere - shared pricing rules
// Mirrors server/src/config.js exactly so the UI can show shipping
// estimates before checkout. If the server policy changes, change both.

export const FREE_SHIPPING_CENTS = 5000;
export const SHIPPING_FLAT_CENTS = 599;

export const shippingFor = (subtotalCents: number): number =>
    subtotalCents >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_FLAT_CENTS;
