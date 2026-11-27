// ShopSphere - Frontend API Client
// Typed fetch wrapper for the Node.js + Express backend.
//
// Responsibilities:
// - Attach the JWT bearer token to protected requests
// - Normalize errors into ApiError (status + message)
// - Clear the stored token on 401 only when a token was actually sent
//   (a failed login must not disturb an existing session state)
// - Match the backend's response shapes exactly

import type {
    Address,
    AddressListResponse,
    AddressValues,
    AdminStats,
    AuthResponse,
    Cart,
    Category,
    Order,
    OrderStatus,
    Product,
    ProductListResponse,
    ProductQuery,
    ShippingInfo,
    User,
    Wishlist,
} from '../types';

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

const TOKEN_KEY = 'shopsphere_token';

export const getToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
};

export const setToken = (token: string): void => {
    localStorage.setItem(TOKEN_KEY, token);
};

export const clearToken = (): void => {
    localStorage.removeItem(TOKEN_KEY);
};

export const isAuthenticated = (): boolean => getToken() !== null;

async function request<T>(
    path: string,
    options: { method?: string; body?: unknown } = {}
): Promise<T> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };

    const token = getToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
        response = await fetch(`/api${path}`, {
            method: options.method || 'GET',
            headers,
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
    } catch {
        throw new ApiError('Could not reach the server. Please try again.', 0);
    }

    // Only drop the session when we actually presented one that the
    // server rejected (expired/revoked). Failed logins send no token.
    if (response.status === 401 && token) {
        clearToken();
    }

    let data: unknown = null;
    const text = await response.text();
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        const message =
            data && typeof data === 'object' && 'message' in data
                ? String((data as { message: unknown }).message)
                : `Request failed (${response.status})`;
        throw new ApiError(message, response.status);
    }

    return data as T;
}

// ------------------------------------------------------------
// Authentication
// ------------------------------------------------------------
export const authApi = {
    async register(name: string, email: string, password: string): Promise<AuthResponse> {
        const data = await request<AuthResponse>('/auth/register', {
            method: 'POST',
            body: { name, email, password },
        });
        setToken(data.token);
        return data;
    },

    async login(email: string, password: string): Promise<AuthResponse> {
        const data = await request<AuthResponse>('/auth/login', {
            method: 'POST',
            body: { email, password },
        });
        setToken(data.token);
        return data;
    },

    me(): Promise<User> {
        return request<User>('/auth/me');
    },

    updateName(name: string): Promise<User> {
        return request<User>('/auth/me', { method: 'PUT', body: { name } });
    },
};

// ------------------------------------------------------------
// Catalog
// ------------------------------------------------------------
export const productsApi = {
    list(query: ProductQuery = {}): Promise<ProductListResponse> {
        const params = new URLSearchParams();
        if (query.q) params.set('q', query.q);
        if (query.category) params.set('category', query.category);
        if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
        if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
        if (query.sort) params.set('sort', query.sort);
        if (query.page) params.set('page', String(query.page));
        if (query.limit) params.set('limit', String(query.limit));
        if (query.featured) params.set('featured', '1');
        const qs = params.toString();
        return request<ProductListResponse>(`/products${qs ? `?${qs}` : ''}`);
    },

    detail(slug: string): Promise<Product> {
        return request<Product>(`/products/${encodeURIComponent(slug)}`);
    },
};

export const categoriesApi = {
    list(): Promise<{ items: Category[] }> {
        return request<{ items: Category[] }>('/categories');
    },
};

// ------------------------------------------------------------
// Cart (server-side for signed-in users)
// ------------------------------------------------------------
export const cartApi = {
    get(): Promise<Cart> {
        return request<Cart>('/cart');
    },

    add(product_id: number, quantity = 1): Promise<Cart> {
        return request<Cart>('/cart', { method: 'POST', body: { product_id, quantity } });
    },

    setQuantity(product_id: number, quantity: number): Promise<Cart> {
        return request<Cart>(`/cart/${product_id}`, {
            method: 'PUT',
            body: { quantity },
        });
    },

    remove(product_id: number): Promise<Cart> {
        return request<Cart>(`/cart/${product_id}`, { method: 'DELETE' });
    },

    clear(): Promise<Cart> {
        return request<Cart>('/cart', { method: 'DELETE' });
    },
};

