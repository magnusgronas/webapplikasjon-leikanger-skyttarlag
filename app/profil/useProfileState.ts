"use client";

import { useEffect, useState } from "react";
import type { MemberCard } from "@/app/profil/data";

export const useProfileState = () => {
    const [card, setCard] = useState<MemberCard | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch("/api/profile");

                if (res.status === 401) {
                    setError("not_authenticated");
                    return;
                }

                if (!res.ok) {
                    setError("fetch_failed");
                    return;
                }

                const data = (await res.json()) as MemberCard;
                setCard(data);
            } catch {
                setError("network_error");
            } finally {
                setLoading(false);
            }
        };

        load();
    }, []);

    return { card, loading, error };
};
