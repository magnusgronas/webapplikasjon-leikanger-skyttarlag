"use client";

import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main"
import { LoggbokEntry, Reservation } from "@/lib/loggbok/helper_functions";
import { useEffect, useState } from "react";

interface LoggbokData {
    id: number;
    skytter_id: string;
    date: string;
    log: string;
}

export default function Page() {
    const [logs, setLogs] = useState<LoggbokEntry[]>([]);
    const [reservations, setReservations] = useState<Reservation[]>([]);

    useEffect(() => {
        fetch("/api/loggbok")
            .then(res => {
                if (!res.ok) throw new Error("Feil ved henting");
                return res.json();
            })
            .then(data => {
                setLogs(data.logs);
                setReservations(data.reservations);
            });
    }, []);

    return (
        <main className={cn("-m-4 flex min-h-[calc(100%+2rem)] h-full app-bg")}>
            <Sidebar loggbokArkiv={logs}/>
            <div className="h-full flex-1 p-4">
                <Main reservations={reservations}/>
            </div>

        </main>
    );
}