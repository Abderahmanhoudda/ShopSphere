// ShopSphere - admin product create/edit form
// One component serves both modes: /admin/products/new and
// /admin/products/:id/edit. Price is edited in dollars and converted
// to integer cents for the API.

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    adminProductsApi,
    categoriesApi,
    errorMessage,
    productsApi,
} from '../../utils/api';
import type { Category } from '../../types';
import { centsToDollars, dollarsToCents } from '../../utils/format';
import { IMAGE_CHOICES, slugify } from '../../utils/images';
import { ErrorState, LoadingState } from '../../components/States';
import { useToast } from '../../context/ToastContext';

interface FormState {
    name: string;
    slug: string;
    brand: string;
    category_id: string;
    price: string; // dollars, user-facing
    stock: string;
    image_url: string;
    featured: boolean;
    description: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = {
    name: '',
    slug: '',
    brand: '',
    category_id: '',
    price: '',
    stock: '0',
    image_url: '/products/placeholder.svg',
    featured: false,
    description: '',
};

const validate = (form: FormState): FormErrors => {
    const errors: FormErrors = {};
    if (form.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
        errors.slug = 'Use lowercase letters, numbers, and hyphens';
    }
    if (!form.category_id) errors.category_id = 'Choose a category';
    const cents = dollarsToCents(form.price);
    if (cents === null || cents <= 0) errors.price = 'Enter a price above $0, e.g. 19.99';
    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) {
        errors.stock = 'Stock must be a whole number of 0 or more';
    }
    if (!form.image_url.trim()) errors.image_url = 'Choose an image path';
    if (form.description.trim().length < 10) {
        errors.description = 'Description must be at least 10 characters';
    }
    return errors;
};

