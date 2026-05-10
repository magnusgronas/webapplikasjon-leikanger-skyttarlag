"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";

export interface InfoBannerData {
    id: number;
    title: string;
    content: string;
    type: "info" | "warning" | "error";
    is_active: boolean;
}

export function useBannerAdminState() {
    const {
        data: banner,
        isLoading,
        mutate,
    } = useSWR<InfoBannerData | Record<string, never>>("/api/admin/info-banner");
    const [isSaving, setIsSaving] = useState(false);

    const saveBanner = async (input: Partial<InfoBannerData>) => {
        setIsSaving(true);
        try {
            const res = await fetch("/api/admin/info-banner", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(input),
            });

            if (!res.ok) throw new Error("Kunne ikke lagre");

            await mutate();
            toast.success("Banner lagret");
        } catch {
            toast.error("Feil ved lagring");
        } finally {
            setIsSaving(false);
        }
    };

    const deleteBanner = async () => {
        if (!confirm("Er du sikker på at du vil slette banneret?")) return;

        setIsSaving(true);
        try {
            const res = await fetch("/api/admin/info-banner", {
                method: "DELETE",
            });

            if (!res.ok) throw new Error("Kunne ikke slette");

            await mutate({}, false);
            toast.success("Banner slettet");
        } catch {
            toast.error("Feil ved sletting");
        } finally {
            setIsSaving(false);
        }
    };

    return {
        banner: banner && "id" in banner ? (banner as InfoBannerData) : null,
        isLoading,
        isSaving,
        saveBanner,
        deleteBanner,
    };
}
