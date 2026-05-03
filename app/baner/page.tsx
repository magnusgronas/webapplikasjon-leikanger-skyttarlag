"use client";

import BaneResultater from "@/components/baner/BaneResultater";
import BookingSheet from "@/components/baner/BookingSheet";
import { Input } from "@/components/ui/input";
import { Calendar } from "lucide-react";
import { useEffect, useState } from "react";

interface BaneData {
    id: number;
    name: string;
    description: string;
    distance: number;
    is_inside: boolean;
    num_targets: number;
}

export default function Page() {
    const [bane, setBane] = useState<BaneData | null>(null);
    const [filterDate, setFilterDate] = useState<string>(new Date().toISOString().split("T")[0]);

    const [lasterBaner, setLasterBaner] = useState<boolean>(true);
    const [baner, setBaner] = useState<BaneData[]>([]);

    // Hent banedata
    useEffect(() => {
        fetch("/api/baner")
            .then((res) => {
                if (!res.ok) throw new Error("Feil ved henting");
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) {
                    setBaner(data);
                }
            })
            .finally(() => setLasterBaner(false));
    }, []);

    return (
        <div className="-m-4 min-h-[calc(100%+2rem)] app-bg">
            <div className="max-w-5xl mx-auto p-8 md:p-10 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Reserver bane</h1>
                    <p className="text-muted-foreground">
                        Finn en ledig bane som passer ditt behov, og reserver tid. En reservasjon
                        varer i en time. <br />
                        Trenger du mer tid, kan du trykke på &quot;Reserver for 2
                        timer&quot;-knappen når du velger klokkeslett
                    </p>
                </div>
                {/* Dato */}
                <div className="bg-t-glass border border-t-glass-border rounded-md backdrop-blur-md p-4 md:p-5 mb-8 shadow-xs max-w-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <h2 className="text-sm font-semibold">Når vil du skyte?</h2>
                    </div>
                    <Input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="w-full bg-background cursor-pointer"
                        suppressHydrationWarning
                    />
                </div>
                {/* Resultater */}
                <BaneResultater
                    baner={baner}
                    filterDate={filterDate}
                    lasterBaner={lasterBaner}
                    setBane={setBane}
                />
                {/* Panel for å velge tid og skive */}
                <BookingSheet bane={bane} filterDate={filterDate} onClose={() => setBane(null)} />
            </div>
        </div>
    );
}
