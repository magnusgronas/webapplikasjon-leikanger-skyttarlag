"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { MemberCard } from "@/app/profil/data";
import { useAuth } from "@/lib/auth/auth-context";

interface ProfileState {
    card: MemberCard | null;
    loading: boolean;
    error: string;
    refresh: () => Promise<void>;
}

const ProfileContext = createContext<ProfileState | undefined>(undefined);

export const ProfileProvider = ({ children }: { children: ReactNode }) => {
    const [card, setCard] = useState<MemberCard | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const { loggedIn, loading: authLoading } = useAuth();

    const load = useCallback(async () => {
        if (!loggedIn) {
            setCard(null);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/profile");

            if (res.status === 401) {
                setError("not_authenticated");
                setCard(null);
                return;
            }

            if (!res.ok) {
                setError("fetch_failed");
                return;
            }

            const data = (await res.json()) as MemberCard;
            setCard(data);
            setError("");
        } catch {
            setError("network_error");
        } finally {
            setLoading(false);
        }
    }, [loggedIn]);

    useEffect(() => {
        if (!authLoading) {
            if (loggedIn) {
                load();
            } else {
                setCard(null);
                setLoading(false);
            }
        }
    }, [loggedIn, authLoading, load]);

    return (
        <ProfileContext value={{ card, loading, error, refresh: load }}>{children}</ProfileContext>
    );
};

export const useProfile = () => {
    const context = useContext(ProfileContext);
    if (context === undefined) {
        throw new Error("useProfile must be used within a ProfileProvider");
    }
    return context;
};
