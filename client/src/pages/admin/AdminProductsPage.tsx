// ShopSphere - admin product list (CRUD entry point)

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminProductsApi, errorMessage, productsApi } from '../../utils/api';
import type { Product } from '../../types';
import { centsToDollars, formatMoney } from '../../utils/format';
import { ErrorState, LoadingState } from '../../components/States';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { IconEdit, IconSearch, IconTrash } from '../../components/Icons';

export default function AdminProductsPage() {
    const { toast } = useToast();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [deleting, setDeleting] = useState<Product | null>(null);
    const [busy, setBusy] = useState(false);

    const load = () => {
        setLoading(true);
        setError('');
        productsApi
            .list({ limit: 50, sort: 'name_asc' })
            .then((res) => setProducts(res.items))
            .catch((e) => setError(errorMessage(e, 'Could not load products')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return products;
        return products.filter(
            (p) =>
                p.name.toLowerCase().includes(term) ||
                p.brand.toLowerCase().includes(term) ||
                p.slug.includes(term)
        );
    }, [products, search]);

    const confirmDelete = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            await adminProductsApi.remove(deleting.id);
            toast(`${deleting.name} deleted`, 'success');
            setProducts((current) => current.filter((p) => p.id !== deleting.id));
            setDeleting(null);
        } catch (e) {
            toast(errorMessage(e, 'Could not delete product'), 'error');
        } finally {
            setBusy(false);
        }
    };

    if (loading) return <LoadingState label="Loading products…" />;
    if (error) return <ErrorState message={error} onRetry={load} />;

    return (
        <div className="admin-page">
            <header className="admin-page__head">
                <div>
                    <h1 className="admin-page__title">Products</h1>
                    <p className="admin-page__subtitle">{products.length} in the catalog</p>
                </div>
                <div className="admin-page__tools">
                    <div className="search search--sm">
                        <label className="sr-only" htmlFor="admin-product-search">
                            Filter products
                        </label>
                        <input
                            id="admin-product-search"
                            className="search__input"
                            type="search"
                            placeholder="Filter by name…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <span className="search__button" aria-hidden="true">
                            <IconSearch size={15} />
                        </span>
                    </div>
                    <Link to="/admin/products/new" className="btn btn--primary btn--small">
                        Add product
                    </Link>
                </div>
            </header>

            {filtered.length === 0 ? (
                <div className="panel">
                    <p className="muted">
                        {products.length === 0
                            ? 'No products yet — add your first one.'
                            : 'No products match your filter.'}
                    </p>
                </div>
            ) : (
                <div className="table-wrap panel">
                    <table className="table table--admin">
                        <thead>
                            <tr>
                                <th scope="col">Product</th>
                                <th scope="col">Category</th>
                                <th scope="col">Price</th>
                                <th scope="col">Stock</th>
                                <th scope="col">Featured</th>
                                <th scope="col">
                                    <span className="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((product) => (
                                <tr key={product.id}>
                                    <td>
                                        <div className="table-product">
                                            <img src={product.image_url} alt="" width="40" height="40" />
                                            <div>
                                                <span className="table-product__name">
                                                    {product.name}
                                                </span>
                                                <span className="table-product__brand">
                                                    {product.brand || '—'}
                                                </span>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{product.category_name ?? '—'}</td>
                                    <td>{formatMoney(product.price_cents)}</td>
                                    <td>
                                        <span
                                            className={`stock-chip${
                                                product.stock === 0
                                                    ? ' stock-chip--out'
                                                    : product.stock <= 5
                                                      ? ' stock-chip--low'
                                                      : ''
                                            }`}
                                        >
                                            {product.stock === 0 ? 'Out' : product.stock}
                                        </span>
                                    </td>
                                    <td>{product.featured ? 'Yes' : '—'}</td>
                                    <td className="table__actions">
                                        <Link
                                            to={`/admin/products/${product.id}/edit`}
                                            className="icon-button"
                                            aria-label={`Edit ${product.name}`}
                                        >
                                            <IconEdit size={16} />
                                        </Link>
                                        <button
                                            type="button"
                                            className="icon-button icon-button--danger"
                                            aria-label={`Delete ${product.name}`}
                                            onClick={() => setDeleting(product)}
                                        >
                                            <IconTrash size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <p className="admin-note muted">
                Prices are stored as integer cents; the form edits them in dollars (
                {centsToDollars(1999)} = {formatMoney(1999)}).
            </p>

            <ConfirmDialog
                open={deleting !== null}
                title="Delete this product?"
                message={
                    <>
                        <strong>{deleting?.name}</strong> will be removed from the catalog. Past
                        order history keeps its own snapshot of name and price.
                    </>
                }
                confirmLabel="Delete product"
                danger
                busy={busy}
                onCancel={() => setDeleting(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}
