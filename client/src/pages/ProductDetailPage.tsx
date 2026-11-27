// ShopSphere - product detail page

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, productsApi } from '../utils/api';
import type { Product } from '../types';
import { formatMoney } from '../utils/format';
import { productSrcSet } from '../utils/images';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorState, LoadingState } from '../components/States';
import QuantityStepper from '../components/QuantityStepper';
import ProductCard from '../components/ProductCard';
import { IconCheck, IconHeart, IconLock, IconTruck } from '../components/Icons';
import { useNavigate } from 'react-router-dom';

export default function ProductDetailPage() {
    const { slug = '' } = useParams();
    const [product, setProduct] = useState<Product | null>(null);
    const [related, setRelated] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);

    const { addItem } = useCart();
    const { has, toggle } = useWishlist();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const load = async () => {
        setLoading(true);
        setError('');
        setQuantity(1);
        try {
            const detail = await productsApi.detail(slug);
            setProduct(detail);
            if (detail.category_slug) {
                productsApi
                    .list({ category: detail.category_slug, limit: 5 })
                    .then((res) =>
                        setRelated(res.items.filter((p) => p.id !== detail.id).slice(0, 4))
                    )
                    .catch(() => setRelated([]));
            }
        } catch (e) {
            setError(errorMessage(e, 'Could not load this product'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug]);

    if (loading) return <LoadingState label="Loading product…" />;
    if (error || !product) {
        return (
            <div className="container page">
                <ErrorState message={error || 'Product not found'} onRetry={load} />
                <div className="center-action">
                    <Link to="/products" className="btn btn--secondary">
                        Back to all products
                    </Link>
                </div>
            </div>
        );
    }

    const outOfStock = product.stock === 0;
    const lowStock = !outOfStock && product.stock <= 5;
    const wished = has(product.id);

    const handleAdd = async () => {
        setAdding(true);
        try {
            await addItem(product, quantity);
            toast(`${quantity} × ${product.name} added to cart`, 'success');
        } catch (e) {
            toast(errorMessage(e, 'Could not add to cart'), 'error');
        } finally {
            setAdding(false);
        }
    };

    const handleWishlist = async () => {
        if (!user) {
            toast('Sign in to save items to your wishlist', 'info');
            navigate('/login', { state: { from: `/product/${product.slug}` } });
            return;
        }
        try {
            const { added } = await toggle(product.id);
            toast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
        } catch (e) {
            toast(errorMessage(e, 'Could not update wishlist'), 'error');
        }
    };

    return (
        <div className="container page">
            <nav className="breadcrumb" aria-label="Breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <Link to="/products">Shop</Link>
                {product.category_slug && (
                    <>
                        <span aria-hidden="true">/</span>
                        <Link to={`/products?category=${product.category_slug}`}>
                            {product.category_name}
                        </Link>
                    </>
                )}
                <span aria-hidden="true">/</span>
                <span aria-current="page">{product.name}</span>
            </nav>

            <div className="detail">
                <div className="detail__gallery">
                    <img
                        src={product.image_url}
                        srcSet={productSrcSet(product.image_url)}
                        sizes="(max-width: 900px) 100vw, 50vw"
                        alt={`${product.name} product photo`}
                        width="560"
                        height="560"
                        decoding="async"
                    />
                    {outOfStock && <span className="stock-badge stock-badge--out">Out of stock</span>}
                    {lowStock && (
                        <span className="stock-badge stock-badge--low">
                            Only {product.stock} left
                        </span>
                    )}
                </div>

                <div className="detail__info">
                    {product.brand && <span className="detail__brand">{product.brand}</span>}
                    <h1 className="detail__title">{product.name}</h1>
                    <p className="detail__price">{formatMoney(product.price_cents)}</p>

                    <p className={`detail__stock${outOfStock ? ' detail__stock--out' : ''}`}>
                        {outOfStock ? (
                            'Currently out of stock'
                        ) : (
                            <>
                                <IconCheck size={16} /> In stock — {product.stock} available
                            </>
                        )}
                    </p>

                    <p className="detail__description">{product.description}</p>

                    <div className="detail__buy">
                        <QuantityStepper
                            value={quantity}
                            max={Math.max(product.stock, 1)}
                            onChange={setQuantity}
                            disabled={outOfStock || adding}
                            label="Quantity to add"
                        />
                        <button
                            type="button"
                            className="btn btn--primary btn--large"
                            disabled={outOfStock || adding}
                            onClick={handleAdd}
                        >
                            {adding ? 'Adding…' : outOfStock ? 'Out of stock' : 'Add to cart'}
                        </button>
                        <button
                            type="button"
                            className={`btn btn--outline btn--large${wished ? ' btn--outline-active' : ''}`}
                            aria-pressed={wished}
                            onClick={handleWishlist}
                        >
                            <IconHeart size={17} filled={wished} />
                            {wished ? 'Saved' : 'Wishlist'}
                        </button>
                    </div>

                    <ul className="detail__perks">
                        <li>
                            <IconTruck size={17} /> Free shipping on orders over $50
                        </li>
                        <li>
                            <IconLock size={17} /> Demo checkout — no real payment
                        </li>
                    </ul>

                    <dl className="detail__meta">
                        <div>
                            <dt>Category</dt>
                            <dd>
                                {product.category_name ? (
                                    <Link to={`/products?category=${product.category_slug}`}>
                                        {product.category_name}
                                    </Link>
                                ) : (
                                    'Uncategorized'
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt>SKU</dt>
                            <dd>
                                <code>{product.slug}</code>
                            </dd>
                        </div>
                    </dl>
                </div>
            </div>

            {related.length > 0 && (
                <section className="section" aria-labelledby="related-heading">
                    <div className="section__head">
                        <h2 className="section__title" id="related-heading">
                            You may also like
                        </h2>
                    </div>
                    <div className="product-grid product-grid--four">
                        {related.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
