"use client";

import BanerSkeleton from "@/components/baner/BanerSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";
import { Calendar, ChevronRight, MapPin, Target } from "lucide-react";
import { NextResponse } from "next/server";
import { useEffect, useState } from "react";

interface BaneData {
    id: number;
    name: string;
    description: string;
    distance: number;
    is_inside: boolean;
    num_targets: number;
}

interface UserProfile {
    skytterId: string;
    name: string;
    email: string;
}

interface BookingData {
    target_number: number;
    start_time: string;
    end_time: string;
}

interface AvailabilityData {
    num_targets: number;
    bookings: BookingData[];
}

export default function Page() {
    const { loggedIn } = useAuth();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [bane, setBane] = useState<BaneData | null>(null);

    const [filterDate, setFilterDate] = useState<string>(new Date().toISOString().split("T")[0]);

    // Database variabler
    const [lasterBaner, setLasterBaner] = useState<boolean>(true);
    const [baner, setBaner] = useState<BaneData[]>([]);

    // Booking variabler
    const [valgtTid, setValgtTid] = useState<string | null>(null);
    const [valgtSkive, setValgtSkive] = useState<number | null>(null);
    const [isBooking, setIdBooking] = useState(false);

    // Tilgjengelighet for booking
    const [tilgjengelighet, setTilgjengelighet] = useState<AvailabilityData | null>(null);
    const [lasterTilgjengelighet, setLasterTilgjengelighet] = useState(false);

    const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

    // Hent brukerinfo
    useEffect(() => {
        if (loggedIn) {
            fetch("/api/profile")
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data) setProfile(data);
                });
        }
    }, [loggedIn]);

    // Hent banedata
    useEffect(() => {
        fetch("/api/baner")
            .then((res) => {
                if (!res.ok) throw new Error("Feil ved henting");
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) {
                    setBaner(data);
                }
            })
            .finally(() => setLasterBaner(false));
    }, []);

    // Tilbakestill valg om meny lukkes, eller ny bane blir valgt
    useEffect(() => {
        setValgtTid(null);
        setValgtSkive(null);
    }, [bane, filterDate]);

    // Hent tilgjengelige skiver for valgt tid
    useEffect(() => {
        if (!bane || !filterDate) {
            setTilgjengelighet(null);
            setValgtTid(null);
            setValgtSkive(null);
            return;
        }

        setLasterTilgjengelighet(true);

        fetch(`/api/baner/${bane.id}/availability?date=${filterDate}`)
            .then((res) => {
                if (!res.ok) throw new Error("Kunne ikke hente tilgjengelighet");
                return res.json();
            })
            .then((data: AvailabilityData) => {
                setTilgjengelighet(data);
                setValgtTid(null);
                setValgtSkive(null);
            })
            .finally(() => setLasterTilgjengelighet(false));
    }, [bane, filterDate]);

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg">
            <div className="max-w-5xl mx-auto p-8 md:p-10 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Book bane</h1>
                    <p className="text-muted-foreground">
                        Finn en ledig bane som passer ditt behov, og reserver tid.
                    </p>
                </div>

                {/* Dato */}
                <div className="bg-t-glass border border-t-glass-border rounded-md backdrop-blur-md p-4 md:p-5 mb-8 shadow-xs max-w-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <h2 className="text-sm font-semibold">Når vil du skyte?</h2>
                    </div>
                    <Input
                        type="date"
                        value={filterDate}
                        onChange={(e) => {
                            setFilterDate(e.target.value);
                            console.log(e.target.value);
                        }}
                        className="w-full bg-background cursor-pointer"
                    />
                </div>
                {/* Resultater */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium text-muted-foreground">
                            {lasterBaner ? "Henter baner..." : "Tilgjengelige baner"}
                        </h3>
                        {filterDate && (
                            <span className="text-sm font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-md capitalize">
                                {new Date(filterDate).toLocaleDateString("nb-NO", {
                                    weekday: "long",
                                    day: "numeric",
                                    month: "long",
                                })}
                            </span>
                        )}
                    </div>

                    {lasterBaner ? (
                        Array.from({ length: baner.length }).map((_, i) => (
                            <BanerSkeleton key={i} />
                        ))
                    ) : baner.length > 0 ? (
                        baner.map((bane) => (
                            <div
                                key={bane.id}
                                onClick={() => setBane(bane)}
                                className="group flex items-center justify-between p-4 rounded-md border border-border bg-card hover:border-primary/50 hover:shadow-md cursor pointer transition-all"
                            >
                                <div className="flex items-center gap-4 md:gap-6">
                                    {/* Ikon / Indikator */}
                                    <div
                                        className={cn(
                                            "flex items-center justify-center w-12 h-12 rounded-full",
                                            bane.is_inside === true
                                                ? "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
                                                : "bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400",
                                        )}
                                    >
                                        <Target className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-semibold text-lg">{bane.name}</h4>
                                        </div>

                                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <MapPin className="w-3 h-3" />
                                                <span>{bane.is_inside ? "Inne" : "Ute"}</span>
                                            </span>
                                            <Separator orientation="vertical" />
                                            <span>{bane.distance}m</span>
                                            <Separator
                                                orientation="vertical"
                                                className="hidden md:inline h-0.75"
                                            />
                                            <span className="hidden md:inline max-w-100">
                                                {bane.description}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="hidden md:block text-right">
                                        <span className="text-sm font-medium text-primary block cursor-default group-hover:underline">
                                            Se ledige tider
                                        </span>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                        <ChevronRight className="w-4 h-4" />
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-12 border border-dashed rounded-xl border-border bg-surface-alt">
                            <Target className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                            <h3 className="font-medium">Ingen baner funnet</h3>
                        </div>
                    )}
                </div>

                {/* Panel for å velge tid og skive */}
                <Sheet open={!!bane} onOpenChange={(open) => !open && setBane(null)}>
                    <SheetContent
                        side="bottom"
                        className="max-w-5xl overflow-auto p-0 flex flex-col rounded-t-md"
                    >
                        {bane && (
                            <>
                                <SheetHeader className="p-6 pb-4 border-b bg-surface/50 sticky top-0 z-10 backdrop-blur-md">
                                    <SheetTitle className="text-2xl flex items-center gap-3">
                                        {bane.name}
                                        <span className="text-xs px-2 py-1 rounded-md bg-muted font-medium tracking-wider text-muted-foreground">
                                            {bane.distance}m
                                        </span>
                                    </SheetTitle>
                                    <SheetDescription>
                                        Velg klokkeslett for{" "}
                                        <strong>
                                            {new Date(filterDate).toLocaleDateString("nb-NO", {
                                                weekday: "long",
                                                day: "numeric",
                                                month: "long",
                                            })}
                                        </strong>{" "}
                                        nedenfor.
                                    </SheetDescription>
                                </SheetHeader>{" "}
                                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                                    {/* VELG TID */}
                                    <div>
                                        <h3 className="text-sm font-semibold mb-3">
                                            Velg tidpunkt
                                        </h3>
                                        <div className="grid grid-cols-3 gap-2">
                                            {timeSlots.map((tid) => {
                                                const antallBookingerForTid =
                                                    tilgjengelighet?.bookings.filter(
                                                        (booking) =>
                                                            booking.start_time?.substring(0, 5) ===
                                                            tid,
                                                    ).length || 0;
                                                const erFullbooket =
                                                    antallBookingerForTid >=
                                                    (bane.num_targets || 0);
                                                const ledigePlasser =
                                                    (bane.num_targets || 0) - antallBookingerForTid;

                                                return (
                                                    <Button
                                                        key={tid}
                                                        disabled={
                                                            lasterTilgjengelighet || erFullbooket
                                                        }
                                                        variant={
                                                            valgtTid === tid ? "default" : "outline"
                                                        }
                                                        className="w-full flex flex-col items-center justify-center gap-0.5 h-auto"
                                                        onClick={() => {
                                                            setValgtTid(tid);
                                                            setValgtSkive(null);
                                                        }}
                                                    >
                                                        <span
                                                            className={cn(
                                                                erFullbooket && "line-through",
                                                            )}
                                                        >
                                                            {tid}
                                                        </span>
                                                        <span className="text-xs font-normal opacity-70">
                                                            {erFullbooket
                                                                ? "Alle skiver booket"
                                                                : `${ledigePlasser} skiver ledige`}
                                                        </span>
                                                    </Button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    {/* VELG SKIVE */}
                                    {valgtTid && (
                                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                                            <Separator className="mb-6" />
                                            <h3 className="text-sm font-semibold mb-3 flex items-center justify-between">
                                                <span>Velg skive for kl. {valgtTid}</span>
                                            </h3>
                                            <div className="grid grid-cols-4 gap-2">
                                                {Array.from({ length: bane.num_targets }).map(
                                                    (_, i) => {
                                                        const skiveNummer = i + 1;

                                                        const erBooket =
                                                            tilgjengelighet?.bookings.some(
                                                                (booking) => {
                                                                    const bookingStartTid =
                                                                        booking.start_time?.substring(
                                                                            0,
                                                                            5,
                                                                        );
                                                                    return (
                                                                        booking.target_number ===
                                                                            skiveNummer &&
                                                                        bookingStartTid === valgtTid
                                                                    );
                                                                },
                                                            );

                                                        return (
                                                            <Button
                                                                key={skiveNummer}
                                                                disabled={erBooket}
                                                                variant={
                                                                    valgtSkive === skiveNummer
                                                                        ? "default"
                                                                        : "secondary"
                                                                }
                                                                className={cn(
                                                                    "h-14 text-lg",
                                                                    erBooket &&
                                                                        "opacity-50 cursor-not-allowed line-through",
                                                                )}
                                                                onClick={() =>
                                                                    setValgtSkive(skiveNummer)
                                                                }
                                                            >
                                                                {skiveNummer}
                                                            </Button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {/* Bekreft booking */}
                                {valgtTid && valgtSkive && (
                                    <div className="p-6 border-t bg-background animate-in slide-in-from-bottom-full duration-300">
                                        <div className="flex- justify-between items-center mb-4 text-sm">
                                            <span className="text-muted-foreground">
                                                Oppsummering:{" "}
                                            </span>
                                            <span className="font-medium">
                                                {bane.name} Kl. {valgtTid} Skive {valgtSkive}
                                            </span>
                                        </div>
                                        <Button
                                            className="w-full"
                                            size="lg"
                                            disabled={isBooking}
                                            onClick={async () => {
                                                setIdBooking(true);
                                                // TODO: POST request til /api/bookings
                                                // await fetch()
                                                setIdBooking(false);
                                                setBane(null);
                                            }}
                                        >
                                            {isBooking ? "Reserverer..." : "Bekreft booking"}
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </SheetContent>
                </Sheet>
            </div>
        </div>
    );
}