export default function AdminProductFormPage() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const { toast } = useToast();

    const [form, setForm] = useState<FormState>(EMPTY);
    const [errors, setErrors] = useState<FormErrors>({});
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(isEdit);
    const [loadError, setLoadError] = useState('');
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');
    const [slugTouched, setSlugTouched] = useState(false);

    useEffect(() => {
        categoriesApi
            .list()
            .then((res) => setCategories(res.items))
            .catch((e) => setServerError(errorMessage(e, 'Could not load categories')));
    }, []);

    useEffect(() => {
        if (!isEdit) return;
        let cancelled = false;
        // The backend exposes detail-by-slug publicly; the admin edit
        // route is keyed by id, so resolve the row from the list
        // endpoint (which returns full rows including description).
        productsApi
            .list({ limit: 50, sort: 'name_asc' })
            .then((res) => {
                if (cancelled) return;
                const product = res.items.find((p) => p.id === Number(id));
                if (!product) {
                    setLoadError('Product not found in the catalog');
                    return;
                }
                setForm({
                    name: product.name,
                    slug: product.slug,
                    brand: product.brand,
                    category_id: product.category_id ? String(product.category_id) : '',
                    price: centsToDollars(product.price_cents),
                    stock: String(product.stock),
                    image_url: product.image_url,
                    featured: Boolean(product.featured),
                    description: product.description,
                });
                setSlugTouched(true);
            })
            .catch((e) => {
                if (!cancelled) setLoadError(errorMessage(e, 'Could not load this product'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [id, isEdit]);

    if (loading) return <LoadingState label="Loading product…" />;
    if (loadError) {
        return (
            <div className="admin-page">
                <ErrorState
                    message={loadError}
                    onRetry={() => window.location.reload()}
                />
                <div className="center-action">
                    <Link to="/admin/products" className="btn btn--secondary">
                        Back to products
                    </Link>
                </div>
            </div>
        );
    }

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((f) => ({ ...f, [key]: value }));
        if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const clientErrors = validate(form);
        setErrors(clientErrors);
        setServerError('');
        if (Object.keys(clientErrors).length > 0) return;

        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                slug: form.slug.trim(),
                brand: form.brand.trim(),
                category_id: Number(form.category_id),
                price_cents: dollarsToCents(form.price) ?? 0,
                stock: Number(form.stock),
                image_url: form.image_url.trim(),
                featured: form.featured,
                description: form.description.trim(),
            };
            if (isEdit) {
                await adminProductsApi.update(Number(id), payload);
                toast(`${payload.name} updated`, 'success');
            } else {
                await adminProductsApi.create(payload);
                toast(`${payload.name} created`, 'success');
            }
            navigate('/admin/products');
        } catch (e) {
            const message = errorMessage(e, 'Could not save product');
            setServerError(message);
            toast(message, 'error');
        } finally {
            setSaving(false);
        }
    };

    const field = (
        key: keyof FormState,
        label: string,
        input: ReactNode,
        hint?: string
    ) => (
        <div className={`field${errors[key] ? ' field--invalid' : ''}`}>
            <label className="field__label" htmlFor={`pf-${key}`}>
                {label}
            </label>
            {input}
            {errors[key] && (
                <p className="field-error" id={`pf-${key}-error`} role="alert">
                    {errors[key]}
                </p>
            )}
            {!errors[key] && hint && <p className="field__hint">{hint}</p>}
        </div>
    );

    return (
        <div className="admin-page admin-page--form">
            <header className="admin-page__head">
                <div>
                    <h1 className="admin-page__title">
                        {isEdit ? 'Edit product' : 'New product'}
                    </h1>
                    <p className="admin-page__subtitle">
                        {isEdit ? `Product #${id}` : 'Add an item to the storefront catalog'}
                    </p>
                </div>
                <Link to="/admin/products" className="btn btn--ghost btn--small">
                    Cancel
                </Link>
            </header>

            {serverError && (
                <div className="notice notice--error" role="alert">
                    {serverError}
                </div>
            )}

            <form className="product-form" onSubmit={submit} noValidate>
                <div className="product-form__grid">
                    <section className="panel product-form__main">
                        <h2 className="panel__title">Details</h2>

                        {field(
                            'name',
                            'Product name',
                            <input
                                id="pf-name"
                                className="input"
                                value={form.name}
                                onChange={(e) => {
                                    setField('name', e.target.value);
                                    if (!slugTouched) {
                                        setForm((f) => ({
                                            ...f,
                                            name: e.target.value,
                                            slug: slugify(e.target.value),
                                        }));
                                    }
                                }}
                                aria-invalid={errors.name ? true : undefined}
                                aria-describedby={errors.name ? 'pf-name-error' : undefined}
                            />
                        )}

                        {field(
                            'slug',
                            'URL slug',
                            <input
                                id="pf-slug"
                                className="input"
                                value={form.slug}
                                onChange={(e) => {
                                    setSlugTouched(true);
                                    setField('slug', e.target.value);
                                }}
                                aria-invalid={errors.slug ? true : undefined}
                                aria-describedby={errors.slug ? 'pf-slug-error' : undefined}
                            />,
                            'Used in the product URL, e.g. /product/aeris-headphones'
                        )}

                        {field(
                            'description',
                            'Description',
                            <textarea
                                id="pf-description"
                                className="input input--textarea"
                                rows={5}
                                value={form.description}
                                onChange={(e) => setField('description', e.target.value)}
                                aria-invalid={errors.description ? true : undefined}
                                aria-describedby={
                                    errors.description ? 'pf-description-error' : undefined
                                }
                            />,
                            'Minimum 10 characters. Describe materials, fit, and use.'
                        )}
                    </section>

                    <aside className="panel product-form__side">
                        <h2 className="panel__title">Pricing &amp; stock</h2>

                        {field(
                            'category_id',
                            'Category',
                            <select
                                id="pf-category_id"
                                className="select"
                                value={form.category_id}
                                onChange={(e) => setField('category_id', e.target.value)}
                                aria-invalid={errors.category_id ? true : undefined}
                            >
                                <option value="">Select a category…</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <div className="field-pair">
                            {field(
                                'price',
                                'Price (USD)',
                                <input
                                    id="pf-price"
                                    className="input"
                                    inputMode="decimal"
                                    placeholder="19.99"
                                    value={form.price}
                                    onChange={(e) => setField('price', e.target.value)}
                                    aria-invalid={errors.price ? true : undefined}
                                    aria-describedby={errors.price ? 'pf-price-error' : undefined}
                                />
                            )}
                            {field(
                                'stock',
                                'Stock units',
                                <input
                                    id="pf-stock"
                                    className="input"
                                    inputMode="numeric"
                                    value={form.stock}
                                    onChange={(e) => setField('stock', e.target.value)}
                                    aria-invalid={errors.stock ? true : undefined}
                                    aria-describedby={errors.stock ? 'pf-stock-error' : undefined}
                                />
                            )}
                        </div>

                        <label className="checkbox" htmlFor="pf-featured">
                            <input
                                id="pf-featured"
                                type="checkbox"
                                checked={form.featured}
                                onChange={(e) => setField('featured', e.target.checked)}
                            />
                            <span>Feature on the home page</span>
                        </label>

                        <h2 className="panel__title panel__title--spaced">Image</h2>
                        {field(
                            'image_url',
                            'Image path',
                            <>
                                <select
                                    id="pf-image_url"
                                    className="select"
                                    value={
                                        IMAGE_CHOICES.some((i) => i.value === form.image_url)
                                            ? form.image_url
                                            : ''
                                    }
                                    onChange={(e) => setField('image_url', e.target.value)}
                                >
                                    <option value="">Choose a bundled image…</option>
                                    {IMAGE_CHOICES.map((i) => (
                                        <option key={i.value} value={i.value}>
                                            {i.label}
                                        </option>
                                    ))}
                                    {!IMAGE_CHOICES.some((i) => i.value === form.image_url) && (
                                        <option value={form.image_url}>{form.image_url}</option>
                                    )}
                                </select>
                                <input
                                    className="input"
                                    value={form.image_url}
                                    onChange={(e) => setField('image_url', e.target.value)}
                                    aria-label="Image path"
                                />
                            </>,
                            'Bundled photo assets live in client/public/products/.'
                        )}
                        <img
                            className="product-form__preview"
                            src={form.image_url || '/products/placeholder.svg'}
                            alt="Image preview"
                            width="120"
                            height="120"
                        />
                    </aside>
                </div>

                <div className="product-form__actions">
                    <button
                        type="submit"
                        className="btn btn--primary"
                        disabled={saving}
                    >
                        {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
                    </button>
                    <Link to="/admin/products" className="btn btn--ghost">
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    );
}
