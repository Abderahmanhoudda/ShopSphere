// ShopSphere - order confirmation (post-checkout)

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, ordersApi } from '../utils/api';
import type { Order } from '../types';
import { formatDateTime, formatMoney, statusLabel } from '../utils/format';
import { ErrorState, LoadingState } from '../components/States';
import { IconCheck, IconLock } from '../components/Icons';

export default function OrderConfirmationPage() {
    const { orderId = '' } = useParams();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        ordersApi
            .detail(orderId)
            .then((res) => {
                if (!cancelled) setOrder(res);
            })
            .catch((e) => {
                if (!cancelled) setError(errorMessage(e, 'Could not load your order'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [orderId]);

    if (loading) return <LoadingState label="Loading your order…" />;
    if (error || !order) {
        return (
            <div className="container page">
                <ErrorState message={error || 'Order not found'} />
                <div className="center-action">
                    <Link to="/orders" className="btn btn--secondary">
                        View your orders
                    </Link>
                </div>
            </div>
        );
    }

    const units = (order.items ?? []).reduce((sum, i) => sum + i.quantity, 0);

    return (
        <div className="container page page--narrow">
            <div className="confirmation">
                <span className="confirmation__badge" aria-hidden="true">
                    <IconCheck size={30} />
                </span>
                <h1 className="confirmation__title">Thank you — your order is confirmed</h1>
                <p className="confirmation__subtitle">
                    Order <strong>#{order.id}</strong> was placed on {formatDateTime(order.created_at)}.
                    A confirmation would be emailed to <strong>{order.ship_email}</strong> in a
                    real store.
                </p>
                <span className="status-pill" data-status={order.status}>
                    {statusLabel(order.status)}
                </span>

                <div className="confirmation__card">
                    <div className="confirmation__row">
                        <span>
                            {units} item{units === 1 ? '' : 's'}
                        </span>
                        <span className="confirmation__total">{formatMoney(order.total_cents)}</span>
                    </div>

                    <ul className="summary-lines">
                        {(order.items ?? []).map((item) => (
                            <li key={item.id} className="summary-line">
                                <span className="summary-line__name">
                                    {item.name}
                                    <span className="summary-line__qty"> × {item.quantity}</span>
                                </span>
                                <span className="summary-line__price">
                                    {formatMoney(item.price_cents * item.quantity)}
                                </span>
                            </li>
                        ))}
                    </ul>

                    <dl className="summary-card__rows">
                        <div>
                            <dt>Subtotal</dt>
                            <dd>{formatMoney(order.subtotal_cents)}</dd>
                        </div>
                        <div>
                            <dt>Shipping</dt>
                            <dd>
                                {order.shipping_cents === 0 ? 'Free' : formatMoney(order.shipping_cents)}
                            </dd>
                        </div>
                        <div className="summary-card__total">
                            <dt>Total paid (demo)</dt>
                            <dd>{formatMoney(order.total_cents)}</dd>
                        </div>
                    </dl>

                    <p className="confirmation__ship">
                        Shipping to: {order.ship_name}, {order.ship_address}, {order.ship_city}{' '}
                        {order.ship_postal}, {order.ship_country}
                    </p>
                </div>

                <div className="confirmation__actions">
                    <Link to={`/orders/${order.id}`} className="btn btn--primary">
                        View order details
                    </Link>
                    <Link to="/products" className="btn btn--secondary">
                        Continue shopping
                    </Link>
                </div>

                <p className="confirmation__demo-note">
                    <IconLock size={15} /> Demo order — no payment was processed.
                </p>
            </div>
        </div>
    );
}
