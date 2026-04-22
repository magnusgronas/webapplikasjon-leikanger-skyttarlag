"use client";

import { useEffect, useState } from "react";
import { Calendar, Target, Medal, Zap, Trees, Home, Trophy, Filter, X, Search, Undo2, SearchX } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils/tw";

interface DfsResult {
    name: string;
    date: string;
    exercise: string;
    mainScore: string;
    finaleScore: string;
    totalPosition: string;
    gunClass: string;
}

type SortOption = "nyeste" | "eldste" | "plassering";

const parseDate = (dateStr: string) => {
    const [day, month, year] = dateStr.split(".");
    return new Date(`${year}-${month}-${day}`);
};

const formaterDato = (dato: Date) => {
    return dato.toLocaleDateString("no-NO", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

const getExerciseIcon = (exercise: string) => {
    const lower = exercise.toLowerCase();
    if (lower.includes("bane")) return <Target className="h-4 w-4" />;
    if (lower.includes("innendors") || lower.includes("innendørs"))
        return <Home className="h-4 w-4" />;
    if (lower.includes("felthurtig")) return <Zap className="h-4 w-4" />;
    if (lower.includes("felt")) return <Trees className="h-4 w-4" />;
    return <Target className="h-4 w-4" />;
};

const mockResultater: DfsResult[] = [
    {
        name: "Landsskytterstevnet 2024",
        date: "12.08.2024",
        exercise: "Bane",
        mainScore: "246",
        finaleScore: "346",
        totalPosition: "1",
        gunClass: "Klasse 5",
    },
    {
        name: "Vårfelten Grovfelt",
        date: "14.04.2024",
        exercise: "Felt",
        mainScore: "30/21",
        finaleScore: "42/10",
        totalPosition: "2",
        gunClass: "Klasse 5",
    },
    {
        name: "Vårfelten - Hurtigskytingspokalen",
        date: "14.04.2024",
        exercise: "FeltHurtig",
        mainScore: "9.85",
        finaleScore: "",
        totalPosition: "3",
        gunClass: "Klasse 5",
    },
    {
        name: "Lagsmesterskap 15m",
        date: "20.01.2024",
        exercise: "Innendors",
        mainScore: "242",
        finaleScore: "341",
        totalPosition: "5",
        gunClass: "Klasse 5",
    },
    {
        name: "NC Åpent Stevne",
        date: "02.06.2023",
        exercise: "Bane",
        mainScore: "238",
        finaleScore: "",
        totalPosition: "42",
        gunClass: "Klasse 5",
    },
    {
        name: "Høststevne Felt",
        date: "10.09.2023",
        exercise: "Felt",
        mainScore: "28/14",
        finaleScore: "",
        totalPosition: "", // Test for stevne uten plassering
        gunClass: "Klasse 5",
    },
];

export default function ResultaterPage() {
    const { loggedIn } = useAuth();
    const [resultater, setResultater] = useState<DfsResult[]>([]);
    const [loading, setLoading] = useState(true);

    const [searchQuery, setSearchQuery] = useState("");
    const [sortOrder, setSortOrder] = useState<SortOption>("nyeste");
    const [datoFra, setDatoFra] = useState<string>("");
    const [datoTil, setDatoTil] = useState<string>("");

    useEffect(() => {
        if (!loggedIn) {
            setLoading(false);
            return;
        }

        const hentData = async () => {
            setLoading(true);
            try {
                await new Promise((resolve) => setTimeout(resolve, 800));
                setResultater(mockResultater);
                // const res = await fetch("/api/profile/resultater");
                // const data = res.ok ? await res.json() : [];
                //
                // if (Array.isArray(data)) {
                //     setResultater(data);
                // }
            } catch (err) {
                console.error("Kunne ikke hente resultater:", err);
            } finally {
                setLoading(false);
            }
        };

        hentData();
    }, [loggedIn]);

    const filtrertListe = [...resultater]
        .filter((res) => {
            let vis = true;

            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesName = res.name.toLowerCase().includes(query);
                const matchesExercise = res.exercise.toLowerCase().includes(query);
                const matchesClass = res.gunClass.toLowerCase().includes(query);

                if (!matchesName && !matchesExercise && !matchesClass) vis = false;
            }

            const stevneDato = parseDate(res.date);
            if (datoFra && stevneDato < new Date(datoFra)) vis = false;
            if (datoTil && stevneDato > new Date(datoTil)) vis = false;

            return vis;
        })
        .sort((a, b) => {
            if (sortOrder === "nyeste") {
                return parseDate(b.date).getTime() - parseDate(a.date).getTime();
            }
            if (sortOrder === "eldste") {
                return parseDate(a.date).getTime() - parseDate(b.date).getTime();
            }
            if (sortOrder === "plassering") {
                const plassA = a.totalPosition ? parseInt(a.totalPosition) : 9999;
                const plassB = b.totalPosition ? parseInt(b.totalPosition) : 9999;
                return plassA - plassB;
            }
            return 0;
        });

    const antallFiltreAktiv = (datoFra ? 1 : 0) + (datoTil ? 1 : 0);

    const nullstillFiltre = () => {
        setSearchQuery("");
        setDatoFra("");
        setDatoTil("");
        setSortOrder("nyeste");
    };

    return (
        <div className="space-y-6">
            {/* FILTRE */}
            <div className="flex flex-col gap-4 rounded-xl border border-t-glass-inner-border bg-t-glass-inner p-4 shadow-sm">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-text-tertiary" />
                    <input
                        type="text"
                        placeholder="Søk etter stevne, øvelse eller klasse..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        disabled={resultater.length === 0}
                        className="w-full rounded-md border border-t-glass-divider bg-t-glass py-2.5 pl-10 pr-10 text-sm font-medium text-t-text outline-none transition-colors focus:border-t-primary disabled:text-t-text-muted"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-t-text-tertiary hover:text-t-text"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <div className="flex flex-1 flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-t-text-tertiary">
                            Sortering
                        </label>
                        <select
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value as SortOption)}
                            disabled={resultater.length === 0}
                            className="w-full rounded-md border border-t-glass-divider bg-t-glass px-3 py-2 text-sm font-medium text-t-text outline-none transition-colors focus:border-t-primary disabled:text-t-text-muted"
                        >
                            <option value="nyeste">Nyeste</option>
                            <option value="eldste">Eldste</option>
                            <option value="plassering">Beste plassering</option>
                        </select>
                    </div>

                    <div className="flex flex-1 flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-t-text-tertiary">
                            Dato fra
                        </label>
                        <input
                            type="date"
                            value={datoFra}
                            disabled={resultater.length === 0}
                            onChange={(e) => setDatoFra(e.target.value)}
                            className="w-full rounded-md border border-t-glass-divider bg-t-glass px-3 py-2 text-sm font-medium text-t-text outline-none transition-colors focus:border-t-primary disabled:text-t-text-muted"
                        />
                    </div>

                    <div className="flex flex-1 flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-t-text-tertiary">
                            Dato til
                        </label>
                        <input
                            type="date"
                            value={datoTil}
                            disabled={resultater.length === 0}
                            onChange={(e) => setDatoTil(e.target.value)}
                            className="w-full rounded-md border border-t-glass-divider bg-t-glass px-3 py-2 text-sm font-medium text-t-text outline-none transition-colors focus:border-t-primary disabled:text-t-text-muted"
                        />
                    </div>
                </div>
            </div>

            {!loading && resultater.length > 0 && (
                <div className="flex items-center justify-between text-sm text-t-text-secondary">
                    <span>
                        <Filter className="h-4 w-4 inline" /> Viser {filtrertListe.length} av {resultater.length} resultater
                    </span>
                    {antallFiltreAktiv > 0 && (
                        <button
                            onClick={nullstillFiltre}
                            className="rounded-md px-4 py-2 text-sm font-semibold transition-colors hover:bg-t-glass"
                        >
                            <Undo2 className="h-5 w-5 inline -translate-y-0.5"/> Tilbakestill filtre
                        </button>
                    )}
                </div>
            )}

            {loading && (
                <div className="space-y-1">
                    <Skeleton className="h-20 w-full rounded-md bg-t-glass-inner" />
                    <Skeleton className="h-20 w-full rounded-md bg-t-glass-inner" />
                    <Skeleton className="h-20 w-full rounded-md bg-t-glass-inner" />
                </div>
            )}

            {!loading && resultater.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-t-glass-divider py-12 text-center">
                    <Trophy className="mb-3 h-8 w-8 text-t-text-muted opacity-50" />
                    <p className="text-sm font-medium text-t-text-secondary">
                        Ingen resultater funnet.
                    </p>
                    <p className="mt-1 text-xs text-t-text-tertiary">
                        Du har ingen registrerte resultater hos mittDFS
                    </p>
                </div>
            )}

            {!loading && resultater.length > 0 && filtrertListe.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-t-glass-divider py-12 text-center">
                    <SearchX className="mb-3 h-8 w-8 text-t-text-muted opacity-50" />
                    <p className="text-sm font-medium text-t-text-secondary">
                        Fant ingen resultater som matcher søket ditt.
                    </p>
                    <button
                        onClick={nullstillFiltre}
                        className="mt-2 text-sm text-t-primary hover:underline"
                    >
                        Fjern filtre
                    </button>
                </div>
            )}

            {!loading && filtrertListe.length > 0 && (
                <div className="rounded-lg border border-t-glass-divider bg-t-glass shadow-sm">
                    <div className="divide-y divide-t-glass-divider max-h-200 overflow-y-auto">
                        {filtrertListe.map((res, index) => {
                            const date = parseDate(res.date);
                            const hasFinal = res.finaleScore && res.finaleScore.trim() !== "";

                            return (
                                <div
                                    key={`${res.name}-${index}`}
                                    className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-t-glass-active/50 sm:flex-row sm:items-center"
                                >
                                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                        <div className="flex items-center gap-2 text-sm text-t-text-secondary">
                                            <Calendar className="h-3.5 w-3.5" />
                                            <span>{formaterDato(date)}</span>
                                            <span className="text-t-glass-divider">•</span>
                                            <span className="font-medium text-t-text-muted">
                                                {res.gunClass}
                                            </span>
                                        </div>
                                        <h3 className="truncate text-base font-semibold text-t-text">
                                            {res.name}
                                        </h3>
                                        <div className="flex items-center gap-1.5 text-xs font-medium text-t-text-secondary">
                                            {getExerciseIcon(res.exercise)}
                                            <span className="capitalize">
                                                {res.exercise.replace("Innendors", "Innendørs")}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-6 border-t border-t-glass-divider pt-3 sm:border-none sm:pt-0 sm:justify-end">
                                        <div className="flex min-w-16 flex-col items-center">
                                            <span className="text-[10px] uppercase tracking-wider text-t-text-tertiary">
                                                {res.exercise.toLowerCase().includes("felthurtig")
                                                    ? "Tid"
                                                    : "Hoved"}
                                            </span>
                                            <span className="tabular-nums font-mono text-lg font-bold text-t-text">
                                                {res.mainScore || "-"}
                                            </span>
                                        </div>
                                        <div className="flex min-w-16 flex-col items-center">
                                            <span className="text-[10px] uppercase tracking-wider text-t-text-tertiary">
                                                Finale
                                            </span>
                                            <span
                                                className={cn(
                                                    "tabular-nums font-mono text-lg font-bold",
                                                    hasFinal ? "text-t-text" : "text-t-text-muted",
                                                )}
                                            >
                                                {hasFinal ? res.finaleScore : "-"}
                                            </span>
                                        </div>
                                        <div className="flex min-w-12 flex-col items-center border-l border-t-glass-divider pl-4">
                                            <span className="text-[10px] uppercase tracking-wider text-t-text-tertiary">
                                                Plass
                                            </span>
                                            <div className="flex items-center gap-1">
                                                {res.totalPosition === "1" ||
                                                res.totalPosition === "2" ||
                                                res.totalPosition === "3" ? (
                                                    <Medal
                                                        className={cn(
                                                            "h-4 w-4",
                                                            res.totalPosition === "1" &&
                                                                "text-yellow-500",
                                                            res.totalPosition === "2" &&
                                                                "text-gray-400",
                                                            res.totalPosition === "3" &&
                                                                "text-amber-700",
                                                        )}
                                                    />
                                                ) : null}
                                                <span className="tabular-nums font-mono text-base font-semibold text-t-text">
                                                    {res.totalPosition || "-"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
