// ShopSphere - admin category management

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { adminCategoriesApi, categoriesApi, errorMessage } from '../../utils/api';
import type { Category } from '../../types';
import { ErrorState, LoadingState } from '../../components/States';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { IconEdit, IconTrash } from '../../components/Icons';
import { slugify } from '../../utils/images';

interface FormState {
    name: string;
    slug: string;
    description: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = { name: '', slug: '', description: '' };

export default function AdminCategoriesPage() {
    const { toast } = useToast();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [form, setForm] = useState<FormState>(EMPTY);
    const [errors, setErrors] = useState<FormErrors>({});
    const [editingId, setEditingId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    const [deleting, setDeleting] = useState<Category | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const load = () => {
        setLoading(true);
        setError('');
        categoriesApi
            .list()
            .then((res) => setCategories(res.items))
            .catch((e) => setError(errorMessage(e, 'Could not load categories')))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const resetForm = () => {
        setForm(EMPTY);
        setErrors({});
        setEditingId(null);
        setServerError('');
    };

    const startEdit = (category: Category) => {
        setEditingId(category.id);
        setForm({
            name: category.name,
            slug: category.slug,
            description: category.description,
        });
        setErrors({});
        setServerError('');
        document.getElementById('category-form')?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const next: FormErrors = {};
        if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
            next.slug = 'Use lowercase letters, numbers, and hyphens';
        }
        setErrors(next);
        setServerError('');
        if (Object.keys(next).length > 0) return;

        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                slug: form.slug.trim(),
                description: form.description.trim(),
            };
            if (editingId !== null) {
                await adminCategoriesApi.update(editingId, payload);
                toast(`${payload.name} updated`, 'success');
            } else {
                await adminCategoriesApi.create(payload);
                toast(`${payload.name} created`, 'success');
            }
            resetForm();
            load();
        } catch (e) {
            const message = errorMessage(e, 'Could not save category');
            setServerError(message);
            toast(message, 'error');
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleting) return;
        setDeleteBusy(true);
        try {
            await adminCategoriesApi.remove(deleting.id);
            toast(`${deleting.name} deleted`, 'success');
            setCategories((current) => current.filter((c) => c.id !== deleting.id));
            if (editingId === deleting.id) resetForm();
            setDeleting(null);
        } catch (e) {
            toast(
                errorMessage(
                    e,
                    'Could not delete category — it may still contain products'
                ),
                'error'
            );
        } finally {
            setDeleteBusy(false);
        }
    };

    if (loading) return <LoadingState label="Loading categories…" />;
    if (error) return <ErrorState message={error} onRetry={load} />;

    const field = (key: keyof FormState, label: string, control: ReactNode) => (
        <div className={`field${errors[key] ? ' field--invalid' : ''}`}>
            <label className="field__label" htmlFor={`cf-${key}`}>
                {label}
            </label>
            {control}
            {errors[key] && (
                <p className="field-error" id={`cf-${key}-error`} role="alert">
                    {errors[key]}
                </p>
            )}
        </div>
    );

    return (
        <div className="admin-page">
            <header className="admin-page__head">
                <div>
                    <h1 className="admin-page__title">Categories</h1>
                    <p className="admin-page__subtitle">
                        {categories.length} categor{categories.length === 1 ? 'y' : 'ies'} in use
                    </p>
                </div>
            </header>

            <div className="admin-columns admin-columns--categories">
                <section className="panel" aria-labelledby="cat-list-heading">
                    <h2 className="panel__title" id="cat-list-heading">
                        All categories
                    </h2>
                    {categories.length === 0 ? (
                        <p className="muted">No categories yet — create one on the right.</p>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th scope="col">Name</th>
                                    <th scope="col">Slug</th>
                                    <th scope="col">Products</th>
                                    <th scope="col">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.map((category) => (
                                    <tr key={category.id}>
                                        <td>
                                            <strong>{category.name}</strong>
                                            <br />
                                            <span className="muted small-text">
                                                {category.description}
                                            </span>
                                        </td>
                                        <td>
                                            <code>{category.slug}</code>
                                        </td>
                                        <td>{category.product_count}</td>
                                        <td className="table__actions">
                                            <button
                                                type="button"
                                                className="icon-button"
                                                aria-label={`Edit ${category.name}`}
                                                onClick={() => startEdit(category)}
                                            >
                                                <IconEdit size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-button icon-button--danger"
                                                aria-label={`Delete ${category.name}`}
                                                onClick={() => setDeleting(category)}
                                            >
                                                <IconTrash size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>

                <section className="panel" id="category-form" aria-labelledby="cat-form-heading">
                    <h2 className="panel__title" id="cat-form-heading">
                        {editingId !== null ? 'Edit category' : 'New category'}
                    </h2>

                    {serverError && (
                        <div className="notice notice--error" role="alert">
                            {serverError}
                        </div>
                    )}

                    <form className="auth-form" onSubmit={submit} noValidate>
                        {field(
                            'name',
                            'Name',
                            <input
                                id="cf-name"
                                className="input"
                                value={form.name}
                                onChange={(e) => {
                                    const name = e.target.value;
                                    setForm((f) => ({
                                        ...f,
                                        name,
                                        slug: editingId !== null ? f.slug : slugify(name),
                                    }));
                                    setErrors((x) => ({ ...x, name: undefined }));
                                }}
                                aria-invalid={errors.name ? true : undefined}
                            />
                        )}
                        {field(
                            'slug',
                            'Slug',
                            <input
                                id="cf-slug"
                                className="input"
                                value={form.slug}
                                onChange={(e) => {
                                    setForm((f) => ({ ...f, slug: e.target.value }));
                                    setErrors((x) => ({ ...x, slug: undefined }));
                                }}
                                aria-invalid={errors.slug ? true : undefined}
                            />
                        )}
                        {field(
                            'description',
                            'Description',
                            <textarea
                                id="cf-description"
                                className="input input--textarea"
                                rows={3}
                                value={form.description}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, description: e.target.value }))
                                }
                            />
                        )}

                        <div className="product-form__actions">
                            <button
                                type="submit"
                                className="btn btn--primary btn--small"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Saving…'
                                    : editingId !== null
                                      ? 'Save changes'
                                      : 'Create category'}
                            </button>
                            {editingId !== null && (
                                <button
                                    type="button"
                                    className="btn btn--ghost btn--small"
                                    onClick={resetForm}
                                >
                                    Cancel edit
                                </button>
                            )}
                        </div>
                    </form>
                </section>
            </div>

            <ConfirmDialog
                open={deleting !== null}
                title="Delete this category?"
                message={
                    <>
                        <strong>{deleting?.name}</strong> will be removed. Categories that still
                        contain products cannot be deleted.
                    </>
                }
                confirmLabel="Delete category"
                danger
                busy={deleteBusy}
                onCancel={() => setDeleting(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}
