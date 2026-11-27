// ShopSphere - order history (current customer)

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, ordersApi } from '../utils/api';
import type { Order } from '../types';
import { formatDate, formatMoney, statusLabel } from '../utils/format';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { IconReceipt } from '../components/Icons';

export default function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = () => {
        setLoading(true);
        setError('');
        ordersApi
            .list()
            .then((res) => setOrders(res.items))
            .catch((e) => setError(errorMessage(e, 'Could not load your orders')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) return <LoadingState label="Loading your orders…" />;
    if (error) {
        return (
            <div className="container page">
                <ErrorState message={error} onRetry={load} />
            </div>
        );
    }

    if (orders.length === 0) {
        return (
            <div className="container page">
                <h1 className="page__title">Your orders</h1>
                <EmptyState
                    title="No orders yet"
                    message="When you place your first demo order, it will show up here with its full details."
                    actionLabel="Start shopping"
                    actionTo="/products"
                    icon={<IconReceipt size={34} />}
                />
            </div>
        );
    }

    return (
        <div className="container page">
            <header className="page__head">
                <div>
                    <h1 className="page__title">Your orders</h1>
                    <p className="page__subtitle">
                        {orders.length} order{orders.length === 1 ? '' : 's'}
                    </p>
                </div>
            </header>

            <ul className="order-list">
                {orders.map((order) => (
                    <li key={order.id} className="order-card">
                        <div className="order-card__main">
                            <div>
                                <Link to={`/orders/${order.id}`} className="order-card__id">
                                    Order #{order.id}
                                </Link>
                                <span className="order-card__date">{formatDate(order.created_at)}</span>
                            </div>
                            <span className="status-pill" data-status={order.status}>
                                {statusLabel(order.status)}
                            </span>
                        </div>
                        <div className="order-card__meta">
                            <span>
                                {order.item_count ?? 0} unit{(order.item_count ?? 0) === 1 ? '' : 's'}
                            </span>
                            <span className="order-card__total">
                                {formatMoney(order.total_cents)}
                            </span>
                            <Link to={`/orders/${order.id}`} className="btn btn--secondary btn--small">
                                View details
                            </Link>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
