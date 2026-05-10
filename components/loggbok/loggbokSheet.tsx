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
import { Check } from "lucide-react";
import { X } from "lucide-react";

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
        return new Date(date).toLocaleDateString("nb-NO");
    };

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Ny logg</SheetTitle>
                    <SheetDescription>Velg en tidligere trening</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col gap-2 overflow-y-auto max-h-full">
                    {/*Lists all non-logged reservations*/}
                    {reservations.map((r) => (
                        <div key={r.id} className="flex w-full items-center border-b py-2 pr-5">
                            <span className="flex flex-1 justify-center items-center text-xs font-medium md:text-sm">
                                {formatDate(r.reservation_date)} - Bane {r.lane_id}
                            </span>
                            <div className="flex gap-3">
                                <Button
                                    className="h-6 w-8 text-white rounded-lg border border-t-primary-hover bg-t-primary text-sm font-medium text-t-primary-fg md:h-8 md:w-12"
                                    onClick={() => {
                                        handleCreate(r);
                                        setOpen(false);
                                    }}
                                >
                                    <Check />
                                </Button>
                                <Button
                                    variant="ghost"
                                    className="h-6 w-8 text-white rounded-lg border  bg-t-glass-field text-sm font-medium text-t-text-tertiary  md:h-8 md:w-12"
                                    onClick={() => {
                                        const confirmed = window.confirm(
                                            "Er du sikker på at du vil slette?",
                                        );
                                        if (!confirmed) return;
                                        handleMarked(r);
                                        onRefresh();
                                    }}
                                >
                                    <X />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </SheetContent>
        </Sheet>
    );
}
