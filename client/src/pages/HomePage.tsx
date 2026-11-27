// ShopSphere - home page
// Hero → categories → featured → new arrivals → value props.
// Pattern per ui-ux-pro-max "Hero + Features + CTA" landing guidance.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoriesApi, errorMessage, productsApi } from '../utils/api';
import type { Category, Product } from '../types';
import ProductCard from '../components/ProductCard';
import { ErrorState, LoadingState } from '../components/States';
import { IconArrowRight, IconLock, IconTag, IconTruck } from '../components/Icons';

export default function HomePage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [featured, setFeatured] = useState<Product[]>([]);
    const [fresh, setFresh] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = async () => {
        setLoading(true);
        setError('');
        try {
            const [cats, feat, newest] = await Promise.all([
                categoriesApi.list(),
                productsApi.list({ featured: 1, limit: 6 }),
                productsApi.list({ sort: 'newest', limit: 4 }),
            ]);
            setCategories(cats.items);
            setFeatured(feat.items);
            setFresh(newest.items.filter((p) => !feat.items.some((f) => f.id === p.id)));
        } catch (e) {
            setError(errorMessage(e, 'Could not load the storefront'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) return <LoadingState label="Loading the storefront…" />;
    if (error) return <ErrorState message={error} onRetry={load} />;

    const heroImages = featured.slice(0, 3);

    return (
        <>
            {/* ---------------- Hero ---------------- */}
            <section className="hero">
                <div className="container hero__grid">
                    <div className="hero__copy">
                        <span className="eyebrow">New season, curated daily</span>
                        <h1 className="hero__title">
                            Everyday essentials, <em>thoughtfully</em> chosen.
                        </h1>
                        <p className="hero__subtitle">
                            ShopSphere brings together electronics, apparel, and home goods in
                            one calm, quick storefront — built as a full-stack portfolio project
                            with a completely tested checkout flow.
                        </p>
                        <div className="hero__actions">
                            <Link to="/products" className="btn btn--primary btn--large">
                                Shop the collection <IconArrowRight size={17} />
                            </Link>
                            <Link to="/products?sort=newest" className="btn btn--ghost btn--large">
                                New arrivals
                            </Link>
                        </div>
                        <ul className="hero__trust" aria-label="Store policies">
                            <li>
                                <IconTruck size={17} /> Free shipping over $50
                            </li>
                            <li>
                                <IconLock size={17} /> Secure demo checkout
                            </li>
                            <li>
                                <IconTag size={17} /> Sample catalog data
                            </li>
                        </ul>
                    </div>

                    <div className="hero__visual" aria-hidden="true">
                        <div className="hero__panel">
                            {heroImages.map((product, i) => (
                                <img
                                    key={product.id}
                                    className={`hero__image hero__image--${i + 1}`}
                                    src={product.image_url}
                                    alt=""
                                    width="260"
                                    height="260"
                                    loading={i === 0 ? 'eager' : 'lazy'}
                                />
                            ))}
                            <span className="hero__chip">Featured this week</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ---------------- Categories ---------------- */}
            <section className="section" aria-labelledby="categories-heading">
                <div className="container">
                    <div className="section__head">
                        <h2 className="section__title" id="categories-heading">
                            Shop by category
                        </h2>
                        <Link to="/products" className="section__link">
                            View all <IconArrowRight size={15} />
                        </Link>
                    </div>
                    <div className="category-strip">
                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                to={`/products?category=${category.slug}`}
                                className="category-card"
                            >
                                <span className="category-card__name">{category.name}</span>
                                <span className="category-card__count">
                                    {category.product_count} product
                                    {category.product_count === 1 ? '' : 's'}
                                </span>
                                <IconArrowRight size={15} className="category-card__arrow" />
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------------- Featured ---------------- */}
            <section className="section section--tinted" aria-labelledby="featured-heading">
                <div className="container">
                    <div className="section__head">
                        <h2 className="section__title" id="featured-heading">
                            Featured products
                        </h2>
                        <Link to="/products" className="section__link">
                            All products <IconArrowRight size={15} />
                        </Link>
                    </div>
                    <div className="product-grid">
                        {featured.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------------- New arrivals ---------------- */}
            {fresh.length > 0 && (
                <section className="section" aria-labelledby="fresh-heading">
                    <div className="container">
                        <div className="section__head">
                            <h2 className="section__title" id="fresh-heading">
                                Just arrived
                            </h2>
                            <Link to="/products?sort=newest" className="section__link">
                                See more <IconArrowRight size={15} />
                            </Link>
                        </div>
                        <div className="product-grid product-grid--four">
                            {fresh.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ---------------- Value props ---------------- */}
            <section className="section value-props" aria-label="Why shop here">
                <div className="container value-props__grid">
                    <div className="value-prop">
                        <IconTruck size={22} />
                        <h3>Free shipping over $50</h3>
                        <p>Flat $5.99 shipping below the threshold — calculated live at checkout.</p>
                    </div>
                    <div className="value-prop">
                        <IconLock size={22} />
                        <h3>Demo checkout, zero risk</h3>
                        <p>
                            This is a demo store: no payment details are collected and no real
                            charge ever happens.
                        </p>
                    </div>
                    <div className="value-prop">
                        <IconTag size={22} />
                        <h3>Honest sample data</h3>
                        <p>
                            Every product, stock count, and order in ShopSphere is clearly
                            labeled sample data.
                        </p>
                    </div>
                </div>
            </section>
        </>
    );
}
