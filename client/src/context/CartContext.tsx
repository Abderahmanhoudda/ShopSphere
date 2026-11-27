// ShopSphere - shopping cart context
//
// Persistence model:
// - Signed-in users: the server cart is the source of truth; every
//   mutation goes through the API and the result is mirrored into
//   localStorage so a refresh repaints instantly.
// - Guests: the cart lives entirely in localStorage.
// - On sign-in, any guest lines are merged into the server cart
//   (server enforces stock caps), then the server cart is fetched.
// - On sign-out the local cart is cleared so a later merge can never
//   double quantities that the server already holds.

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { ApiError, cartApi, errorMessage, getToken } from '../utils/api';
import type { Cart, Product } from '../types';
import { useAuth } from './AuthContext';

const CART_KEY = 'shopsphere_cart';

const EMPTY_CART: Cart = { items: [], subtotal_cents: 0, count: 0 };

const loadLocal = (): Cart => {
    if (typeof window === 'undefined') return EMPTY_CART;
    try {
        const raw = localStorage.getItem(CART_KEY);
        if (!raw) return EMPTY_CART;
        const parsed = JSON.parse(raw) as Cart;
        if (!parsed || !Array.isArray(parsed.items)) return EMPTY_CART;
        return parsed;
    } catch {
        return EMPTY_CART;
    }
};

const saveLocal = (cart: Cart): void => {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
        // Storage unavailable (private mode) - cart still works in memory.
    }
};

const clearLocal = (): void => {
    try {
        localStorage.removeItem(CART_KEY);
    } catch {
        // ignore
    }
};

interface CartContextValue {
    cart: Cart;
    /** True while the first server sync is in flight for a signed-in user */
    loading: boolean;
    addItem: (product: Product, quantity?: number) => Promise<Cart>;
    setQuantity: (productId: number, quantity: number) => Promise<Cart>;
    removeItem: (productId: number) => Promise<Cart>;
    clearCart: () => Promise<Cart>;
    refresh: () => Promise<Cart>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [cart, setCart] = useState<Cart>(() => loadLocal());
    const [loading, setLoading] = useState(() => Boolean(getToken()));
    const mergedForUser = useRef<number | null>(null);
    const previousUser = useRef<number | null>(null);

    // Sync whenever the signed-in user changes.
    useEffect(() => {
        let cancelled = false;

        const sync = async () => {
            if (!user) {
                // Only clear on an actual sign-out. An initial guest visit
                // must keep the localStorage cart so guest carts persist.
                if (previousUser.current !== null) {
                    clearLocal();
                    setCart(EMPTY_CART);
                }
                previousUser.current = null;
                mergedForUser.current = null;
                setLoading(false);
                return;
            }
            previousUser.current = user.id;
            // Merge guest lines exactly once per signed-in session.
            if (mergedForUser.current !== user.id) {
                mergedForUser.current = user.id;
                const local = loadLocal();
                if (local.items.length > 0) {
                    for (const line of local.items) {
                        try {
                            await cartApi.add(line.product_id, line.quantity);
                        } catch {
                            // Stock caps or vanished products: the final
                            // fetch below reconciles with server truth.
                        }
                    }
                    clearLocal();
                }
            }
            try {
                const serverCart = await cartApi.get();
                if (!cancelled) {
                    setCart(serverCart);
                    saveLocal(serverCart);
                }
            } catch (error) {
                if (!cancelled && errorMessage(error)) {
                    console.error('Cart sync failed:', errorMessage(error));
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void sync();
        return () => {
            cancelled = true;
        };
    }, [user]);

    const applyServer = useCallback(async (promise: Promise<Cart>): Promise<Cart> => {
        const next = await promise;
        setCart(next);
        saveLocal(next);
        return next;
    }, []);

    const applyLocal = useCallback((mutate: (current: Cart) => Cart): Cart => {
        const next = mutate(loadLocal());
        setCart(next);
        saveLocal(next);
        return next;
    }, []);

    const addItem = useCallback(
        async (product: Product, quantity = 1): Promise<Cart> => {
            if (user) {
                return applyServer(cartApi.add(product.id, quantity));
            }
            return applyLocal((current) => {
                const existing = current.items.find((l) => l.product_id === product.id);
                const desired = (existing ? existing.quantity : 0) + quantity;
                if (desired > product.stock) {
                    throw new ApiError(
                        product.stock === 0
                            ? 'This product is out of stock'
                            : `Only ${product.stock} unit(s) left in stock`,
                        409
                    );
                }
                const line = {
                    id: product.id,
                    product_id: product.id,
                    quantity: desired,
                    name: product.name,
                    slug: product.slug,
                    brand: product.brand,
                    price_cents: product.price_cents,
                    stock: product.stock,
                    image_url: product.image_url,
                    line_total_cents: product.price_cents * desired,
                };
                const items = existing
                    ? current.items.map((l) => (l.product_id === product.id ? line : l))
                    : [...current.items, line];
                return rebuild(items);
            });
        },
        [user, applyServer, applyLocal]
    );

    const setQuantity = useCallback(
        async (productId: number, quantity: number): Promise<Cart> => {
            if (user) {
                return applyServer(cartApi.setQuantity(productId, quantity));
            }
            return applyLocal((current) => {
                const line = current.items.find((l) => l.product_id === productId);
                if (!line) return current;
                if (quantity < 1 || !Number.isInteger(quantity)) {
                    throw new ApiError('Quantity must be a whole number of at least 1', 400);
                }
                if (quantity > line.stock) {
                    throw new ApiError(`Only ${line.stock} unit(s) left in stock`, 409);
                }
                return rebuild(
                    current.items.map((l) =>
                        l.product_id === productId
                            ? {
                                  ...l,
                                  quantity,
                                  line_total_cents: l.price_cents * quantity,
                              }
                            : l
                    )
                );
            });
        },
        [user, applyServer, applyLocal]
    );

    const removeItem = useCallback(
        async (productId: number): Promise<Cart> => {
            if (user) {
                return applyServer(cartApi.remove(productId));
            }
            return applyLocal((current) =>
                rebuild(current.items.filter((l) => l.product_id !== productId))
            );
        },
        [user, applyServer, applyLocal]
    );

    const clearCart = useCallback(async (): Promise<Cart> => {
        if (user) {
            return applyServer(cartApi.clear());
        }
        clearLocal();
        setCart(EMPTY_CART);
        return EMPTY_CART;
    }, [user, applyServer]);

    const refresh = useCallback(async (): Promise<Cart> => {
        if (user) return applyServer(cartApi.get());
        const local = loadLocal();
        setCart(local);
        return local;
    }, [user, applyServer]);

    const value = useMemo(
        () => ({ cart, loading, addItem, setQuantity, removeItem, clearCart, refresh }),
        [cart, loading, addItem, setQuantity, removeItem, clearCart, refresh]
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// Recompute aggregates after a local mutation.
function rebuild(items: Cart['items']): Cart {
    const subtotal_cents = items.reduce((sum, l) => sum + l.line_total_cents, 0);
    const count = items.reduce((sum, l) => sum + l.quantity, 0);
    return { items, subtotal_cents, count };
}

export function useCart(): CartContextValue {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error('useCart must be used within CartProvider');
    return ctx;
}
