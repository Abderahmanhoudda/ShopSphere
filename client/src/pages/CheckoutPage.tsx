// ShopSphere - demo checkout page
// Collects contact + shipping details and an order summary.
// NO payment fields exist anywhere: this is an explicitly labeled
// demo checkout (server validates stock inside a transaction).

import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addressesApi, errorMessage, ordersApi } from '../utils/api';
import { formatMoney } from '../utils/format';
import { FREE_SHIPPING_CENTS, SHIPPING_FLAT_CENTS, shippingFor } from '../utils/pricing';
import { EmptyState, LoadingState } from '../components/States';
import { IconBag, IconLock } from '../components/Icons';
import type { Address } from '../types';

interface FormState {
    email: string;
    name: string;
    address: string;
    city: string;
    postal: string;
    country: string;
    phone: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validate = (form: FormState): FormErrors => {
    const errors: FormErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) errors.name = 'Enter your full name';
    if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address';
    if (form.address.trim().length < 5) errors.address = 'Enter your street address';
    if (form.city.trim().length < 2) errors.city = 'Enter your city';
    if (form.postal.trim().length < 3) errors.postal = 'Enter a valid postal code';
    if (form.country.trim().length < 2) errors.country = 'Enter your country';
    if (form.phone.trim() && !/^[+\d\s()-]+$/.test(form.phone.trim())) {
        errors.phone = 'Phone contains invalid characters';
    }
    return errors;
};

