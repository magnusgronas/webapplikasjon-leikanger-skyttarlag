"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, PanelLeftClose, PanelLeftOpen, Search, History } from "lucide-react";
import { LoggbokEntry } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import { cn } from "@/lib/utils/tw";
import { toast } from "sonner";

interface SidebarProps {
    loggbokArkiv: LoggbokEntry[];
    onDelete: (id: number) => void;
    selectedLog: LoggbokEntry | null;
    setSelectedLog: (log: LoggbokEntry) => void;
    open: boolean;
    setOpen: (open: boolean) => void;
}
export default function Sidebar({
    loggbokArkiv,
    onDelete,
    selectedLog,
    setSelectedLog,
    open,
    setOpen,
}: SidebarProps) {
    const [search, setSearch] = useState("");

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("nb-NO", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const filtered = loggbokArkiv.filter(
        (entry) =>
            new Date(entry.dato).toLocaleDateString("nb-NO").includes(search) ||
            entry.log?.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <div
            className={cn(
                "flex flex-col gap-4 p-4 transition-all duration-300 border-r border-t-glass-border bg-t-glass/50 backdrop-blur-lg",
                "md:relative md:h-[calc(100vh+2rem)]",
                open ? "relative min-w-full md:min-w-0 md:w-72" : "hidden md:block md:w-16",
            )}
        >
            <div className="flex h-10 items-center justify-between">
                {open && (
                    <div className="flex items-center gap-2 font-semibold text-t-text">
                        <History className="w-4 h-4 text-t-primary" />
                        <span>Arkiv</span>
                    </div>
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setOpen(!open)}
                    className={cn(!open && "mx-auto")}
                >
                    {open ? (
                        <PanelLeftClose className="w-5 h-5" />
                    ) : (
                        <PanelLeftOpen className="w-5 h-5" />
                    )}
                </Button>
            </div>

            {open && (
                <>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-t-text-muted" />
                        <Input
                            type="text"
                            placeholder="Søk i logger..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 bg-t-glass-inner/50 border-t-glass-border focus-visible:ring-t-primary/20"
                        />
                    </div>

                    <div className="h-[40vh] md:h-[60vh] min-h-0">
                        <div className="h-full rounded-xl border border-t-glass-border bg-t-glass-inner/30 overflow-y-auto custom-scrollbar">
                            <div className="flex flex-col p-2 gap-1">
                                {filtered.length > 0 ? (
                                    filtered.map((fil) => (
                                        <div
                                            key={fil.id}
                                            className={cn(
                                                "group flex items-center rounded-lg transition-all duration-200",
                                                selectedLog?.id === fil.id
                                                    ? "bg-t-primary text-t-primary-fg shadow-sm"
                                                    : "hover:bg-t-glass-hover text-t-text-secondary",
                                            )}
                                        >
                                            <button
                                                className="flex-1 px-3 py-2.5 text-left text-sm font-medium truncate"
                                                onClick={() => setSelectedLog(fil)}
                                            >
                                                {formatDate(fil.dato)}
                                            </button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className={cn(
                                                    "opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 mr-1",
                                                    selectedLog?.id === fil.id
                                                        ? "text-t-primary-fg hover:bg-t-primary-hover"
                                                        : "text-t-text-muted hover:text-t-error hover:bg-t-error/10",
                                                )}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const confirmed = window.confirm(
                                                        "Er du sikker på at du vil slette loggen?",
                                                    );
                                                    if (!confirmed) return;
                                                    onDelete(fil.id);
                                                    toast.success("Logg slettet");
                                                }}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-8 text-center text-xs text-t-text-muted italic">
                                        Ingen logger funnet
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