// ------------------------------------------------------------
// Wishlist (server-side, signed-in users)
// ------------------------------------------------------------
export const wishlistApi = {
    get(): Promise<Wishlist> {
        return request<Wishlist>('/wishlist');
    },

    add(product_id: number): Promise<Wishlist> {
        return request<Wishlist>('/wishlist', { method: 'POST', body: { product_id } });
    },

    remove(product_id: number): Promise<Wishlist> {
        return request<Wishlist>(`/wishlist/${product_id}`, { method: 'DELETE' });
    },
};

// ------------------------------------------------------------
// Saved shipping addresses (authenticated users)
// ------------------------------------------------------------
export const addressesApi = {
    list(): Promise<AddressListResponse> {
        return request<AddressListResponse>('/addresses');
    },

    create(values: AddressValues): Promise<Address> {
        return request<Address>('/addresses', { method: 'POST', body: values });
    },

    update(id: number, values: AddressValues): Promise<Address> {
        return request<Address>(`/addresses/${id}`, { method: 'PUT', body: values });
    },

    remove(id: number): Promise<{ message: string }> {
        return request<{ message: string }>(`/addresses/${id}`, { method: 'DELETE' });
    },
};

// ------------------------------------------------------------
// Orders / demo checkout
// ------------------------------------------------------------
export const ordersApi = {
    place(
        shipping: ShippingInfo,
        addressId?: number
    ): Promise<{ message: string; order: Order }> {
        return request<{ message: string; order: Order }>('/orders', {
            method: 'POST',
            body: addressId ? { shipping, address_id: addressId } : { shipping },
        });
    },

    list(): Promise<{ items: Order[] }> {
        return request<{ items: Order[] }>('/orders');
    },

    detail(id: number | string): Promise<Order> {
        return request<Order>(`/orders/${id}`);
    },
};

// ------------------------------------------------------------
// Admin (backend enforces the admin role regardless of the UI)
// ------------------------------------------------------------
export const adminApi = {
    stats(): Promise<AdminStats> {
        return request<AdminStats>('/admin/stats');
    },

    orders(status?: string): Promise<{ items: Order[] }> {
        const qs = status ? `?status=${encodeURIComponent(status)}` : '';
        return request<{ items: Order[] }>(`/admin/orders${qs}`);
    },

    updateOrderStatus(id: number, status: OrderStatus): Promise<Order> {
        return request<Order>(`/admin/orders/${id}`, {
            method: 'PATCH',
            body: { status },
        });
    },
};

export interface ProductFormValues {
    name: string;
    slug: string;
    brand: string;
    description: string;
    price_cents: number;
    stock: number;
    category_id: number;
    image_url: string;
    featured: boolean;
}

export const adminProductsApi = {
    create(values: ProductFormValues): Promise<Product> {
        return request<Product>('/products', { method: 'POST', body: values });
    },

    update(id: number, values: ProductFormValues): Promise<Product> {
        return request<Product>(`/products/${id}`, { method: 'PUT', body: values });
    },

    remove(id: number): Promise<{ message: string }> {
        return request<{ message: string }>(`/products/${id}`, { method: 'DELETE' });
    },
};

export interface CategoryFormValues {
    name: string;
    slug: string;
    description: string;
}

export const adminCategoriesApi = {
    create(values: CategoryFormValues): Promise<Category> {
        return request<Category>('/categories', { method: 'POST', body: values });
    },

    update(id: number, values: CategoryFormValues): Promise<Category> {
        return request<Category>(`/categories/${id}`, { method: 'PUT', body: values });
    },

    remove(id: number): Promise<{ message: string }> {
        return request<{ message: string }>(`/categories/${id}`, { method: 'DELETE' });
    },
};

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
export const logout = (): void => {
    clearToken();
};

export const isAuthError = (error: unknown): boolean =>
    error instanceof ApiError && error.status === 401;

export const isNotFoundError = (error: unknown): boolean =>
    error instanceof ApiError && error.status === 404;

export const errorMessage = (error: unknown, fallback = 'Something went wrong'): string =>
    error instanceof ApiError ? error.message : fallback;
