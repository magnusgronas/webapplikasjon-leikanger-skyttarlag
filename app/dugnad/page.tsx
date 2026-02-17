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

const id = () => crypto.randomUUID();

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
        id: id(),
        name: "Arne",
        activityIds: ["act_sno", "act_kiosk"],
        load: 3,
    },
    {
        id: id(),
        name: "Per",
        activityIds: ["act_sno", "act_bake", "act_vaske"],
        load: 7,
    },
    {
        id: id(),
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
    const tableRow = getTableData();
    return (
        <>
            <div className="flex flex-col">
                <h1 className="text-4xl pb-4">Dugnad</h1>
                <p>
                    Her kan du se en oversikt over dugnadsarbeid, hvem som er tilgjengelig og hvem
                    som kan gjøre hva
                </p>
            </div>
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
                    {tableRow.map((row) => (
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
                    ))}
                </tbody>
            </table>
        </>
    );
}
