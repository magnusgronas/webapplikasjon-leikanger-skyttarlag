export interface CompletedDugnadTask {
    name: string;
    deadline: string;
}

export interface MemberCard {
    skytterId: string;
    name: string;
    club: string;
    klasse: string;
    memberType: string;
    dob: string;
    address: string;
    completedDugnadCount: number;
    completedDugnadTasks: CompletedDugnadTask[];
    isAdmin: boolean;
}

type MemberCardFieldKey = Exclude<keyof MemberCard, "isAdmin" | "completedDugnadTasks">;

export const CARD_FIELDS: { key: MemberCardFieldKey; label: string }[] = [
    { key: "skytterId", label: "Skytter-ID" },
    { key: "name", label: "Navn" },
    { key: "club", label: "Skytterlag" },
    { key: "klasse", label: "Klasse" },
    { key: "memberType", label: "Medlemstype" },
    { key: "completedDugnadCount", label: "Utført dugnad" },
    { key: "dob", label: "Fødselsdato" },
    { key: "address", label: "Adresse" },
];
