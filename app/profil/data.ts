export interface MemberCard {
    skytterId: string;
    name: string;
    club: string;
    klasse: string;
    memberType: string;
    dob: string;
    address: string;
    isAdmin: boolean;
}

type MemberCardFieldKey = Exclude<keyof MemberCard, "isAdmin">;

export const CARD_FIELDS: { key: MemberCardFieldKey; label: string }[] = [
    { key: "skytterId", label: "Skytter-ID" },
    { key: "name", label: "Navn" },
    { key: "club", label: "Skytterlag" },
    { key: "klasse", label: "Klasse" },
    { key: "memberType", label: "Medlemstype" },
    { key: "dob", label: "Fødselsdato" },
    { key: "address", label: "Adresse" },
];
