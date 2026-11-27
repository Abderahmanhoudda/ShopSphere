// ShopSphere - admin dashboard: sales overview & operational widgets

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, errorMessage } from '../../utils/api';
import type { AdminStats } from '../../types';
import { formatDateTime, formatMoney, statusLabel } from '../../utils/format';
import { ErrorState, LoadingState } from '../../components/States';
import { IconAlert, IconPackage, IconTag } from '../../components/Icons';

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = () => {
        setLoading(true);
        setError('');
        adminApi
            .stats()
            .then(setStats)
            .catch((e) => setError(errorMessage(e, 'Could not load dashboard stats')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) return <LoadingState label="Loading dashboard…" />;
    if (error || !stats) return <ErrorState message={error || 'No data'} onRetry={load} />;

    const statusEntries = Object.entries(stats.status_counts) as Array<[string, number]>;

    return (
        <div className="admin-page">
            <header className="admin-page__head">
                <h1 className="admin-page__title">Dashboard</h1>
                <Link to="/admin/products/new" className="btn btn--primary btn--small">
                    Add product
                </Link>
            </header>

            <div className="stat-grid">
                <div className="stat-card">
                    <span className="stat-card__label">Revenue (excl. cancelled)</span>
                    <span className="stat-card__value">{formatMoney(stats.revenue_cents)}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Orders</span>
                    <span className="stat-card__value">{stats.orders_count}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Units sold</span>
                    <span className="stat-card__value">{stats.units_sold}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Customers</span>
                    <span className="stat-card__value">{stats.customers}</span>
                </div>
            </div>

            <section className="panel" aria-labelledby="status-heading">
                <h2 className="panel__title" id="status-heading">
                    Orders by status
                </h2>
                {statusEntries.length === 0 ? (
                    <p className="muted">No orders yet.</p>
                ) : (
                    <ul className="status-breakdown">
                        {statusEntries.map(([status, count]) => (
                            <li key={status}>
                                <span className="status-pill" data-status={status}>
                                    {statusLabel(status)}
                                </span>
                                <span className="status-breakdown__count">{count}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <div className="admin-columns">
                <section className="panel" aria-labelledby="recent-heading">
                    <div className="panel__head">
                        <h2 className="panel__title" id="recent-heading">
                            Recent orders
                        </h2>
                        <Link to="/admin/orders" className="panel__link">
                            View all
                        </Link>
                    </div>
                    {stats.recent_orders.length === 0 ? (
                        <p className="muted">No orders yet — they will appear here as customers check out.</p>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th scope="col">Order</th>
                                    <th scope="col">Customer</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Total</th>
                                    <th scope="col">Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recent_orders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            <Link
                                                to={`/admin/orders/${order.id}`}
                                                aria-label={`Order #${order.id}`}
                                            >
                                                #{order.id}
                                            </Link>
                                        </td>
                                        <td>{order.ship_name}</td>
                                        <td>
                                            <span className="status-pill" data-status={order.status}>
                                                {statusLabel(order.status)}
                                            </span>
                                        </td>
                                        <td>{formatMoney(order.total_cents)}</td>
                                        <td>{formatDateTime(order.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>

                <div className="admin-columns__stack">
                    <section className="panel" aria-labelledby="lowstock-heading">
                        <div className="panel__head">
                            <h2 className="panel__title" id="lowstock-heading">
                                <IconAlert size={16} /> Low stock (≤ 5)
                            </h2>
                        </div>
                        {stats.low_stock.length === 0 ? (
                            <p className="muted">All products are comfortably stocked.</p>
                        ) : (
                            <ul className="compact-list">
                                {stats.low_stock.map((product) => (
                                    <li key={product.id} className="compact-list__item">
                                        <img src={product.image_url} alt="" width="36" height="36" />
                                        <span className="compact-list__name">{product.name}</span>
                                        <span
                                            className={`stock-chip${product.stock === 0 ? ' stock-chip--out' : ''}`}
                                        >
                                            {product.stock === 0 ? 'Out' : `${product.stock} left`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="panel" aria-labelledby="top-heading">
                        <div className="panel__head">
                            <h2 className="panel__title" id="top-heading">
                                <IconPackage size={16} /> Best sellers
                            </h2>
                        </div>
                        {stats.top_products.length === 0 ? (
                            <p className="muted">Sales data appears after the first orders.</p>
                        ) : (
                            <ul className="compact-list">
                                {stats.top_products.map((product) => (
                                    <li key={product.id} className="compact-list__item">
                                        <img src={product.image_url} alt="" width="36" height="36" />
                                        <span className="compact-list__name">{product.name}</span>
                                        <span className="compact-list__metric">
                                            {product.units_sold} sold ·{' '}
                                            {formatMoney(product.revenue_cents)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>

            <p className="admin-note">
                <IconTag size={14} /> All figures come from real orders placed in this demo
                store — no synthetic sales data.
            </p>
        </div>
    );
}
