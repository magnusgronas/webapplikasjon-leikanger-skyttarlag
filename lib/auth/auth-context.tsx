"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface AuthState {
    loggedIn: boolean;
    loading: boolean;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
    loggedIn: false,
    loading: true,
    logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [loggedIn, setLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/auth/session")
            .then(async (res) => {
                if (!res.ok) {
                    setLoggedIn(false);
                    return;
                }

                const data = (await res.json()) as { loggedIn?: boolean };
                setLoggedIn(Boolean(data.loggedIn));
            })
            .catch(() => setLoggedIn(false))
            .finally(() => setLoading(false));
    }, []);

    const logout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setLoggedIn(false);
        window.location.href = "/";
    };

    return <AuthContext value={{ loggedIn, loading, logout }}>{children}</AuthContext>;
};
