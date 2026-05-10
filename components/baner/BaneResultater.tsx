import BanerSkeleton from "@/components/baner/BanerSkeleton";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils/tw";
import { ChevronRight, MapPin, Target } from "lucide-react";

interface BaneData {
    id: number;
    name: string;
    description: string;
    distance: number;
    is_inside: boolean;
    num_targets: number;
}

interface BaneResultaterProps {
    baner: BaneData[];
    filterDate: string;
    lasterBaner: boolean;
    className?: string;
    setBane: (bane: BaneData) => void;
}

export default function BaneResultater({
    baner,
    filterDate,
    lasterBaner,
    setBane,
    className,
}: BaneResultaterProps) {
    return (
        <div className={cn("space-y-3", className)}>
            <div className="flex items-center justify-between md:justify-normal gap-2 mb-3">
                <h3 className="text-md font-medium text-muted-foreground">
                    {lasterBaner ? "Henter baner..." : "Tilgjengelige baner"}
                </h3>
                {filterDate ? (
                    <span className="text-sm font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-md capitalize">
                        {new Date(filterDate).toLocaleDateString("nb-NO", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                        })}
                    </span>
                ) : (
                    <span className="text-sm font-semibold bg-red-900/20 text-red-600/80 px-2.5 py-1 rounded-md capitalize">
                        Vennligst velg dato
                    </span>
                )}
            </div>

            {lasterBaner ? (
                Array.from({ length: 3 }).map((_, i) => <BanerSkeleton key={i} />)
            ) : baner.length > 0 ? (
                baner.map((bane: BaneData) => (
                    <div
                        key={bane.id}
                        onClick={() => {
                            if (!!filterDate) setBane(bane);
                        }}
                        className={cn(
                            "group flex items-center justify-between p-4 bg-t-glass-field shadow-md",
                            "shadow-t-glass-shadow rounded-md border border-t-glass-border cursor-default",
                            filterDate &&
                                "hover:bg-t-glass-hover hover:border-t-border-focus cursor-pointer transition-all",
                        )}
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
                                <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-lg">{bane.name}</h4>
                                    <span className="text-xs bg-t-glass-inner px-2 py-1 tracking-wider text-muted-foreground rounded-md font-semibold shadow-md">
                                        {bane.distance}m
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <MapPin className="w-3 h-3" />
                                        <span>{bane.is_inside ? "Inne" : "Ute"}</span>
                                    </span>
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
                                <span
                                    className={cn(
                                        "text-sm font-medium text-primary block cursor-default ",
                                        filterDate && "group-hover:underline hover:cursor-pointer",
                                    )}
                                >
                                    Se ledige tider
                                </span>
                            </div>
                            <div
                                className={cn(
                                    "w-8 h-8 rounded-full bg-muted flex items-center justify-center",
                                    filterDate &&
                                        "group-hover:bg-primary group-hover:text-primary-foreground transition-colors",
                                )}
                            >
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
    );
}
