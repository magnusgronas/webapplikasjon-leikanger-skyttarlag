export interface Act {
    id: string;
    name: string;
    description: string;
    day: string;
    from: string;
    to: string;
    date: string;
}

export interface Person {
    id: string;
    name: string;
}

export interface Row {
    act: Act;
    people: Person[];
    regCnt: number;
    isReg: boolean;
}

export type RegLevel = "missing" | "few" | "covered";

export const currUser: Person = { id: "p_me", name: "Deg" };

export const ACTS: Act[] = [
    {
        id: "act_sno",
        name: "Måke snø",
        description: "Brøyte og måke snø på anlegget",
        day: "19. feb",
        from: "07:00",
        to: "09:00",
        date: "2026-02-19",
    },
    {
        id: "act_kiosk",
        name: "Kiosk",
        description: "Bemanne kiosken under arrangement",
        day: "20. feb",
        from: "16:30",
        to: "19:00",
        date: "2026-02-20",
    },
    {
        id: "act_vakt",
        name: "Vakt",
        description: "Vaktansvar på anlegget",
        day: "21. feb",
        from: "18:00",
        to: "21:00",
        date: "2026-02-21",
    },
    {
        id: "act_bake",
        name: "Bake",
        description: "Bake til arrangement og sal",
        day: "22. feb",
        from: "12:00",
        to: "15:00",
        date: "2026-02-22",
    },
    {
        id: "act_parkvakt",
        name: "Parkeringsvakt",
        description: "Dirigere parkering",
        day: "23. feb",
        from: "09:00",
        to: "12:30",
        date: "2026-02-23",
    },
    {
        id: "act_rydde",
        name: "Rydde",
        description: "Rydde anlegget etter bruk",
        day: "24. feb",
        from: "17:00",
        to: "19:00",
        date: "2026-02-24",
    },
    {
        id: "act_vaske",
        name: "Vaske",
        description: "Vaske lokale og fellesareal",
        day: "25. feb",
        from: "18:30",
        to: "20:30",
        date: "2026-02-25",
    },
];

export const PEOPLE: Person[] = [
    { id: "p1", name: "Arne Solheim" },
    { id: "p2", name: "Per Nygard" },
    { id: "p3", name: "Pernille Hovland" },
];

export const INIT_REGS = new Map<string, string[]>([
    ["act_sno", ["p1", "p2"]],
    ["act_kiosk", ["p1", "p3"]],
    ["act_vakt", ["p3"]],
    ["act_bake", ["p2"]],
    ["act_parkvakt", []],
    ["act_rydde", ["p3"]],
    ["act_vaske", ["p2"]],
]);

export const PERSON_BY_ID = new Map<string, Person>([
    ...PEOPLE.map((p) => [p.id, p] as const),
    [currUser.id, currUser],
]);

export const getRegLevel = (count: number): RegLevel => {
    if (count === 0) return "missing";
    if (count === 1) return "few";
    return "covered";
};

export const isPerson = (person: Person | undefined): person is Person => person !== undefined;
