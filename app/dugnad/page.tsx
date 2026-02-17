"use client";

import { useState } from "react";

interface Activity {
    id: string;
    name: string;
}

interface Person {
    id: string;
    name: string;
    activityIds: Activity["id"][];
    load: number;
}

const ACTIVITIES: Activity[] = [
    { id: "act_sno", name: "Måke snø" },
    { id: "act_kiosk", name: "Kiosk" },
    { id: "act_vakt", name: "Vakt" },
    { id: "act_bake", name: "Bake" },
    { id: "act_parkvakt", name: "Parkeringsvakt" },
    { id: "act_rydde", name: "Rydde" },
    { id: "act_vaske", name: "Vaske" },
];

const PEOPLE: Person[] = [
    {
        id: "p1",
        name: "Arne",
        activityIds: ["act_sno", "act_kiosk"],
        load: 3,
    },
    {
        id: "p2",
        name: "Per",
        activityIds: ["act_sno", "act_bake", "act_vaske"],
        load: 7,
    },
    {
        id: "p3",
        name: "Pernille",
        activityIds: ["act_kiosk", "act_vakt", "act_rydde"],
        load: 13,
    },
];

interface TableRow {
    activityName: string;
    people: Person[];
}

const getTableData = (): TableRow[] => {
    return ACTIVITIES.map((activity) => {
        const people = PEOPLE.filter((p) => p.activityIds.includes(activity.id));

        return {
            activityName: activity.name,
            people: people,
        };
    });
};

export default function Page() {
    const [query, setQuery] = useState("");

    const tableRows = getTableData();

    const filteredRows = tableRows.filter((row) => {
        const q = query.toLowerCase();

        const activityMatch = row.activityName.toLowerCase().includes(q);

        const personMatch = row.people.some((p) => p.name.toLowerCase().includes(q));

        return activityMatch || personMatch;
    });

    return (
        <>
            <div className="flex flex-col">
                <h1 className="text-4xl pb-4">Dugnad</h1>
                <p>
                    Her kan du se en oversikt over dugnadsarbeid, hvem som er tilgjengelig og hvem
                    som kan gjøre hva
                </p>
            </div>
            <input
                type="text"
                placeholder="Søk etter aktivitet eller person..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="border rounded-md mt-6 px-2 py-1 bg-neutral-800 w-75"
            />
            <table className="w-full text-left">
                <thead>
                    <tr className="border-b-2 border-nav-bg">
                        <th className="py-3 font-semibold">Aktivitet</th>
                        <th className="py-3 font-semibold">
                            Tilgjengelige personer (Arbeidsmengde)
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {filteredRows.length > 0 ? (
                        filteredRows.map((row) => (
                            <tr key={row.activityName} className="border-b border-neutral-800">
                                <td className="py-3">{row.activityName}</td>
                                <td className="py-3">
                                    <div>
                                        {row.people.map((p) => (
                                            <span key={p.id} className="pr-2 rounded">
                                                {p.name} ({p.load})
                                            </span>
                                        ))}
                                    </div>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr className="py-4 text-center">Ingen treff funnet.</tr>
                    )}
                </tbody>
            </table>
        </>
    );
}
