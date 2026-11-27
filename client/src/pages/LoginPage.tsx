// ShopSphere - sign in page

import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../utils/api';
import { IconLock, IconStore } from '../components/Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from || '/';

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
    const [submitting, setSubmitting] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const next: typeof errors = {};
        if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address';
        if (!password) next.password = 'Enter your password';
        setErrors(next);
        if (Object.keys(next).length > 0) return;

        setSubmitting(true);
        setErrors({});
        try {
            await login(email.trim(), password);
            navigate(from, { replace: true });
        } catch (error) {
            setErrors({ form: errorMessage(error, 'Sign in failed') });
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
                    <h1 className="auth-card__title">Welcome back</h1>
                    <p className="auth-card__subtitle">Sign in to your ShopSphere account</p>
                </div>

                {errors.form && (
                    <div className="notice notice--error" role="alert">
                        {errors.form}
                    </div>
                )}

                <form className="auth-form" onSubmit={submit} noValidate>
                    <div className={`field${errors.email ? ' field--invalid' : ''}`}>
                        <label className="field__label" htmlFor="login-email">
                            Email address
                        </label>
                        <input
                            id="login-email"
                            className="input"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setErrors((x) => ({ ...x, email: undefined }));
                            }}
                            aria-invalid={errors.email ? true : undefined}
                            aria-describedby={errors.email ? 'login-email-error' : undefined}
                        />
                        {errors.email && (
                            <p className="field-error" id="login-email-error" role="alert">
                                {errors.email}
                            </p>
                        )}
                    </div>

                    <div className={`field${errors.password ? ' field--invalid' : ''}`}>
                        <label className="field__label" htmlFor="login-password">
                            Password
                        </label>
                        <input
                            id="login-password"
                            className="input"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setErrors((x) => ({ ...x, password: undefined }));
                            }}
                            aria-invalid={errors.password ? true : undefined}
                            aria-describedby={errors.password ? 'login-password-error' : undefined}
                        />
                        {errors.password && (
                            <p className="field-error" id="login-password-error" role="alert">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <button className="btn btn--primary btn--block btn--large" type="submit" disabled={submitting}>
                        {submitting ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>

                <div className="auth-card__demo" data-testid="demo-credentials">
                    <span className="auth-card__demo-title">
                        <IconLock size={14} /> Demo account
                    </span>
                    <code>demo@shopsphere.dev</code> · <code>demo123</code>
                    <button
                        type="button"
                        className="btn btn--ghost btn--small"
                        onClick={() => {
                            setEmail('demo@shopsphere.dev');
                            setPassword('demo123');
                            setErrors({});
                        }}
                    >
                        Fill demo credentials
                    </button>
                </div>

                <p className="auth-card__switch">
                    New to ShopSphere? <Link to="/register">Create an account</Link>
                </p>
            </div>
        </div>
    );
}
