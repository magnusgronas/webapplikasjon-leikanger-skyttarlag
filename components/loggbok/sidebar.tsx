"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LoggbokEntry } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import { cn } from "@/lib/utils/tw";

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

    //formats date inot norwegian date
    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("nb-NO");
    };

    const filtered = loggbokArkiv.filter((entry) => formatDate(entry.dato).includes(search));

    return (
        <div
            className={cn(
                "flex flex-col gap-4 p-3 transition-all duration-300",
                "md:relative md:h-[calc(100vh+2rem)]",
                open ? "relative min-w-full  md:min-w-0 md:w-1/5" : "hidden md:block md:w-12",
            )}
        >
            <div className="flex h-10 items-center justify-between">
                {open && <p className="hidden md:block">Arkiv</p>}
                <Button variant="ghost" size="icon-lg" onClick={() => setOpen(!open)}>
                    {open ? (
                        <PanelLeftClose className="w-6! h-6!" />
                    ) : (
                        <PanelLeftOpen className="w-6! h-6!" />
                    )}
                </Button>
            </div>

            {open && (
                <>
                    <Input
                        type="text"
                        placeholder="Search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <div className="flex-1 min-h-0 pb-4">
                        <section className="h-full rounded-md border border-t-glass-border bg-t-glass p-1 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)] overflow-y-auto max-h-full">
                            <div className="flex flex-col gap-4">
                                {filtered.map((fil) => (
                                    <div key={fil.id} className="border-b flex">
                                        <Button
                                            variant="ghost"
                                            className={`w-2/3 mr-auto ${selectedLog?.id === fil.id ? "bg-gray-200 dark:bg-gray-700" : ""}`}
                                            onClick={() => setSelectedLog(fil)}
                                        >
                                            {formatDate(fil.dato)}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="ml-auto "
                                            onClick={() => {
                                                const confirmed = window.confirm(
                                                    "Er du sikker på at du vil slette loggen?",
                                                );
                                                if (!confirmed) return;
                                                onDelete(fil.id);
                                            }}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </>
            )}
        </div>
    );
}
