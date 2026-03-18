import { describe, it, expect } from "vitest";
import { parseMemberCard } from "@/lib/dfs/parse-member-card";

const buildHtml = (fields: Record<string, string> = {}) => {
    const {
        name = "Ola Nordmann",
        skytterId = "1234567",
        club = "Testlaget",
        klasse = "V55",
        memberType = "Medlem skyttere.",
        dob = "01.01.1990",
        address = "Storgata 1, 0001 OSLO",
    } = fields;

    return `
        <div class="membershipcardblock-name">${name}</div>
        <td class="cell cell--left"><strong>Skytter-ID:</strong></td>
        <td class="cell">${skytterId}</td>
        <td class="cell cell--left"><strong>Skytterlag:</strong></td>
        <td class="cell">${club}</td>
        <td class="cell cell--left"><strong>Klasse:</strong></td>
        <td class="cell">${klasse}</td>
        <td class="cell cell--left"><strong>Medlemsskap:</strong></td>
        <td class="cell">${memberType}</td>
        <td class="cell cell--left"><strong>Fødselsdato:</strong></td>
        <td class="cell">${dob}</td>
        <td class="cell cell--left"><strong>Adresse:</strong></td>
        <td class="cell">${address}</td>
    `;
};

describe("parseMemberCard", () => {
    it("parses full HTML with correct defaults", () => {
        const card = parseMemberCard(buildHtml());

        expect(card).toEqual({
            name: "Ola Nordmann",
            skytterId: "1234567",
            club: "Testlaget",
            klasse: "V55",
            memberType: "skyttere",
            dob: "01.01.1990",
            address: "Storgata 1, 0001 OSLO",
            completedDugnadCount: 0,
            completedDugnadTasks: [],
            isAdmin: false,
        });
    });

    it("returns null when skytterId is missing", () => {
        const html = `<div class="membershipcardblock-name">Ola Nordmann</div>`;
        expect(parseMemberCard(html)).toBeNull();
    });

    it("strips Medlem prefix and trailing dot from memberType", () => {
        const card = parseMemberCard(buildHtml({ memberType: "Medlem jegere." }));
        expect(card?.memberType).toBe("jegere");
    });
});
