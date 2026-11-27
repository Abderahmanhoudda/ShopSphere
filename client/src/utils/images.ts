// Shared presentation concerns for the admin product form.
// IMAGE_CHOICES mirrors the photographic assets in client/public/products.
// Any URL can still be typed; the placeholder remains the neutral fallback.

export const IMAGE_CHOICES: Array<{ value: string; label: string }> = [
    { value: '/products/headphones.webp', label: 'Headphones' },
    { value: '/products/speaker.webp', label: 'Speaker' },
    { value: '/products/smartwatch.webp', label: 'Smartwatch' },
    { value: '/products/keyboard.webp', label: 'Keyboard' },
    { value: '/products/sneakers.webp', label: 'Sneakers' },
    { value: '/products/jacket.webp', label: 'Jacket' },
    { value: '/products/tshirt.webp', label: 'T-shirt' },
    { value: '/products/sunglasses.webp', label: 'Sunglasses' },
    { value: '/products/lamp.webp', label: 'Table lamp' },
    { value: '/products/mugs.webp', label: 'Mug set' },
    { value: '/products/planter.webp', label: 'Planter' },
    { value: '/products/candle.webp', label: 'Candle' },
    { value: '/products/yogamat.webp', label: 'Yoga mat' },
    { value: '/products/bottle.webp', label: 'Bottle' },
    { value: '/products/backpack.webp', label: 'Daypack' },
    { value: '/products/wallet.webp', label: 'Wallet' },
    { value: '/products/tote.webp', label: 'Tote bag' },
    { value: '/products/placeholder.svg', label: 'Placeholder' },
];

// Responsive sources: every catalogue photo has a 400px companion.
// Non-catalogue assets (e.g. the legacy placeholder SVG) keep their src.
export const productSrcSet = (url: string): string | undefined =>
    url.endsWith('.webp')
        ? `${url.replace(/\.webp$/, '@400.webp')} 400w, ${url} 800w`
        : undefined;

// URL-friendly slug from a product name.
export const slugify = (value: string): string =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
