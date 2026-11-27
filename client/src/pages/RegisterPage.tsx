// ShopSphere - registration page

import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../utils/api';
import { IconStore } from '../components/Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from || '/';

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<{
        name?: string;
        email?: string;
        password?: string;
        form?: string;
    }>({});
    const [submitting, setSubmitting] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const next: typeof errors = {};
        if (name.trim().length < 2) next.name = 'Enter your name (at least 2 characters)';
        if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address';
        if (password.length < 6) next.password = 'Password must be at least 6 characters';
        if (password.length > 128) next.password = 'Password must be 128 characters or fewer';
        setErrors(next);
        if (Object.keys(next).length > 0) return;

        setSubmitting(true);
        setErrors({});
        try {
            await register(name.trim(), email.trim(), password);
            navigate(from, { replace: true });
        } catch (error) {
            setErrors({ form: errorMessage(error, 'Registration failed') });
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-card__head">
                    <span className="auth-card__mark" aria-hidden="true">
                        <IconStore size={24} />
                    </span>
                    <h1 className="auth-card__title">Create your account</h1>
                    <p className="auth-card__subtitle">
                        Save items to your wishlist and check out in seconds
                    </p>
                </div>

                {errors.form && (
                    <div className="notice notice--error" role="alert">
                        {errors.form}
                    </div>
                )}

                <form className="auth-form" onSubmit={submit} noValidate>
                    <div className={`field${errors.name ? ' field--invalid' : ''}`}>
                        <label className="field__label" htmlFor="reg-name">
                            Full name
                        </label>
                        <input
                            id="reg-name"
                            className="input"
                            type="text"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setErrors((x) => ({ ...x, name: undefined }));
                            }}
                            aria-invalid={errors.name ? true : undefined}
                            aria-describedby={errors.name ? 'reg-name-error' : undefined}
                        />
                        {errors.name && (
                            <p className="field-error" id="reg-name-error" role="alert">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div className={`field${errors.email ? ' field--invalid' : ''}`}>
                        <label className="field__label" htmlFor="reg-email">
                            Email address
                        </label>
                        <input
                            id="reg-email"
                            className="input"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setErrors((x) => ({ ...x, email: undefined }));
                            }}
                            aria-invalid={errors.email ? true : undefined}
                            aria-describedby={errors.email ? 'reg-email-error' : undefined}
                        />
                        {errors.email && (
                            <p className="field-error" id="reg-email-error" role="alert">
                                {errors.email}
                            </p>
                        )}
                    </div>

                    <div className={`field${errors.password ? ' field--invalid' : ''}`}>
                        <label className="field__label" htmlFor="reg-password">
                            Password
                        </label>
                        <input
                            id="reg-password"
                            className="input"
                            type="password"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setErrors((x) => ({ ...x, password: undefined }));
                            }}
                            aria-invalid={errors.password ? true : undefined}
                            aria-describedby={errors.password ? 'reg-password-error' : undefined}
                        />
                        {errors.password ? (
                            <p className="field-error" id="reg-password-error" role="alert">
                                {errors.password}
                            </p>
                        ) : (
                            <p className="field__hint">At least 6 characters.</p>
                        )}
                    </div>

                    <button
                        className="btn btn--primary btn--block btn--large"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Creating account…' : 'Create account'}
                    </button>
                </form>

                <p className="auth-card__switch">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
