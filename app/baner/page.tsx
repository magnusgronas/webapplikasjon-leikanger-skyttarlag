"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Calendar } from "lucide-react";
import { useEffect, useState } from "react";

interface BaneData {
    id: number;
    navn: string;
    beskrivelse: string;
    ledig: boolean;
    nesteLedigeTime: string;
    calLink: string;
}

const mockData: BaneData[] = [
    {
        id: 1,
        navn: "Bane 1",
        beskrivelse: "15m inne",
        ledig: true,
        nesteLedigeTime: "ledig nå",
        calLink: "bane1",
    },
    {
        id: 2,
        navn: "Bane 2",
        beskrivelse: "15m inne",
        ledig: false,
        nesteLedigeTime: "idag kl. 12:00",
        calLink: "bane2",
    },
    {
        id: 3,
        navn: "Bane 3",
        beskrivelse: "25m ute",
        ledig: true,
        nesteLedigeTime: "ledig nå",
        calLink: "bane3",
    },
    {
        id: 4,
        navn: "Bane 4",
        beskrivelse: "50m ute",
        ledig: false,
        nesteLedigeTime: "imorgen kl. 10:00",
        calLink: "bane4",
    },
];

export default function Page() {
    const [baneLink, setBaneLink] = useState<string | null>(null)

    const ledigeBaner: BaneData[] = mockData.filter(bane => bane.ledig);
    const antallLedige: number = ledigeBaner.length

    return (
        <>
            <div className="max-w-6xl mx-auto p-6">
                <h1 className="text-2xl font-bold tracking-tight mb-2">Baneoversikt</h1>
                <p>Oversikt over de tilgjengelige banene</p>

                <div className="bg-muted rounded-xl p-6 my-8 border border-border flex flex-col md:flex-row items-start md:items-center gap-6">
                    <div>
                        <span className="text-2xl font-extrabold text-foreground">
                            {antallLedige} / {mockData.length}
                        </span>
                        <span className="text-muted-foreground font-medium ml-2">baner ledig nå</span>
                    </div>
                    {antallLedige > 0 && (
                        <div className="text-sm text-muted-foreground md:border-l md:border-foreground md:pl-6">
                            <span className="font-semibold block mb-1">Du kan booke:</span>
                            {ledigeBaner.map(bane => bane.navn).join(", ")}
                        </div>
                    )}
                </div>

                <div className="py-4">
                    {mockData.map((bane) => (
                        <Card key={bane.id} className="my-4">
                            <CardHeader>
                                <CardTitle>{bane.navn}</CardTitle>
                                <CardDescription>{bane.beskrivelse}</CardDescription>
                                <CardAction>
                                    <Button variant={"outline"}><Calendar data-icon="inline-start"/>Book bane</Button>
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                <p>
                                    <span
                                        className={
                                            bane.ledig ? "text-green-600" : "text-yellow-600"
                                        }
                                    >
                                        {bane.ledig ? "Ledig" : `Ledig ${bane.nesteLedigeTime}`}
                                    </span>
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </>
    );
}