export default function CheckoutPage() {
    const { user } = useAuth();
    const { cart, loading: cartLoading, refresh } = useCart();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [form, setForm] = useState<FormState>({
        email: '',
        name: '',
        address: '',
        city: '',
        postal: '',
        country: '',
        phone: '',
    });
    const [errors, setErrors] = useState<FormErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState('');
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [addressId, setAddressId] = useState('');

    // Saved addresses are a convenience: the server still re-validates
    // stock and snapshots the shipping fields inside the order.
    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        addressesApi
            .list()
            .then((data) => {
                if (!cancelled) {
                    setAddresses(data.items);
                    const preferred = data.items.find((a) => a.is_default === 1) ?? data.items[0];
                    if (preferred) {
                        setAddressId(String(preferred.id));
                        setForm((f) => ({
                            ...f,
                            name: preferred.full_name,
                            address: preferred.line2
                                ? `${preferred.line1}, ${preferred.line2}`
                                : preferred.line1,
                            city: preferred.city,
                            postal: preferred.postal_code,
                            country: preferred.country,
                            phone: preferred.phone,
                        }));
                    }
                }
            })
            .catch(() => {
                /* Address list is optional; manual entry always works. */
            });
        return () => {
            cancelled = true;
        };
    }, [user]);

    // Prefill from the signed-in profile once.
    useEffect(() => {
        if (user) {
            setForm((f) => ({ ...f, email: f.email || user.email, name: f.name || user.name }));
        }
    }, [user]);

    if (cartLoading && cart.items.length === 0) return <LoadingState label="Preparing checkout…" />;

    if (cart.items.length === 0 && !submitting) {
        return (
            <div className="container page">
                <h1 className="page__title">Checkout</h1>
                <EmptyState
                    title="Your cart is empty"
                    message="Add some products before heading to checkout."
                    actionLabel="Browse products"
                    actionTo="/products"
                    icon={<IconBag size={34} />}
                />
            </div>
        );
    }

    const shipping = shippingFor(cart.subtotal_cents);
    const total = cart.subtotal_cents + shipping;

    const setField = (key: keyof FormState, value: string) => {
        setForm((f) => ({ ...f, [key]: value }));
        if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    };

    const blurField = (key: keyof FormState) => {
        const nextErrors = validate(form);
        setErrors((prev) => ({ ...prev, [key]: nextErrors[key] }));
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const clientErrors = validate(form);
        setErrors(clientErrors);
        setServerError('');
        if (Object.keys(clientErrors).length > 0) {
            const firstKey = Object.keys(clientErrors)[0];
            const firstInput = document.getElementById(`co-${firstKey}`);
            firstInput?.focus();
            firstInput?.scrollIntoView?.({
                block: 'center',
                behavior: 'smooth',
            });
            return;
        }

        setSubmitting(true);
        try {
            const res = await ordersApi.place(
                {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    address: form.address.trim(),
                    city: form.city.trim(),
                    postal: form.postal.trim(),
                    country: form.country.trim(),
                    phone: form.phone.trim(),
                },
                addressId ? Number(addressId) : undefined
            );
            // Server already emptied the cart; re-sync local state.
            await refresh();
            toast('Order placed — demo checkout complete', 'success');
            navigate(`/checkout/success/${res.order.id}`, { replace: true });
        } catch (error) {
            // Inline error is the single announcement: a second error toast
            // would duplicate the message for screen readers.
            setServerError(errorMessage(error, 'Could not place your order'));
        } finally {
            setSubmitting(false);
        }
    };

    const field = (key: keyof FormState, label: string, props: Record<string, unknown> = {}) => (
        <div className={`field${errors[key] ? ' field--invalid' : ''}`}>
            <label className="field__label" htmlFor={`co-${key}`}>
                {label}
            </label>
            <input
                id={`co-${key}`}
                className="input"
                value={form[key]}
                onChange={(e) => setField(key, e.target.value)}
                onBlur={() => blurField(key)}
                aria-invalid={errors[key] ? true : undefined}
                aria-describedby={errors[key] ? `co-${key}-error` : undefined}
                {...props}
            />
            {errors[key] && (
                <p className="field-error" id={`co-${key}-error`} role="alert">
                    {errors[key]}
                </p>
            )}
        </div>
    );

    return (
        <div className="container page">
            <header className="page__head">
                <div>
                    <h1 className="page__title">Checkout</h1>
                    <p className="page__subtitle">Demo checkout — no payment required</p>
                </div>
            </header>

            <div className="notice notice--info" role="note">
                <IconLock size={18} />
                <span>
                    <strong>This is a demo checkout.</strong> No card details are requested, no
                    payment is processed, and no real charge will ever occur. Placing the order
                    simply stores it in the local database.
                </span>
            </div>

            <form className="checkout-layout" onSubmit={submit} noValidate>
                <div className="checkout-form">
                    <section className="checkout-section" aria-labelledby="contact-heading">
                        <h2 className="checkout-section__title" id="contact-heading">
                            Contact
                        </h2>
                        {field('email', 'Email address', {
                            type: 'email',
                            autoComplete: 'email',
                            required: true,
                        })}
                    </section>

                    <section className="checkout-section" aria-labelledby="shipping-heading">
                        <h2 className="checkout-section__title" id="shipping-heading">
                            Shipping address
                        </h2>
                        {addresses.length > 0 && (
                            <div className="field">
                                <label className="field__label" htmlFor="co-saved-address">
                                    Saved addresses
                                </label>
                                <select
                                    id="co-saved-address"
                                    className="input"
                                    value={addressId}
                                    onChange={(e) => {
                                        const id = e.target.value;
                                        setAddressId(id);
                                        const saved = addresses.find((a) => String(a.id) === id);
                                        if (saved) {
                                            setForm((f) => ({
                                                ...f,
                                                name: saved.full_name,
                                                address: saved.line2
                                                    ? `${saved.line1}, ${saved.line2}`
                                                    : saved.line1,
                                                city: saved.city,
                                                postal: saved.postal_code,
                                                country: saved.country,
                                                phone: saved.phone,
                                            }));
                                        }
                                    }}
                                >
                                    {addresses.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.label} — {a.line1}, {a.city}
                                        </option>
                                    ))}
                                    <option value="">Enter a different address</option>
                                </select>
                            </div>
                        )}
                        <div className="field-grid">
                            {field('name', 'Full name', {
                                autoComplete: 'name',
                                required: true,
                            })}
                            {field('address', 'Street address', {
                                autoComplete: 'street-address',
                                required: true,
                            })}
                            {field('city', 'City', { autoComplete: 'address-level2', required: true })}
                            {field('postal', 'Postal code', {
                                autoComplete: 'postal-code',
                                required: true,
                            })}
                            {field('country', 'Country', {
                                autoComplete: 'country-name',
                                required: true,
                            })}
                            {field('phone', 'Phone (optional)', {
                                autoComplete: 'tel',
                                type: 'tel',
                            })}
                        </div>
                    </section>

                    {serverError && (
                        <div className="notice notice--error" role="alert">
                            {serverError}
                        </div>
                    )}
                </div>

                <aside className="summary-card summary-card--sticky" aria-labelledby="co-summary">
                    <h2 className="summary-card__title" id="co-summary">
                        Your order
                    </h2>
                    <ul className="summary-lines">
                        {cart.items.map((line) => (
                            <li key={line.product_id} className="summary-line">
                                <img
                                    src={line.image_url}
                                    alt={line.name}
                                    width="44"
                                    height="44"
                                    loading="lazy"
                                    decoding="async"
                                />
                                <span className="summary-line__name">
                                    {line.name}
                                    <span className="summary-line__qty"> × {line.quantity}</span>
                                </span>
                                <span className="summary-line__price">
                                    {formatMoney(line.line_total_cents)}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <dl className="summary-card__rows">
                        <div>
                            <dt>Subtotal</dt>
                            <dd>{formatMoney(cart.subtotal_cents)}</dd>
                        </div>
                        <div>
                            <dt>Shipping</dt>
                            <dd>{shipping === 0 ? 'Free' : formatMoney(shipping)}</dd>
                        </div>
                        <div className="summary-card__total">
                            <dt>Total</dt>
                            <dd>{formatMoney(total)}</dd>
                        </div>
                    </dl>
                    <p className="summary-card__hint-text">
                        {shipping === 0
                            ? 'Free shipping applied (orders $50+).'
                            : `Flat shipping of ${formatMoney(SHIPPING_FLAT_CENTS)} — free over ${formatMoney(FREE_SHIPPING_CENTS)}.`}
                    </p>
                    <button
                        type="submit"
                        className="btn btn--primary btn--block btn--large"
                        disabled={submitting}
                    >
                        {submitting ? 'Placing order…' : `Place demo order · ${formatMoney(total)}`}
                    </button>
                    <Link to="/cart" className="btn btn--ghost btn--block">
                        Back to cart
                    </Link>
                </aside>
            </form>
        </div>
    );
}
