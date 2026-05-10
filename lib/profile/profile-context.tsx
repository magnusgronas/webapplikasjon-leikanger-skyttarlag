"use client";

import { createContext, useContext, type ReactNode, useMemo } from "react";
import type { MemberCard } from "@/app/profil/data";
import { useAuth } from "@/lib/auth/auth-context";
import useSWR from "swr";

interface ProfileState {
    card: MemberCard | null;
    loading: boolean;
    error: string;
    refresh: () => Promise<void>;
}

const ProfileContext = createContext<ProfileState | undefined>(undefined);

export const ProfileProvider = ({ children }: { children: ReactNode }) => {
    const { loggedIn, loading: authLoading } = useAuth();

    const {
        data: card,
        error: swrError,
        isValidating,
        mutate,
        isLoading: swrLoading,
    } = useSWR<MemberCard>(loggedIn && !authLoading ? "/api/profile" : null, {
        revalidateOnFocus: false,
        shouldRetryOnError: false,
    });

    const loading = authLoading || (loggedIn && swrLoading && !card);

    const error = useMemo(() => {
        if (!swrError) return "";
        if (swrError.status === 401) return "not_authenticated";
        return "fetch_failed";
    }, [swrError]);

    const value = useMemo(
        () => ({
            card: card ?? null,
            loading,
            error,
            refresh: async () => {
                await mutate();
            },
        }),
        [card, loading, error, mutate],
    );

    return <ProfileContext value={value}>{children}</ProfileContext>;
};

export const useProfile = () => {
    const context = useContext(ProfileContext);
    if (context === undefined) {
        throw new Error("useProfile must be used within a ProfileProvider");
    }
    return context;
};
