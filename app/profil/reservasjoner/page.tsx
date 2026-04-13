"use client";

import Link from "next/link";
import { Calendar, Clock, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useEffect, useState } from "react";

interface Reservation {
    id: number;
    member_id: string;
    training_group_id: number | null;
    lane_id: number;
    is_group_training: boolean;
    reservation_date: string;
    target_number: number;
    start_time: string;
    end_time: string;
    lanes?: { name: string } | null;
}

const formaterDato = (datoStreng: string) => {
    const dato = new Date(datoStreng);
    return dato.toLocaleDateString("no-NO", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
};

const formaterTid = (tidStreng: string) => {
    return tidStreng.substring(0, 5); // Fjerner :00 sekundene på slutten
};

export default function Page() {
    const { loggedIn } = useAuth();
    const [reservasjoner, setReservasjoner] = useState<Reservation[] | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (loggedIn) {
            fetch("/api/profile/reservasjoner")
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data) {
                        const na = new Date();
                        const kommende = data.filter((res: Reservation) => {
                            const slutt = new Date(`${res.reservation_date}T${res.end_time}`);
                            return slutt > na;
                        });
                        setReservasjoner(kommende);
                    }
                })
                .catch((err) => console.error("Kunne ikke hente reservasjoner:", err))
                .finally(() => setLoading(false));
        }
    }, [loggedIn]);
    return (
        <div className="space-y-4">
            <h2 className="text-sm font-semibold">Kommende reservasjoner</h2>

            {loading && (
                <div className="space-y-3">
                    <Skeleton className="h-24 w-full rounded-xl bg-t-glass-inner" />
                    <Skeleton className="h-24 w-full rounded-xl bg-t-glass-inner" />
                </div>
            )}

            {!loading && (!reservasjoner || reservasjoner?.length === 0) && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-t-glass-divider bg-t-glass-inner p-8 text-center shadow-sm">
                    <Calendar className="mb-3 h-10 w-10 text-t-text-muted opacity-50" />
                    <p className="text-lg font-medium text-t-text-secondary">
                        Du har ingen kommende reservasjoner.
                    </p>
                    <p className="mt-1 text-sm text-t-text-tertiary">
                        Gå til{" "}
                        <Link
                            href={"/baner"}
                            className="underline hover:cursor-pointer hover:text-t-text"
                        >
                            Baner
                        </Link>{" "}
                        for å reservere skytetid.
                    </p>
                </div>
            )}

            {!loading && reservasjoner && reservasjoner.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-t-glass-border bg-t-glass shadow-sm">
                    <div className="divide-y divide-t-glass-divider max-h-150 overflow-y-auto">
                        {reservasjoner.map((res) => (
                            <div
                                key={res.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 transition-colors hover:bg-t-glass-active/50"
                            >
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center gap-2 text-sm font-medium text-t-text">
                                        <Calendar className="text-t-primary" />
                                        <span className="capitalize">
                                            {formaterDato(res.reservation_date)}
                                        </span>
                                        {res.is_group_training && (
                                            <span className="ml-2 rounded-full bg-t-secondary px-2 py-0.5 text-[10px] font-semibold text-t-secondary-fg border border-t-secondary-border shadow-sm">
                                                Fellestrening
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-t-text-muted">
                                        <Clock />
                                        <span>
                                            {formaterTid(res.start_time)} –{" "}
                                            {formaterTid(res.end_time)}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 border-t border-t-glass-divider pt-3 sm:border-t-0 sm:pt-0 sm:border-l sm:pl-4">
                                    <div className="flex flex-col items-center text-center min-w-24 max-w-24">
                                        <span className="text-[10px] uppercase tracking-wider text-t-text-tertiary">
                                            Bane
                                        </span>
                                        <span className="font-semibold text-t-text">
                                            {res.lanes ? res.lanes.name : res.lane_id}
                                        </span>
                                    </div>
                                    <div className="flex flex-col items-center text-center">
                                        <span className="text-[10px] uppercase tracking-wider text-t-text-tertiary">
                                            Skive
                                        </span>
                                        <div className="flex items-center gap-1 font-semibold text-t-text">
                                            <Target className="h-4 w-4 text-t-text-secondary" />
                                            {res.target_number}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
