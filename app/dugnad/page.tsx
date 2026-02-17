// interface Activity {
//     id: string;
//     name: string;
// }
//
// interface Person {
//     id: string;
//     name: string;
//     activityIds: Activity["id"][];
//     load: number;
// }
//
// const id = () => crypto.randomUUID();

// const activities: Activity[] = [
//     { id: "act_bake", name: "Bake" },
//     { id: "act_kiosk", name: "Kiosk" },
//     { id: "act_parkvakt", name: "Parkeringsvakt" },
//     { id: "act_rydde", name: "Rydde" },
//     { id: "act_sno", name: "Måke snø" },
//     { id: "act_vakt", name: "Vakt" },
//     { id: "act_vaske", name: "Vaske" },
// ];
//
// const mockData: Person[] = [
//     {
//         id: id(),
//         name: "Arne",
//         activityIds: ["act_kiosk", "act_rydde", "act_sno"],
//         load: 7,
//     },
//     {
//         id: id(),
//         name: "Per",
//         activityIds: ["act_vakt", "act_parkvakt", "act_bake"],
//         load: 3,
//     },
//     {
//         id: id(),
//         name: "Pernille",
//         activityIds: ["act_kiosk", "act_rydde", "act_vakt"],
//         load: 13,
//     },
// ];

export default function Page() {
    return (
        <>
            <div className="flex flex-col">
                <h1 className="text-4xl pb-4">Dugnad</h1>
                <p>
                    Her kan du se en oversikt over dugnadsarbeid, hvem som er tilgjengelig og hvem
                    som kan gjøre hva
                </p>
            </div>
        </>
    );
}
