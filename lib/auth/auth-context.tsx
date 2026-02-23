"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface AuthState {
    loggedIn: boolean;
    loading: boolean;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({ loggedIn: false, loading: true, logout: async () => {} });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [loggedIn, setLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/profile")
            .then((res) => setLoggedIn(res.ok))
            .catch(() => setLoggedIn(false))
            .finally(() => setLoading(false));
    }, []);

    const logout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setLoggedIn(false);
        window.location.href = "/";
    };

    return (
        <AuthContext value={{ loggedIn, loading, logout }}>
            {children}
        </AuthContext>
    );
};