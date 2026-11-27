// ShopSphere - customer profile

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/api';
import { formatDate } from '../utils/format';
import AddressManager from '../components/AddressManager';
import {
    IconHeart,
    IconLogout,
    IconReceipt,
    IconUser,
} from '../components/Icons';

export default function ProfilePage() {
    const { user, updateName, logout } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [name, setName] = useState(user?.name ?? '');
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    if (!user) return null;

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (name.trim().length < 2 || name.trim().length > 100) {
            setError('Name must be between 2 and 100 characters');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await updateName(name.trim());
            setEditing(false);
            toast('Profile updated', 'success');
        } catch (e) {
            setError(errorMessage(e, 'Could not update your name'));
        } finally {
            setSaving(false);
        }
    };

    const initials = user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <div className="container page page--narrow">
            <h1 className="page__title">Your profile</h1>

            <div className="profile-card">
                <div className="profile-card__identity">
                    <span className="profile-avatar" aria-hidden="true">
                        {initials}
                    </span>
                    <div>
                        <h2 className="profile-card__name">{user.name}</h2>
                        <p className="profile-card__email">{user.email}</p>
                        <p className="profile-card__meta">
                            {user.role === 'admin' ? 'Administrator' : 'Customer'} · Member since{' '}
                            {user.created_at ? formatDate(user.created_at) : '—'}
                        </p>
                    </div>
                </div>

                {editing ? (
                    <form className="profile-card__edit" onSubmit={submit}>
                        <div className={`field${error ? ' field--invalid' : ''}`}>
                            <label className="field__label" htmlFor="profile-name">
                                Display name
                            </label>
                            <input
                                id="profile-name"
                                className="input"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setError('');
                                }}
                                aria-invalid={error ? true : undefined}
                            />
                            {error && (
                                <p className="field-error" role="alert">
                                    {error}
                                </p>
                            )}
                        </div>
                        <div className="profile-card__edit-actions">
                            <button
                                type="submit"
                                className="btn btn--primary btn--small"
                                disabled={saving}
                            >
                                {saving ? 'Saving…' : 'Save'}
                            </button>
                            <button
                                type="button"
                                className="btn btn--ghost btn--small"
                                onClick={() => {
                                    setName(user.name);
                                    setError('');
                                    setEditing(false);
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    <button
                        type="button"
                        className="btn btn--secondary btn--small"
                        onClick={() => setEditing(true)}
                    >
                        <IconUser size={15} /> Edit name
                    </button>
                )}
            </div>

            <AddressManager />

            <div className="profile-links">
                <Link to="/orders" className="profile-link">
                    <IconReceipt size={20} />
                    <span>
                        <strong>Order history</strong>
                        Review past demo orders and their statuses
                    </span>
                </Link>
                <Link to="/wishlist" className="profile-link">
                    <IconHeart size={20} />
                    <span>
                        <strong>Wishlist</strong>
                        Items you saved for later
                    </span>
                </Link>
                <Link to="/cart" className="profile-link">
                    <IconReceipt size={20} />
                    <span>
                        <strong>Shopping cart</strong>
                        Continue where you left off
                    </span>
                </Link>
                {user.role === 'admin' && (
                    <Link to="/admin" className="profile-link">
                        <IconUser size={20} />
                        <span>
                            <strong>Admin dashboard</strong>
                            Manage products, orders, and categories
                        </span>
                    </Link>
                )}
            </div>

            <button
                type="button"
                className="btn btn--outline profile-signout"
                onClick={() => {
                    logout();
                    navigate('/');
                }}
            >
                <IconLogout size={17} /> Sign out
            </button>
        </div>
    );
}
