// ShopSphere - product listing page
// All filter/search/sort/page state lives in the URL (deep-linkable,
// back-button friendly) per UX guidelines.

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { categoriesApi, errorMessage, productsApi } from '../utils/api';
import type { Category, ProductListResponse } from '../types';
import { dollarsToCents } from '../utils/format';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { IconClose, IconSearch, IconTag } from '../components/Icons';

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest' },
    { value: 'price_asc', label: 'Price: low to high' },
    { value: 'price_desc', label: 'Price: high to low' },
    { value: 'name_asc', label: 'Name: A–Z' },
];

export default function ProductsPage() {
    const [params, setParams] = useSearchParams();

    const q = params.get('q') ?? '';
    const category = params.get('category') ?? '';
    const minPriceStr = params.get('minPrice') ?? '';
    const maxPriceStr = params.get('maxPrice') ?? '';
    const sort = params.get('sort') ?? 'newest';
    const page = Math.max(1, Number(params.get('page') ?? 1) || 1);

    const [searchInput, setSearchInput] = useState(q);
    const [minInput, setMinInput] = useState(minPriceStr);
    const [maxInput, setMaxInput] = useState(maxPriceStr);
    const [categories, setCategories] = useState<Category[]>([]);
    const [data, setData] = useState<ProductListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    // Keep local inputs in sync when the URL changes (back/forward, links).
    useEffect(() => {
        setSearchInput(q);
        setMinInput(minPriceStr);
        setMaxInput(maxPriceStr);
    }, [q, minPriceStr, maxPriceStr]);

    const updateParams = (changes: Record<string, string | null>, resetPage = true) => {
        const next = new URLSearchParams(params);
        for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === '') next.delete(key);
            else next.set(key, value);
        }
        if (resetPage && !('page' in changes)) next.delete('page');
        setParams(next, { replace: false });
    };

    const query = useMemo(
        () => ({
            q: q || undefined,
            category: category || undefined,
            minPrice: minPriceStr ? dollarsToCents(minPriceStr) ?? undefined : undefined,
            maxPrice: maxPriceStr ? dollarsToCents(maxPriceStr) ?? undefined : undefined,
            sort,
            page,
            limit: 12,
        }),
        [q, category, minPriceStr, maxPriceStr, sort, page]
    );

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        // Clear the previous result set so filters never show stale products
        // with an old count while the next request is in flight.
        setData(null);
        productsApi
            .list(query)
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch((e) => {
                if (!cancelled) setError(errorMessage(e, 'Could not load products'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [query, reloadKey]);

    useEffect(() => {
        categoriesApi
            .list()
            .then((res) => setCategories(res.items))
            .catch(() => setCategories([]));
    }, []);

    const applyPrice = () => {
        const changes: Record<string, string | null> = {
            minPrice: null,
            maxPrice: null,
        };
        if (minInput && !dollarsToCents(minInput)) return; // invalid input: keep old value
        if (maxInput && !dollarsToCents(maxInput)) return;
        if (minInput) changes.minPrice = minInput;
        if (maxInput) changes.maxPrice = maxInput;
        updateParams(changes);
    };

    const clearAll = () => setParams(new URLSearchParams(), { replace: false });

    const hasFilters = Boolean(q || category || minPriceStr || maxPriceStr || sort !== 'newest');
    const priceError =
        (minInput && !dollarsToCents(minInput)) || (maxInput && !dollarsToCents(maxInput))
            ? 'Enter a valid amount, e.g. 19.99'
            : '';

    return (
        <div className="container page">
            <header className="page__head">
                <div>
                    <h1 className="page__title">{category ? categoryName(categories, category) : 'Shop'}</h1>
                    <p className="page__subtitle">
                        {data ? `${data.total} product${data.total === 1 ? '' : 's'}` : 'Loading catalog…'}
                        {q && <> for “{q}”</>}
                    </p>
                </div>
                <form
                    className="search search--lg"
                    role="search"
                    onSubmit={(e) => {
                        e.preventDefault();
                        updateParams({ q: searchInput.trim() || null });
                    }}
                >
                    <label className="sr-only" htmlFor="catalog-search">
                        Search the catalog
                    </label>
                    <input
                        id="catalog-search"
                        className="search__input"
                        type="search"
                        placeholder="Search products…"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    <button className="search__button" type="submit" aria-label="Search">
                        <IconSearch size={17} />
                    </button>
                </form>
            </header>

            <div className="catalog">
                {/* ------------- Filters ------------- */}
                <aside className="filters" aria-label="Product filters">
                    <div className="filters__section">
                        <h2 className="filters__title">Categories</h2>
                        <ul className="filters__list">
                            <li>
                                <button
                                    type="button"
                                    className={`filter-link${category === '' ? ' filter-link--active' : ''}`}
                                    aria-pressed={category === ''}
                                    onClick={() => updateParams({ category: null })}
                                >
                                    All products
                                </button>
                            </li>
                            {categories.map((c) => (
                                <li key={c.id}>
                                    <button
                                        type="button"
                                        className={`filter-link${category === c.slug ? ' filter-link--active' : ''}`}
                                        aria-pressed={category === c.slug}
                                        onClick={() =>
                                            updateParams({
                                                category: category === c.slug ? null : c.slug,
                                            })
                                        }
                                    >
                                        {c.name}
                                        <span className="filter-link__count">{c.product_count}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="filters__section">
                        <h2 className="filters__title">Price range</h2>
                        <form
                            className="price-filter"
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyPrice();
                            }}
                        >
                            <div className="price-filter__inputs">
                                <label className="sr-only" htmlFor="min-price">
                                    Minimum price in dollars
                                </label>
                                <input
                                    id="min-price"
                                    className="input"
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="Min $"
                                    value={minInput}
                                    onChange={(e) => setMinInput(e.target.value)}
                                />
                                <span aria-hidden="true">–</span>
                                <label className="sr-only" htmlFor="max-price">
                                    Maximum price in dollars
                                </label>
                                <input
                                    id="max-price"
                                    className="input"
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="Max $"
                                    value={maxInput}
                                    onChange={(e) => setMaxInput(e.target.value)}
                                />
                            </div>
                            {priceError && (
                                <p className="field-error" role="alert">
                                    {priceError}
                                </p>
                            )}
                            <button className="btn btn--secondary btn--block" type="submit">
                                Apply price
                            </button>
                        </form>
                    </div>

                    {hasFilters && (
                        <button type="button" className="btn btn--ghost btn--block" onClick={clearAll}>
                            <IconClose size={14} /> Clear all filters
                        </button>
                    )}
                </aside>

                {/* ------------- Results ------------- */}
                <div className="catalog__results">
                    <div className="catalog__toolbar">
                        <span className="catalog__count" aria-live="polite">
                            {data
                                ? `Showing ${data.items.length} of ${data.total}`
                                : 'Loading…'}
                        </span>
                        <label className="catalog__sort">
                            <span>Sort by</span>
                            <select
                                className="select"
                                value={sort}
                                onChange={(e) => updateParams({ sort: e.target.value })}
                            >
                                {SORT_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {loading && !data && <LoadingState label="Loading products…" />}
                    {error && (
                        <ErrorState
                            message={error}
                            onRetry={() => setReloadKey((key) => key + 1)}
                        />
                    )}

                    {data && !loading && data.items.length === 0 && (
                        <EmptyState
                            title="No products found"
                            message="Try a different search term or clear your filters to see the full catalog."
                            actionLabel="Clear filters"
                            actionTo="/products"
                            icon={<IconTag size={34} />}
                        />
                    )}

                    {data && data.items.length > 0 && (
                        <>
                            <div className="product-grid">
                                {data.items.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
                            <Pagination
                                page={data.page}
                                pages={data.pages}
                                onChange={(next) => {
                                    updateParams({ page: String(next) }, false);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function categoryName(categories: Category[], slug: string): string {
    return categories.find((c) => c.slug === slug)?.name ?? 'Shop';
}
