// ShopSphere - wishlist page (signed in)

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/api';
import { formatMoney } from '../utils/format';
import type { WishlistItem } from '../types';
import { EmptyState } from '../components/States';
import { IconHeart, IconTrash } from '../components/Icons';

export default function WishlistPage() {
    const { items, loading, remove } = useWishlist();
    const { addItem } = useCart();
    const { toast } = useToast();
    const [busyId, setBusyId] = useState<number | null>(null);

    if (loading && items.length === 0) {
        return (
            <div className="container page">
                <h1 className="page__title">Wishlist</h1>
                <p className="page__subtitle">Loading saved items…</p>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="container page">
                <h1 className="page__title">Wishlist</h1>
                <EmptyState
                    title="Nothing saved yet"
                    message="Tap the heart on any product to save it here for later."
                    actionLabel="Discover products"
                    actionTo="/products"
                    icon={<IconHeart size={34} />}
                />
            </div>
        );
    }

    const handleRemove = async (item: WishlistItem) => {
        setBusyId(item.product_id);
        try {
            await remove(item.product_id);
            toast(`${item.name} removed from wishlist`, 'success');
        } catch (error) {
            toast(errorMessage(error, 'Could not update wishlist'), 'error');
        } finally {
            setBusyId(null);
        }
    };

    const handleMoveToCart = async (item: WishlistItem) => {
        setBusyId(item.product_id);
        try {
            await addItem(
                {
                    id: item.product_id,
                    name: item.name,
                    slug: item.slug,
                    brand: item.brand,
                    description: item.description,
                    price_cents: item.price_cents,
                    stock: item.stock,
                    image_url: item.image_url,
                    category_id: null,
                    featured: 0,
                },
                1
            );
            await remove(item.product_id);
            toast(`${item.name} moved to cart`, 'success');
        } catch (error) {
            toast(errorMessage(error, 'Could not move to cart'), 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="container page">
            <header className="page__head">
                <div>
                    <h1 className="page__title">Wishlist</h1>
                    <p className="page__subtitle">
                        {items.length} saved item{items.length === 1 ? '' : 's'}
                    </p>
                </div>
            </header>

            <ul className="wishlist-grid">
                {items.map((item) => (
                    <li key={item.product_id} className="wishlist-card">
                        <Link to={`/product/${item.slug}`} className="wishlist-card__media">
                            <img
                                src={item.image_url}
                                alt={item.name}
                                width="220"
                                height="220"
                                loading="lazy"
                                decoding="async"
                            />
                        </Link>
                        <div className="wishlist-card__body">
                            {item.brand && <span className="product-card__brand">{item.brand}</span>}
                            <Link to={`/product/${item.slug}`} className="wishlist-card__name">
                                {item.name}
                            </Link>
                            <span className="price">{formatMoney(item.price_cents)}</span>
                            <span className={`wishlist-card__stock${item.stock === 0 ? ' wishlist-card__stock--out' : ''}`}>
                                {item.stock === 0 ? 'Out of stock' : `${item.stock} in stock`}
                            </span>
                            <div className="wishlist-card__actions">
                                <button
                                    type="button"
                                    className="btn btn--secondary btn--small btn--block"
                                    disabled={busyId === item.product_id || item.stock === 0}
                                    onClick={() => handleMoveToCart(item)}
                                >
                                    {item.stock === 0 ? 'Unavailable' : 'Move to cart'}
                                </button>
                                <button
                                    type="button"
                                    className="icon-button icon-button--danger"
                                    aria-label={`Remove ${item.name} from wishlist`}
                                    disabled={busyId === item.product_id}
                                    onClick={() => handleRemove(item)}
                                >
                                    <IconTrash size={17} />
                                </button>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
