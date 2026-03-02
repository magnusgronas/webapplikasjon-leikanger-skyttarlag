import type { MemberCard } from "@/app/profil/data";

type ProfileCardFieldKey = Exclude<keyof MemberCard, "isAdmin">;

const FIELD_MAP = new Map<string, ProfileCardFieldKey>([
    ["Skytter-ID:", "skytterId"],
    ["Skytterlag:", "club"],
    ["Klasse:", "klasse"],
    ["Medlemsskap:", "memberType"],
    ["Fødselsdato:", "dob"],
    ["Adresse:", "address"],
]);

export const parseMemberCard = (html: string): MemberCard | null => {
    const card: Partial<MemberCard> = {};
    const nameMatch = html.match(/membershipcardblock-name">\s*([^<]+)/);
    if (nameMatch?.[1]) {
        card.name = nameMatch[1].trim();
    }

    for (const [label, key] of FIELD_MAP) {
        const pattern = new RegExp(
            `<strong>\\s*${esc(label)}\\s*</strong>\\s*</td>\\s*<td[^>]*>\\s*([^<]+)`,
            "i",
        );
        const match = html.match(pattern);
        if (match?.[1]) {
            card[key] = match[1].trim();
        }
    }

    if (card.memberType) {
        card.memberType = card.memberType.replace(/^Medlem\s*/i, "").replace(/\.\s*$/, "");
    }

    card.isAdmin = false;

    if (!card.skytterId) return null;
    return card as MemberCard;
};

const esc = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
