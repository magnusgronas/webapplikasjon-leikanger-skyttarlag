/**
 * One completed dugnad task shown on the member profile.
 */
export interface CompletedDugnadTask {
    name: string;
    completedAt: string;
}

/**
 * Local profile card data rendered on the profile page.
 */
export interface MemberCard {
    skytterId: string;
    name: string;
    club: string;
    klasse: string;
    klasseInne?: string;
    memberType: string;
    dob: string;
    address: string;
    completedDugnadCount: number;
    completedDugnadTasks: CompletedDugnadTask[];
    isAdmin: boolean;
}

type MemberCardFieldKey = Exclude<keyof MemberCard, "isAdmin" | "completedDugnadTasks">;

/**
 * Ordered member profile fields rendered in the summary card.
 */
export const CARD_FIELDS: { key: MemberCardFieldKey; label: string }[] = [
    { key: "skytterId", label: "Skytter-ID" },
    { key: "name", label: "Navn" },
    { key: "club", label: "Skytterlag" },
    { key: "klasse", label: "Klasse" },
    { key: "memberType", label: "Medlemstype" },
    { key: "dob", label: "Fødselsdato" },
    { key: "address", label: "Adresse" },
];
