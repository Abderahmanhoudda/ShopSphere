// ShopSphere - wishlist context (signed-in users only)
// Guests are prompted to sign in when they try to save an item.

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { wishlistApi } from '../utils/api';
import type { WishlistItem } from '../types';
import { useAuth } from './AuthContext';

interface WishlistContextValue {
    items: WishlistItem[];
    loading: boolean;
    has: (productId: number) => boolean;
    toggle: (productId: number) => Promise<{ added: boolean; items: WishlistItem[] }>;
    remove: (productId: number) => Promise<WishlistItem[]>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;
        if (!user) {
            setItems([]);
            return;
        }
        setLoading(true);
        wishlistApi
            .get()
            .then((res) => {
                if (!cancelled) setItems(res.items);
            })
            .catch(() => {
                if (!cancelled) setItems([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [user]);

    const toggle = useCallback(
        async (productId: number) => {
            const exists = items.some((i) => i.product_id === productId);
            const res = exists
                ? await wishlistApi.remove(productId)
                : await wishlistApi.add(productId);
            setItems(res.items);
            return { added: !exists, items: res.items };
        },
        [items]
    );

    const remove = useCallback(async (productId: number) => {
        const res = await wishlistApi.remove(productId);
        setItems(res.items);
        return res.items;
    }, []);

    const has = useCallback(
        (productId: number) => items.some((i) => i.product_id === productId),
        [items]
    );

    const value = useMemo(
        () => ({ items, loading, has, toggle, remove }),
        [items, loading, has, toggle, remove]
    );

    return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
    const ctx = useContext(WishlistContext);
    if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
    return ctx;
}
