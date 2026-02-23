export interface MemberCard {
    skytterId: string;
    name: string;
    club: string;
    klasse: string;
    memberType: string;
    dob: string;
    address: string;
}

export const CARD_FIELDS: { key: keyof MemberCard; label: string }[] = [
    { key: "skytterId", label: "Skytter-ID" },
    { key: "name", label: "Navn" },
    { key: "club", label: "Skytterlag" },
    { key: "klasse", label: "Klasse" },
    { key: "memberType", label: "Medlemstype" },
    { key: "dob", label: "Fødselsdato" },
    { key: "address", label: "Adresse" },
];