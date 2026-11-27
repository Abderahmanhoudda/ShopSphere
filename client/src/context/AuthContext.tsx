// ShopSphere - authentication context
// Restores the session on mount, exposes login/register/logout and
// keeps the signed-in user in one place for the whole app.

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import {
    authApi,
    clearToken,
    errorMessage,
    getToken,
    isAuthError,
} from '../utils/api';
import type { User } from '../types';

interface AuthContextValue {
    user: User | null;
    /** True while the initial session restore is in flight */
    loading: boolean;
    login: (email: string, password: string) => Promise<User>;
    register: (name: string, email: string, password: string) => Promise<User>;
    logout: () => void;
    updateName: (name: string) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // Restore the session from the stored token exactly once.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            if (!getToken()) {
                if (!cancelled) setLoading(false);
                return;
            }
            try {
                const me = await authApi.me();
                if (!cancelled) setUser(me);
            } catch (error) {
                // Invalid/expired token: api layer already cleared it.
                if (!isAuthError(error)) {
                    console.error('Session restore failed:', errorMessage(error));
                }
                if (!cancelled) setUser(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(async (email: string, password: string): Promise<User> => {
        const res = await authApi.login(email, password);
        setUser(res.user);
        return res.user;
    }, []);

    const register = useCallback(
        async (name: string, email: string, password: string): Promise<User> => {
            const res = await authApi.register(name, email, password);
            setUser(res.user);
            return res.user;
        },
        []
    );

    const logout = useCallback(() => {
        clearToken();
        setUser(null);
    }, []);

    const updateName = useCallback(async (name: string): Promise<User> => {
        const updated = await authApi.updateName(name);
        setUser(updated);
        return updated;
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, register, logout, updateName }),
        [user, loading, login, register, logout, updateName]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
