// ShopSphere - shared domain types
// Mirrors the backend response shapes exactly.

export type Role = 'customer' | 'admin';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    created_at?: string;
}

export interface AuthResponse {
    message: string;
    token: string;
    user: User;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    description: string;
    product_count?: number;
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    brand: string;
    description: string;
    price_cents: number;
    stock: number;
    image_url: string;
    category_id: number | null;
    category_name?: string | null;
    category_slug?: string | null;
    featured: number;
    created_at?: string;
    updated_at?: string;
}

export interface ProductListResponse {
    items: Product[];
    total: number;
    page: number;
    pages: number;
    limit: number;
}

export interface ProductQuery {
    q?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
    page?: number;
    limit?: number;
    featured?: 1;
}

export interface CartLine {
    id: number;
    product_id: number;
    quantity: number;
    name: string;
    slug: string;
    brand: string;
    price_cents: number;
    stock: number;
    image_url: string;
    line_total_cents: number;
}

export interface Cart {
    items: CartLine[];
    subtotal_cents: number;
    count: number;
}

export interface WishlistItem {
    product_id: number;
    added_at: string;
    name: string;
    slug: string;
    brand: string;
    price_cents: number;
    stock: number;
    image_url: string;
    description: string;
    category_name?: string | null;
}

export interface Wishlist {
    items: WishlistItem[];
}

export interface Address {
    id: number;
    user_id: number;
    label: string;
    full_name: string;
    line1: string;
    line2: string;
    city: string;
    postal_code: string;
    country: string;
    phone: string;
    is_default: number;
    created_at?: string;
    updated_at?: string;
}

export type AddressValues = Pick<
    Address,
    'label' | 'full_name' | 'line1' | 'line2' | 'city' | 'postal_code' | 'country' | 'phone'
> & { is_default?: boolean };

export interface AddressListResponse {
    items: Address[];
}

export type OrderStatus =
    | 'pending'
    | 'processing'
    | 'shipped'
    | 'delivered'
    | 'cancelled';

export interface OrderItem {
    id: number;
    product_id: number | null;
    name: string;
    price_cents: number;
    quantity: number;
    line_total_cents?: number;
}

export interface ShippingInfo {
    name: string;
    email: string;
    address: string;
    city: string;
    postal: string;
    country: string;
    phone?: string;
}

export interface Order {
    id: number;
    user_id: number;
    status: OrderStatus;
    subtotal_cents: number;
    shipping_cents: number;
    total_cents: number;
    ship_name: string;
    ship_email: string;
    ship_address: string;
    ship_city: string;
    ship_postal: string;
    ship_country: string;
    ship_phone: string;
    created_at: string;
    updated_at: string;
    items?: OrderItem[];
    item_count?: number;
    units?: number;
    customer?: { id: number; name: string; email: string };
    customer_name?: string;
    customer_email?: string;
}

export interface AdminStats {
    revenue_cents: number;
    orders_count: number;
    units_sold: number;
    customers: number;
    status_counts: Partial<Record<OrderStatus, number>>;
    low_stock: Array<Pick<Product, 'id' | 'name' | 'slug' | 'stock' | 'image_url'>>;
    recent_orders: Array<
        Pick<Order, 'id' | 'status' | 'total_cents' | 'created_at' | 'ship_name' | 'units'>
    >;
    top_products: Array<{
        id: number;
        name: string;
        slug: string;
        image_url: string;
        units_sold: number;
        revenue_cents: number;
    }>;
}
