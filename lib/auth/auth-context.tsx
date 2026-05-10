"use client";

import { createContext, useContext, type ReactNode } from "react";
import useSWR from "swr";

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

/**
 * Returns the current auth state from the client auth context.
 *
 * @returns Auth state for the current browser session.
 */
export const useAuth = () => useContext(AuthContext);

/**
 * Provides client auth state for the current browser session.
 *
 * @param props Provider props.
 * @returns Auth context provider with session state and logout action.
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const {
        data,
        isLoading: loading,
        mutate,
    } = useSWR<{ loggedIn: boolean }>("/api/auth/session", {
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
    });

    const loggedIn = !!data?.loggedIn;

    const logout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        await mutate({ loggedIn: false }, false);
        window.location.href = "/";
    };

    return <AuthContext value={{ loggedIn, loading, logout }}>{children}</AuthContext>;
};
