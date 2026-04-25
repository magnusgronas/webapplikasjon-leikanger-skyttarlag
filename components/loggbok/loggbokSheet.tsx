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
import { Check } from "lucide-react"
import { X } from "lucide-react"

interface LoggbokSheetProps {
    reservations: Reservation[];
    onClose: () => void;
    trigger: ReactNode;
    handleCreate: (reservation: Reservation) => Promise<void>;
    handleMarked: (reservation: Reservation) => Promise<void>;
}

export default function LoggbokSheet({ reservations, trigger, handleCreate, handleMarked}: LoggbokSheetProps) {

    const [open, setOpen] = useState(false);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                {trigger}
            </SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Ny loggbok entry</SheetTitle>
                    <SheetDescription>Velg en reservasjon</SheetDescription>
                </SheetHeader>

                {/*Lists all non-logged reservations*/}
                {reservations.map(r => (
                    <div key={r.id} className="flex w=full">
                        <Button variant="ghost" className="w=2/3"  onClick={() => handleCreate(r)}>
                            {r.reservation_date} - Lane {r.lane_id}
                        </Button>
                        <Button variant="ghost" className="w=2/3"  onClick={() => {handleCreate(r); setOpen(false)}}>
                                <Check />
                        </Button>
                        <Button variant="ghost" className="w=2/3"  onClick={() => handleMarked(r)}>
                            <X />
                        </Button>
                    </div>
                ))}
            </SheetContent>
        </Sheet>
    )
}