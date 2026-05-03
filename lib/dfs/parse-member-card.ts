import type { MemberCard } from "@/app/profil/data";

type ProfileCardFieldKey =
    | "skytterId"
    | "club"
    | "klasse"
    | "klasseInne"
    | "memberType"
    | "dob"
    | "address";

const FIELD_PATTERNS: Array<[ProfileCardFieldKey, RegExp]> = [
    ["skytterId", /<strong>\s*Skytter-ID:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["club", /<strong>\s*Skytterlag:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["klasse", /<strong>\s*Klasse:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["klasseInne", /<strong>\s*Klasse inne:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["memberType", /<strong>\s*Medlemsskap:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["dob", /<strong>\s*Fødselsdato:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
    ["address", /<strong>\s*Adresse:\s*<\/strong>\s*<\/td>\s*<td[^>]*>\s*([^<]+)/i],
];

/**
 * Parses the DFS membership card HTML into the local member-card shape.
 *
 * @param html HTML from the DFS medlemskort page.
 * @returns Parsed member card, or `null` if the required member id is missing.
 */
export const parseMemberCard = (html: string): MemberCard | null => {
    const card: Partial<MemberCard> = {
        completedDugnadCount: 0,
        completedDugnadTasks: [],
        isAdmin: false,
    };
    const nameMatch = html.match(/membershipcardblock-name">\s*([^<]+)/);
    if (nameMatch?.[1]) {
        card.name = nameMatch[1].trim();
    }

    for (const [key, pattern] of FIELD_PATTERNS) {
        const match = html.match(pattern);
        if (match?.[1]) {
            card[key] = match[1].trim();
        }
    }

    if (card.memberType) {
        card.memberType = card.memberType.replace(/^Medlem\s*/i, "").replace(/\.\s*$/, "");
    }

    if (!card.skytterId) return null;
    return card as MemberCard;
};
