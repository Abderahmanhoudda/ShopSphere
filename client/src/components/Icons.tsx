// ShopSphere - hand-drawn stroke icon set (no emoji, no icon dependency)
// All icons inherit color from `currentColor` and take an optional size.

import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = ({ size = 20, ...props }: IconProps): SVGProps<SVGSVGElement> => ({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
    ...props,
});

export const IconSearch = (p: IconProps) => (
    <svg {...base(p)}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
    </svg>
);

export const IconBag = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M6 7h12l1 13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20Z" />
        <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
);

export const IconHeart = ({ filled = false, ...p }: IconProps & { filled?: boolean }) => (
    <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}>
        <path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 6.6 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
    </svg>
);

export const IconUser = (p: IconProps) => (
    <svg {...base(p)}>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 20c1.2-3.5 3.8-5 7-5s5.8 1.5 7 5" />
    </svg>
);

export const IconMenu = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
);

export const IconClose = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M18 6 6 18M6 6l12 12" />
    </svg>
);

export const IconChevronDown = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m6 9 6 6 6-6" />
    </svg>
);

export const IconChevronLeft = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m15 6-6 6 6 6" />
    </svg>
);

export const IconChevronRight = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m9 6 6 6-6 6" />
    </svg>
);

export const IconPlus = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M12 5v14M5 12h14" />
    </svg>
);

export const IconMinus = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M5 12h14" />
    </svg>
);

export const IconTrash = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M7 7l1 13a1.5 1.5 0 0 0 1.5 1.4h5A1.5 1.5 0 0 0 16 20l1-13" />
    </svg>
);

export const IconCheck = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
);

export const IconArrowRight = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 12h16m-6-6 6 6-6 6" />
    </svg>
);

export const IconTruck = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" />
        <circle cx="7" cy="18.5" r="1.8" />
        <circle cx="17.5" cy="18.5" r="1.8" />
    </svg>
);

export const IconPackage = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
);

export const IconLock = (p: IconProps) => (
    <svg {...base(p)}>
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
);

export const IconTag = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 4h7l9 9-7 7-9-9Z" />
        <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
);

export const IconGrid = (p: IconProps) => (
    <svg {...base(p)}>
        <rect x="4" y="4" width="7" height="7" rx="1.5" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
);

export const IconReceipt = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
        <path d="M9 8h6M9 12h6" />
    </svg>
);

export const IconLogout = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8" />
        <path d="M17 8.5 20.5 12 17 15.5M20 12H10" />
    </svg>
);

export const IconEdit = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 20h4l11-11-4-4L4 16Z" />
        <path d="m13.5 6.5 4 4" />
    </svg>
);

export const IconAlert = (p: IconProps) => (
    <svg {...base(p)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5M12 16.2v.3" />
    </svg>
);

export const IconInfo = (p: IconProps) => (
    <svg {...base(p)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7.8v.3" />
    </svg>
);

export const IconHome = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m4 11 8-7 8 7v9a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" />
    </svg>
);

export const IconChart = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
);

export const IconLayers = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="m12 3 9 5-9 5-9-5Z" />
        <path d="m3 13 9 5 9-5" />
    </svg>
);

export const IconStore = (p: IconProps) => (
    <svg {...base(p)}>
        <path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16" />
        <path d="M9 20v-6h6v6" />
    </svg>
);

export const IconSpinner = ({ size = 20, ...p }: IconProps) => (
    <svg {...base(p)} className={`icon-spinner ${p.className ?? ''}`} width={size} height={size}>
        <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
        <path d="M21 12a9 9 0 0 0-9-9" />
    </svg>
);
