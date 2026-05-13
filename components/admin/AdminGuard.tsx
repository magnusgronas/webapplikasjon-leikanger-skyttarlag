"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { AdminLoading } from "./AdminLoading";

/**
 * A wrapper component that only renders its children if the user is a logged-in admin.
 * Displays a loading state while checking status, and an error message if access is denied.
 */
export const AdminGuard = ({ children }: { children: React.ReactNode }) => {
    const { loggedIn, loading: authLoading } = useAuth();
    const { card, loading: profileLoading } = useProfileState();

    const loading = authLoading || profileLoading;
    const isAdmin = loggedIn && Boolean(card?.isAdmin);

    if (loading) return <AdminLoading />;
    if (!isAdmin)
        return (
            <div className="p-10 text-center text-t-error font-medium">
                Ikke tilgang. Dette området krever administrator-rettigheter.
            </div>
        );

    return <>{children}</>;
};
