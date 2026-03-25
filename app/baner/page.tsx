"use client";

import BanerSkeleton from "@/components/baner/BanerSkeleton";
import BookingSheet from "@/components/baner/BookingSheet";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";
import { Calendar, ChevronRight, MapPin, Target } from "lucide-react";
import { Metadata } from "next";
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
    name: string
}

const metadata: Metadata = {
    title: "baner"
}

export default function Page() {
    const { loggedIn } = useAuth();
    const [profile, setProfile] = useState<UserProfile | null>(null);

    const [bane, setBane] = useState<BaneData | null>(null);
    const [filterDate, setFilterDate] = useState<string>(new Date().toISOString().split("T")[0]);

    // Database variabler
    const [lasterBaner, setLasterBaner] = useState<boolean>(true);
    const [baner, setBaner] = useState<BaneData[]>([]);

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

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg">
            <div className="max-w-5xl mx-auto p-8 md:p-10 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Reserver bane</h1>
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
                    <div className="flex items-center justify-between md:justify-normal gap-2 mb-3">
                        <h3 className="text-md font-medium text-muted-foreground">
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
                        Array.from({ length: 3 }).map((_, i) => <BanerSkeleton key={i} />)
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
                                                : "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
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
                <BookingSheet
                    bane={bane}
                    filterDate={filterDate}
                    onClose={() => setBane(null)}
                    memberId={profile?.skytterId}
                />{" "}
            </div>
        </div>
    );
}
