// ShopSphere - shopping cart page

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/api';
import { formatMoney } from '../utils/format';
import { EmptyState, LoadingState } from '../components/States';
import QuantityStepper from '../components/QuantityStepper';
import ConfirmDialog from '../components/ConfirmDialog';
import { IconBag, IconLock, IconTrash, IconTruck } from '../components/Icons';
import { FREE_SHIPPING_CENTS, shippingFor } from '../utils/pricing';

export default function CartPage() {
    const { cart, loading, setQuantity, removeItem, clearCart } = useCart();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [busyId, setBusyId] = useState<number | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);

    if (loading && cart.items.length === 0) return <LoadingState label="Loading your cart…" />;

    if (cart.items.length === 0) {
        return (
            <div className="container page">
                <h1 className="page__title">Your cart</h1>
                <EmptyState
                    title="Your cart is empty"
                    message="Browse the catalog and add something you love — your cart is saved across refreshes."
                    actionLabel="Start shopping"
                    actionTo="/products"
                    icon={<IconBag size={34} />}
                />
            </div>
        );
    }

    const shipping = shippingFor(cart.subtotal_cents);
    const estimatedTotal = cart.subtotal_cents + shipping;

    const handleQuantity = async (productId: number, quantity: number) => {
        setBusyId(productId);
        try {
            await setQuantity(productId, quantity);
        } catch (error) {
            toast(errorMessage(error, 'Could not update quantity'), 'error');
        } finally {
            setBusyId(null);
        }
    };

    const handleRemove = async (productId: number, name: string) => {
        try {
            await removeItem(productId);
            toast(`${name} removed from cart`, 'success');
        } catch (error) {
            toast(errorMessage(error, 'Could not remove item'), 'error');
        }
    };

    return (
        <div className="container page">
            <header className="page__head">
                <div>
                    <h1 className="page__title">Your cart</h1>
                    <p className="page__subtitle">
                        {cart.count} item{cart.count === 1 ? '' : 's'}
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setConfirmClear(true)}
                >
                    <IconTrash size={15} /> Clear cart
                </button>
            </header>

            <div className="cart-layout">
                <ul className="cart-lines">
                    {cart.items.map((line) => (
                        <li key={line.product_id} className="cart-line">
                            <Link
                                to={`/product/${line.slug}`}
                                className="cart-line__media"
                                aria-label={line.name}
                            >
                                <img
                                    src={line.image_url}
                                    alt={line.name}
                                    width="96"
                                    height="96"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </Link>

                            <div className="cart-line__info">
                                {line.brand && <span className="cart-line__brand">{line.brand}</span>}
                                <Link to={`/product/${line.slug}`} className="cart-line__name">
                                    {line.name}
                                </Link>
                                <span className="cart-line__unit">
                                    {formatMoney(line.price_cents)} each
                                </span>
                                {line.quantity >= line.stock && (
                                    <span className="cart-line__stocknote">
                                      Max stock: {line.stock}
                                    </span>
                                )}
                            </div>

                            <div className="cart-line__actions">
                                <QuantityStepper
                                    value={line.quantity}
                                    max={line.stock}
                                    disabled={busyId === line.product_id}
                                    onChange={(qty) => handleQuantity(line.product_id, qty)}
                                    label={`Quantity for ${line.name}`}
                                />
                                <span className="cart-line__total" data-testid="line-total">
                                    {formatMoney(line.line_total_cents)}
                                </span>
                                <button
                                    type="button"
                                    className="icon-button cart-line__remove"
                                    aria-label={`Remove ${line.name} from cart`}
                                    onClick={() => handleRemove(line.product_id, line.name)}
                                >
                                    <IconTrash size={17} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>

                <aside className="summary-card" aria-labelledby="summary-heading">
                    <h2 className="summary-card__title" id="summary-heading">
                        Order summary
                    </h2>
                    <dl className="summary-card__rows">
                        <div>
                            <dt>Subtotal</dt>
                            <dd data-testid="cart-subtotal">{formatMoney(cart.subtotal_cents)}</dd>
                        </div>
                        <div>
                            <dt>
                                Shipping{' '}
                                <span className="summary-card__hint">
                                    {cart.subtotal_cents >= FREE_SHIPPING_CENTS
                                        ? 'free over $50'
                                        : 'flat rate'}
                                </span>
                            </dt>
                            <dd>{shipping === 0 ? 'Free' : formatMoney(shipping)}</dd>
                        </div>
                        <div className="summary-card__total">
                            <dt>Estimated total</dt>
                            <dd data-testid="cart-total">{formatMoney(estimatedTotal)}</dd>
                        </div>
                    </dl>

                    <button
                        type="button"
                        className="btn btn--primary btn--block btn--large"
                        onClick={() => navigate('/checkout')}
                    >
                        Proceed to checkout
                    </button>
                    <Link to="/products" className="btn btn--ghost btn--block">
                        Continue shopping
                    </Link>

                    <p className="summary-card__note">
                        <IconTruck size={15} />
                        {cart.subtotal_cents >= FREE_SHIPPING_CENTS
                            ? 'You qualify for free shipping.'
                            : `Add ${formatMoney(FREE_SHIPPING_CENTS - cart.subtotal_cents)} more for free shipping.`}
                    </p>
                    <p className="summary-card__note">
                        <IconLock size={15} /> Demo checkout — no payment is collected.
                    </p>
                </aside>
            </div>

            <ConfirmDialog
                open={confirmClear}
                title="Clear your cart?"
                message="Every item will be removed from your cart. You can add them again later."
                confirmLabel="Clear cart"
                danger
                onCancel={() => setConfirmClear(false)}
                onConfirm={async () => {
                    setConfirmClear(false);
                    try {
                        await clearCart();
                        toast('Cart cleared', 'success');
                    } catch (error) {
                        toast(errorMessage(error, 'Could not clear cart'), 'error');
                    }
                }}
            />
        </div>
    );
}
