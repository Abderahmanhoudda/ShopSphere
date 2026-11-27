// ShopSphere - product card
// Image, wishlist toggle, price, stock signals, and add-to-cart.
// Used on the home page, product listing, and wishlist.

import { Link, useNavigate } from 'react-router-dom';
import type { Product } from '../types';
import { formatMoney } from '../utils/format';
import { productSrcSet } from '../utils/images';
import { errorMessage } from '../utils/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { IconHeart } from './Icons';

interface Props {
    product: Product;
}

export default function ProductCard({ product }: Props) {
    const { addItem } = useCart();
    const { has, toggle } = useWishlist();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const outOfStock = product.stock === 0;
    const lowStock = !outOfStock && product.stock <= 5;
    const wished = has(product.id);

    const handleAdd = async () => {
        try {
            await addItem(product, 1);
            toast(`${product.name} added to cart`, 'success');
        } catch (error) {
            toast(errorMessage(error, 'Could not add to cart'), 'error');
        }
    };

    const handleWishlist = async () => {
        if (!user) {
            toast('Sign in to save items to your wishlist', 'info');
            navigate('/login', { state: { from: '/wishlist' } });
            return;
        }
        try {
            const { added } = await toggle(product.id);
            toast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
        } catch (error) {
            toast(errorMessage(error, 'Could not update wishlist'), 'error');
        }
    };

    return (
        <article className="product-card">
            <div className="product-card__media">
                <span className="product-card__media-link">
                    <img
                        src={product.image_url}
                        srcSet={productSrcSet(product.image_url)}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        width="400"
                        height="400"
                    />
                </span>
                {outOfStock && <span className="stock-badge stock-badge--out">Out of stock</span>}
                {lowStock && (
                    <span className="stock-badge stock-badge--low">Only {product.stock} left</span>
                )}
                <button
                    type="button"
                    className={`wishlist-toggle${wished ? ' wishlist-toggle--on' : ''}`}
                    aria-label={
                        wished
                            ? `Remove ${product.name} from wishlist`
                            : `Add ${product.name} to wishlist`
                    }
                    aria-pressed={wished}
                    onClick={handleWishlist}
                >
                    <IconHeart size={18} filled={wished} />
                </button>
            </div>

            <div className="product-card__body">
                {product.brand && <span className="product-card__brand">{product.brand}</span>}
                <h3 className="product-card__title">
                    <Link to={`/product/${product.slug}`}>{product.name}</Link>
                </h3>
                <div className="product-card__meta">
                    <span className="price">{formatMoney(product.price_cents)}</span>
                    {product.category_name && (
                        <span className="product-card__category">{product.category_name}</span>
                    )}
                </div>
                <button
                    type="button"
                    className="btn btn--secondary btn--block"
                    disabled={outOfStock}
                    onClick={handleAdd}
                >
                    {outOfStock ? 'Out of stock' : 'Add to cart'}
                </button>
            </div>
        </article>
    );
}
