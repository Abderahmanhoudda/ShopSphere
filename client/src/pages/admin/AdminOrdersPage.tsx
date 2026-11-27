// ShopSphere - admin order management
// Status filter tabs + inline status updates (PATCH on change).

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, errorMessage } from '../../utils/api';
import type { Order, OrderStatus } from '../../types';
import { formatDateTime, formatMoney, statusLabel } from '../../utils/format';
import { ErrorState, LoadingState } from '../../components/States';
import { useToast } from '../../context/ToastContext';

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
];

const STATUSES: OrderStatus[] = [
    'pending',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
];

export default function AdminOrdersPage() {
    const { toast } = useToast();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    const load = () => {
        setLoading(true);
        setError('');
        adminApi
            .orders()
            .then((res) => setOrders(res.items))
            .catch((e) => setError(errorMessage(e, 'Could not load orders')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filtered = useMemo(
        () => (filter ? orders.filter((o) => o.status === filter) : orders),
        [orders, filter]
    );

    const changeStatus = async (order: Order, status: OrderStatus) => {
        setBusyId(order.id);
        try {
            const res = await adminApi.updateOrderStatus(order.id, status);
            setOrders((current) =>
                current.map((o) => (o.id === order.id ? { ...o, status: res.status } : o))
            );
            toast(`Order #${order.id} → ${statusLabel(status)}`, 'success');
        } catch (e) {
            toast(errorMessage(e, 'Could not update status'), 'error');
        } finally {
            setBusyId(null);
        }
    };

    if (loading) return <LoadingState label="Loading orders…" />;
    if (error) return <ErrorState message={error} onRetry={load} />;

    return (
        <div className="admin-page">
            <header className="admin-page__head">
                <div>
                    <h1 className="admin-page__title">Orders</h1>
                    <p className="admin-page__subtitle">
                        {orders.length} total order{orders.length === 1 ? '' : 's'}
                    </p>
                </div>
            </header>

            <div className="filter-tabs" role="group" aria-label="Filter orders by status">
                {STATUS_FILTERS.map((s) => (
                    <button
                        key={s.value}
                        type="button"
                        className={`filter-tab${filter === s.value ? ' filter-tab--active' : ''}`}
                        aria-pressed={filter === s.value}
                        onClick={() => setFilter(s.value)}
                    >
                        {s.label}
                        <span className="filter-tab__count">
                            {s.value
                                ? orders.filter((o) => o.status === s.value).length
                                : orders.length}
                        </span>
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="panel">
                    <p className="muted">
                        No {filter} orders right now. Orders appear here as soon as customers
                        place them in the storefront.
                    </p>
                </div>
            ) : (
                <div className="table-wrap panel">
                    <table className="table table--admin">
                        <thead>
                            <tr>
                                <th scope="col">Order</th>
                                <th scope="col">Customer</th>
                                <th scope="col">Items</th>
                                <th scope="col">Total</th>
                                <th scope="col">Placed</th>
                                <th scope="col">Status</th>
                                <th scope="col">
                                    <span className="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((order) => (
                                <tr key={order.id}>
                                    <td>
                                        <Link to={`/admin/orders/${order.id}`}>
                                            #{order.id}
                                        </Link>
                                    </td>
                                    <td>
                                        {order.ship_name}
                                        <br />
                                        <span className="muted small-text">{order.ship_email}</span>
                                    </td>
                                    <td>{order.item_count ?? '—'}</td>
                                    <td>{formatMoney(order.total_cents)}</td>
                                    <td>{formatDateTime(order.created_at)}</td>
                                    <td>
                                        <label className="sr-only" htmlFor={`status-${order.id}`}>
                                            Status for order #{order.id}
                                        </label>
                                        <select
                                            id={`status-${order.id}`}
                                            className="select select--sm"
                                            value={order.status}
                                            disabled={busyId === order.id}
                                            onChange={(e) =>
                                                changeStatus(
                                                    order,
                                                    e.target.value as OrderStatus
                                                )
                                            }
                                        >
                                            {STATUSES.map((s) => (
                                                <option key={s} value={s}>
                                                    {statusLabel(s)}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="table__actions">
                                        <Link
                                            to={`/admin/orders/${order.id}`}
                                            className="btn btn--ghost btn--small"
                                        >
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <p className="admin-note muted">
                Status changes take effect immediately and are stored in the local SQLite
                database.
            </p>
        </div>
    );
}
