import { describe, it, expect } from "vitest";
import { parseRegistrationPage } from "@/lib/dfs/parse-registration-page";

const buildHtml = (overrides: Record<string, string | null> = {}): string => {
    const defaults: Record<string, string | null> = {
        eventId: "1234",
        arrType: "BANE",
        organizerActorId: "555",
        exerciseId: "789",
        date: "2026-06-01",
        ovelseType: "BANE15",
        currentActor: "1234567,Ola Nordmann,V55,,,M,,ola@example.com,99887766,8888",
        gunClassesRegular: `[{&quot;CompetenceId&quot;:&quot;V55&quot;,&quot;CompetenceName&quot;:&quot;Veteran 55&quot;}]`,
        gunClassesTerrain: `[{&quot;CompetenceId&quot;:&quot;ASP&quot;,&quot;CompetenceName&quot;:&quot;Aspirant&quot;}]`,
        exerciseSelect: `<select id="Exercises" name="Exercises"><option value="789;BANE15;2026-06-01">15 skudd bane</option></select>`,
        targetGroups: `
            <tr class="header"><th>10:00<span class="status">(Åpen)</span></th></tr>
            <tr data-lag-id="42" data-lag-name="Lag 1"><a data-lag-id="42">link</a></tr>
            <tr class="header"><th>11:00<span class="status">(Full)</span></th></tr>
            <tr data-lag-id="43" data-lag-name="Lag 2"><a data-lag-id="43">link</a></tr>
        `,
    };

    const merged = { ...defaults, ...overrides };

    const hidden = (id: string, val: string | null) =>
        val === null ? "" : `<input type="hidden" id="${id}" value="${val}" />`;

    return `
        <html><body>
        ${hidden("hiddenEventId", merged.eventId)}
        ${hidden("hiddenArrType", merged.arrType)}
        ${hidden("hiddenOrganizerActorId", merged.organizerActorId)}
        ${hidden("hiddenExerciseId", merged.exerciseId)}
        ${hidden("hiddenDate", merged.date)}
        ${hidden("hiddenOvelseType", merged.ovelseType)}
        ${hidden("hiddenCurrentActor", merged.currentActor)}
        ${merged.gunClassesRegular === null ? "" : `<input type="hidden" id="GunClassesRegular" value="${merged.gunClassesRegular}" />`}
        ${merged.gunClassesTerrain === null ? "" : `<input type="hidden" id="GunClassesTerrain" value="${merged.gunClassesTerrain}" />`}
        ${merged.exerciseSelect ?? ""}
        ${merged.targetGroups ?? ""}
        </body></html>
    `;
};

describe("parseRegistrationPage", () => {
    it("parses a fully-populated registration page into the expected shape", () => {
        const data = parseRegistrationPage(buildHtml());

        expect(data).toEqual({
            eventId: "1234",
            arrType: "BANE",
            organizerActorId: "555",
            exerciseId: "789",
            date: "2026-06-01",
            ovelseType: "BANE15",
            registrationClosed: false,
            closedReason: null,
            currentActor: {
                skytterId: "1234567",
                name: "Ola Nordmann",
                gunClass: "V55",
                associationId: "8888",
            },
            gunClassesRegular: [{ CompetenceId: "V55", CompetenceName: "Veteran 55" }],
            gunClassesTerrain: [{ CompetenceId: "ASP", CompetenceName: "Aspirant" }],
            exercises: [
                {
                    exerciseId: "789",
                    name: "15 skudd bane",
                    date: "2026-06-01",
                    raw: "789;BANE15;2026-06-01",
                },
            ],
            targetGroups: [
                { groupId: 42, name: "Lag 1", timeLabel: "10:00", statusText: "Åpen" },
                { groupId: 43, name: "Lag 2", timeLabel: "11:00", statusText: "Full" },
            ],
        });
    });

    it("flags registration as closed and extracts the error message when hiddenEventId is missing", () => {
        const html = `<html><body><div class="error">Påmelding er stengt</div></body></html>`;
        const data = parseRegistrationPage(html);

        expect(data.registrationClosed).toBe(true);
        expect(data.closedReason).toBe("Påmelding er stengt");
    });

    it("returns null closedReason when the page is closed but exposes no error block", () => {
        const data = parseRegistrationPage(`<html><body><p>nothing here</p></body></html>`);

        expect(data.registrationClosed).toBe(true);
        expect(data.closedReason).toBeNull();
    });

    it("returns [] for the gun-class field when its JSON is malformed (does not throw)", () => {
        const data = parseRegistrationPage(buildHtml({ gunClassesRegular: "not-json" }));

        expect(data.gunClassesRegular).toEqual([]);
    });

    it("skips exercise options whose value lacks the required 3 semicolon parts", () => {
        const html = buildHtml({
            exerciseSelect: `<select id="Exercises"><option value="onlyOne">Bad</option><option value="789;BANE15;2026-06-01">Good</option></select>`,
        });
        const data = parseRegistrationPage(html);

        expect(data.exercises).toHaveLength(1);
        expect(data.exercises[0].exerciseId).toBe("789");
    });

    it("uses an empty name for a target group whose lag-id has no matching data-lag-name", () => {
        const html = buildHtml({
            targetGroups: `
                <tr class="header"><th>09:00<span>(Ledig)</span></th></tr>
                <tr><a data-lag-id="99">link</a></tr>
            `,
        });
        const data = parseRegistrationPage(html);

        expect(data.targetGroups).toEqual([
            { groupId: 99, name: "", timeLabel: "09:00", statusText: "Ledig" },
        ]);
    });
});
