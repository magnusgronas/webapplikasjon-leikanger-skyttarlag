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
                        <div key={r.id} className="flex w=full">
                            <Button
                                variant="ghost"
                                className="w=2/3"
                                onClick={() => handleCreate(r)}
                            >
                                {formatDate(r.reservation_date)} - Lane {r.lane_id}
                            </Button>
                            <Button
                                variant="ghost"
                                className="w=2/3"
                                onClick={() => {
                                    handleCreate(r);
                                    setOpen(false);
                                }}
                            >
                                <Check />
                            </Button>
                            <Button
                                variant="ghost"
                                className="w=2/3"
                                onClick={() => {
                                    handleMarked(r);
                                    onRefresh();
                                }}
                            >
                                <X />
                            </Button>
                        </div>
                    ))}
                </div>
            </SheetContent>
        </Sheet>
    );
}
