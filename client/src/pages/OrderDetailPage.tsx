// ShopSphere - order detail
// Used by customers (own orders) and by admins (/admin/orders/:id);
// the backend authorizes both cases.

import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { errorMessage, ordersApi } from '../utils/api';
import type { Order } from '../types';
import { formatDateTime, formatMoney, statusLabel } from '../utils/format';
import { ErrorState, LoadingState } from '../components/States';
import { IconLock } from '../components/Icons';

export default function OrderDetailPage() {
    const { id = '' } = useParams();
    const location = useLocation();
    const isAdminView = location.pathname.startsWith('/admin');
    const backTo = isAdminView ? '/admin/orders' : '/orders';
    const backLabel = isAdminView ? 'Back to all orders' : 'Back to order history';

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        ordersApi
            .detail(id)
            .then((res) => {
                if (!cancelled) setOrder(res);
            })
            .catch((e) => {
                if (!cancelled) setError(errorMessage(e, 'Could not load this order'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    if (loading) return <LoadingState label="Loading order…" />;
    if (error || !order) {
        return (
            <div className="container page">
                <ErrorState message={error || 'Order not found'} />
                <div className="center-action">
                    <Link to={backTo} className="btn btn--secondary">
                        {backLabel}
                    </Link>
                </div>
            </div>
        );
    }

    const units = (order.items ?? []).reduce((sum, i) => sum + i.quantity, 0);

    return (
        <div className="container page page--narrow">
            <nav className="breadcrumb" aria-label="Breadcrumb">
                <Link to={backTo}>{isAdminView ? 'Admin' : 'Orders'}</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Order #{order.id}</span>
            </nav>

            <header className="order-detail__head">
                <div>
                    <h1 className="page__title">Order #{order.id}</h1>
                    <p className="page__subtitle">Placed {formatDateTime(order.created_at)}</p>
                </div>
                <span className="status-pill status-pill--lg" data-status={order.status}>
                    {statusLabel(order.status)}
                </span>
            </header>

            {order.customer && (
                <div className="order-detail__customer">
                    <span>
                        <strong>{order.customer.name}</strong> · {order.customer.email}
                    </span>
                </div>
            )}

            <div className="order-detail__grid">
                <section className="panel" aria-labelledby="items-heading">
                    <h2 className="panel__title" id="items-heading">
                        Items ({units})
                    </h2>
                    <ul className="summary-lines">
                        {(order.items ?? []).map((item) => (
                            <li key={item.id} className="summary-line">
                                <span className="summary-line__name">
                                    {item.name}
                                    <span className="summary-line__qty">
                                        {' '}
                                        × {item.quantity} @ {formatMoney(item.price_cents)}
                                    </span>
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
                                {order.shipping_cents === 0
                                    ? 'Free'
                                    : formatMoney(order.shipping_cents)}
                            </dd>
                        </div>
                        <div className="summary-card__total">
                            <dt>Total</dt>
                            <dd>{formatMoney(order.total_cents)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="panel" aria-labelledby="ship-heading">
                    <h2 className="panel__title" id="ship-heading">
                        Shipping address
                    </h2>
                    <address className="order-detail__address">
                        {order.ship_name}
                        <br />
                        {order.ship_address}
                        <br />
                        {order.ship_city} {order.ship_postal}
                        <br />
                        {order.ship_country}
                        {order.ship_phone && (
                            <>
                                <br />
                                {order.ship_phone}
                            </>
                        )}
                        <br />
                        <span className="muted">{order.ship_email}</span>
                    </address>
                    <p className="order-detail__demo">
                        <IconLock size={14} /> Demo order — no payment was processed.
                    </p>
                </section>
            </div>

            <div className="center-action">
                <Link to={backTo} className="btn btn--secondary">
                    {backLabel}
                </Link>
            </div>
        </div>
    );
}
