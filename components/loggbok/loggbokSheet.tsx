"use client";

import { Reservation } from "@/lib/loggbok/helper_functions";
import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Check, X, Calendar, MapPin, PlusCircle } from "lucide-react";

interface LoggbokSheetProps {
    reservations: Reservation[];
    onClose: () => void;
    onRefresh: () => void;
    trigger: ReactNode;
    handleCreate: (reservation: Reservation) => Promise<void>;
    handleMarked: (reservation: Reservation) => Promise<void>;
}

export default function LoggbokSheet({
    reservations,
    trigger,
    onRefresh,
    handleCreate,
    handleMarked,
}: LoggbokSheetProps) {
    const [open, setOpen] = useState(false);

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("nb-NO", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <SheetContent
                side="right"
                className="sm:max-w-md bg-t-glass backdrop-blur-xl border-l border-t-glass-border"
            >
                <SheetHeader className="pb-6 border-b border-t-glass-border text-left">
                    <SheetTitle className="text-2xl font-bold flex items-center gap-2">
                        <PlusCircle className="h-6 w-6 text-t-primary" />
                        Ny logg
                    </SheetTitle>
                    <SheetDescription className="text-t-text-secondary">
                        Velg en tidligere trening å loggføre
                    </SheetDescription>
                </SheetHeader>

                <div className="flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-180px)] px-2">
                    {reservations.length > 0 ? (
                        reservations.map((r) => (
                            <div
                                key={r.id}
                                className="group flex flex-col rounded-xl border border-t-glass-border bg-t-glass-inner/50 p-4 transition-all hover:bg-t-glass-active shadow-sm"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-2 font-semibold text-t-text mt-1.5">
                                        <Calendar className="h-4 w-4 text-t-primary" />
                                        {formatDate(r.reservation_date)}
                                    </div>

                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            className="h-9 w-9 p-0 rounded-lg bg-t-primary text-t-primary-fg shadow-sm transition-transform active:scale-90"
                                            onClick={() => {
                                                handleCreate(r);
                                                setOpen(false);
                                            }}
                                            title="Loggfør denne treningen"
                                        >
                                            <Check className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-9 w-9 p-0 rounded-lg text-t-text-muted hover:text-t-error hover:bg-t-error/10"
                                            onClick={() => {
                                                const confirmed = window.confirm(
                                                    "Er du sikker på at du vil fjerne denne reservasjonen fra listen?",
                                                );
                                                if (!confirmed) return;
                                                handleMarked(r);
                                                onRefresh();
                                            }}
                                            title="Fjern fra listen"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="py-12 text-center space-y-2">
                            <div className="mx-auto w-12 h-12 rounded-full bg-t-glass-inner flex items-center justify-center mb-4">
                                <Calendar className="h-6 w-6 text-t-text-muted opacity-20" />
                            </div>
                            <p className="text-sm font-medium text-t-text-secondary">
                                Ingen nye treninger funnet
                            </p>
                            <p className="text-xs text-t-text-muted max-w-50 mx-auto">
                                Book en banetid for å kunne opprette nye logger her.
                            </p>
                        </div>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
