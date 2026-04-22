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

interface LoggbokSheetProps {
    reservations: Reservation[];
    onClose: () => void;
    trigger: ReactNode;
}

export default function LoggbokSheet({ reservations, onClose, trigger}: LoggbokSheetProps) {
    const [selected, setSelected] = useState<Reservation | null>(null)
    const [log, setLog] = useState("")

    const handleSave = async () => {
        if (!selected) return;

        await fetch("/api/loggbok", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reservation: selected }),
        });

        setSelected(null);
        setLog("");
        onClose();
    };

    return (
        <Sheet onOpenChange={(open) => { if (!open) onClose() }}>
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
                    <button key={r.id} onClick={() => setSelected(r)}>
                        {r.reservation_date} - Lane {r.lane_id}
                    </button>
                ))}

                {/*Sets textarea to show the new empty log*/}
                {selected && (
                    <textarea value={log} onChange={e => setLog(e.target.value)} />
                )}

                {selected && log && (
                    <Button onClick={handleSave}>
                        Lagre
                    </Button>
                )}
            </SheetContent>
        </Sheet>
    )
}