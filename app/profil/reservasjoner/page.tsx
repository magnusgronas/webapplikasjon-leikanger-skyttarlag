"use client";

import Link from "next/link";
import { Calendar, Target, History, ArrowRight, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/tw";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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
    return tidStreng.substring(0, 5);
};

export default function Page() {
    const { loggedIn } = useAuth();
    const [reservasjoner, setReservasjoner] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);

    const [aktivFane, setAktivFane] = useState<"kommende" | "tidligere">("kommende");
    const [sletterId, setSletterId] = useState<number | null>(null);

    useEffect(() => {
        if (loggedIn) {
            fetch("/api/profile/reservasjoner")
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data) {
                        setReservasjoner(data);
                    }
                })
                .catch((err) => console.error("Kunne ikke hente reservasjoner:", err))
                .finally(() => setLoading(false));
        }
    }, [loggedIn]);

    const naTidspunkt = new Date();

    const kommende = reservasjoner.filter((res) => {
        const slutt = new Date(`${res.reservation_date}T${res.end_time}`);
        return slutt > naTidspunkt;
    });

    const tidligere = reservasjoner.filter((res) => {
        const slutt = new Date(`${res.reservation_date}T${res.end_time}`);
        return slutt <= naTidspunkt;
    });

    const visningsListe = aktivFane === "kommende" ? kommende : tidligere;

    const slettReservasjon = async (id: number) => {
        setSletterId(id);
        try {
            const res = await fetch(`/api/profile/reservasjoner?id=${id}`, { method: "DELETE" });
            if (res.ok) {
                setReservasjoner((prev) => prev.filter((r) => r.id !== id));
                toast.success("Reservasjonen ble slettet.")
            } else {
                toast.error("Kunne ikke slette reservasjonen. Prøv igjen.");
            }
        } catch (error) {
            console.error(error);
            toast.error("Det oppstod en feil.");
        } finally {
            setSletterId(null);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <button
                    onClick={() => setAktivFane("kommende")}
                    className={cn(
                        "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
                        aktivFane === "kommende"
                            ? "bg-t-glass text-t-text shadow-sm"
                            : "text-t-text-muted hover:text-t-text-secondary hover:bg-t-glass-active/50",
                    )}
                >
                    Kommende
                </button>
                <button
                    onClick={() => setAktivFane("tidligere")}
                    className={cn(
                        "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
                        aktivFane === "tidligere"
                            ? "bg-t-glass text-t-text shadow-sm"
                            : "text-t-text-muted hover:text-t-text-secondary hover:bg-t-glass-active/50",
                    )}
                >
                    Tidligere
                </button>
            </div>

            {loading && (
                <div className="space-y-1">
                    <Skeleton className="h-12 w-full rounded-md bg-t-glass-inner" />
                    <Skeleton className="h-12 w-full rounded-md bg-t-glass-inner" />
                    <Skeleton className="h-12 w-full rounded-md bg-t-glass-inner" />
                </div>
            )}

            {!loading && visningsListe.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-t-glass-divider py-12 text-center">
                    {aktivFane === "kommende" ? (
                        <Calendar className="mb-3 h-8 w-8 text-t-text-muted opacity-50" />
                    ) : (
                        <History className="mb-3 h-8 w-8 text-t-text-muted opacity-50" />
                    )}
                    <p className="text-sm font-medium text-t-text-secondary">
                        {aktivFane === "kommende"
                            ? "Du har ingen kommende reservasjoner."
                            : "Ingen tidligere historikk funnet."}
                    </p>
                    {aktivFane === "kommende" && (
                        <Link
                            href="/baner"
                            className="mt-3 text-xs font-semibold text-t-primary hover:underline"
                        >
                            Gå til banebooking <ArrowRight className="h-4 w-4 inline-block" />
                        </Link>
                    )}
                </div>
            )}

            {!loading && visningsListe.length > 0 && (
                <div className="rounded-lg border border-t-glass-divider bg-t-glass shadow-sm">
                    <div className="divide-y divide-t-glass-divider max-h-150 overflow-y-auto">
                        {visningsListe.map((res) => (
                            <div
                                key={res.id}
                                className={cn(
                                    "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 text-sm transition-colors hover:bg-t-glass-active/50",
                                    sletterId === res.id && "opacity-50 pointer-events-none",
                                )}
                            >
                                <div className="flex items-center gap-4 min-w-50">
                                    <div className="flex items-center gap-2 font-medium text-t-text capitalize w-30">
                                        {formaterDato(res.reservation_date)}
                                    </div>
                                    <div className="flex items-center text-t-text-secondary w-24">
                                        {formaterTid(res.start_time)} – {formaterTid(res.end_time)}
                                    </div>
                                </div>

                                {/* Høyre */}
                                <div className="flex items-center justify-between sm:justify-end flex-1 gap-6">
                                    <div className="flex items-center text-t-text-secondary">

                                        <div className="flex items-center w-31  gap-1.5">
                                            <span className="text-xs uppercase tracking-wider">
                                                Bane
                                            </span>
                                            <span className="font-semibold text-t-text">
                                                {res.lanes ? res.lanes.name : res.lane_id}
                                            </span>
                                        </div>
                                        <span className="mx-2 sm:mx-4 text-t-glass-divider">|</span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs uppercase tracking-wider">
                                                Skive
                                            </span>
                                            <div className="flex w-8  items-center font-semibold text-t-text">
                                                <Target className="mr-1 h-3.5 w-3.5 text-t-text-muted" />
                                                {res.target_number}
                                            </div>
                                        </div>
                                        {res.is_group_training && (
                                            <span className="ml-2 hidden rounded-full bg-t-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-t-secondary border border-t-secondary/20 md:inline-block">
                                                Felles
                                            </span>
                                        )}
                                    </div>

                                    {aktivFane === "kommende" ? (
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <button
                                                    disabled={sletterId === res.id}
                                                    className="rounded-md p-1.5 text-t-text-muted transition-colors hover:bg-red-500/10 hover:text-red-500 focus:outline-none disabled:opacity-50"
                                                    title="Avbestill"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="border-t-glass-border bg-t-glass-inner text-t-text shadow-lg backdrop-blur-md">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>
                                                        Avbestill reservasjon?
                                                    </AlertDialogTitle>
                                                    <AlertDialogDescription className="text-t-text-secondary">
                                                        Er du sikker på at du vil slette skytetiden
                                                        din den {formaterDato(res.reservation_date)}{" "}
                                                        kl. {formaterTid(res.start_time)}? Dette kan
                                                        ikke angres.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel className="border-t-glass-divider bg-transparent text-t-text hover:bg-t-glass-active">
                                                        Avbryt
                                                    </AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => slettReservasjon(res.id)}
                                                        className="bg-red-600 text-white hover:bg-red-700"
                                                    >
                                                        Ja, avbestill
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    ) : (
                                        <div className="w-7"></div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
