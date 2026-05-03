export interface CurrentActor {
    skytterId: string;
    name: string;
    gunClass: string;
    associationId: string;
}

/** Hidden fields extracted from the DFS registration page. */
export interface RegistrationPageData {
    eventId: string;
    arrType: string;
    organizerActorId: string;
    exerciseId: string;
    date: string;
    ovelseType: string;
    registrationClosed: boolean;
    closedReason: string | null;
    currentActor: CurrentActor;
    gunClassesRegular: GunClass[];
    gunClassesTerrain: GunClass[];
    exercises: ExerciseOption[];
    targetGroups: TargetGroupSummary[];
}

export interface GunClass {
    CompetenceId: string;
    CompetenceName: string;
}

export interface ExerciseOption {
    exerciseId: string;
    name: string;
    date: string;
    raw: string;
}

export interface TargetGroupSummary {
    groupId: number;
    name: string;
    timeLabel: string;
    statusText: string;
}

/** Extracts the value attribute from a hidden input by its id. Handles both single and double quoted values. */
const getHiddenValue = (html: string, id: string): string => {
    const idx = html.indexOf(`id="${id}"`);
    if (idx === -1) return "";

    const tagStart = html.lastIndexOf("<input", idx);
    const tagEnd = html.indexOf(">", idx);
    if (tagStart === -1 || tagEnd === -1) return "";

    const tag = html.slice(tagStart, tagEnd + 1);
    const valMatch = /value=(?:"([^"]*)"|'([^']*)')/.exec(tag);
    return valMatch?.[1] ?? valMatch?.[2] ?? "";
};

const decodeHtmlEntities = (str: string): string =>
    str
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");

const GUN_CLASS_PATTERNS = {
    Regular: /id="[^"]*GunClassesRegular"[^>]*value="([^"]*)"/i,
    Terrain: /id="[^"]*GunClassesTerrain"[^>]*value="([^"]*)"/i,
} as const;

const parseGunClasses = (html: string, kind: "Regular" | "Terrain"): GunClass[] => {
    const match = GUN_CLASS_PATTERNS[kind].exec(html);
    if (!match?.[1]) return [];

    try {
        return JSON.parse(decodeHtmlEntities(match[1])) as GunClass[];
    } catch {
        return [];
    }
};

const parseExerciseOptions = (html: string): ExerciseOption[] => {
    const selectPattern = /<select[^>]*Exercises[^>]*>([\s\S]*?)<\/select>/i;
    const selectMatch = selectPattern.exec(html);
    if (!selectMatch?.[1]) return [];

    const options: ExerciseOption[] = [];
    const optPattern = /<option[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/gi;
    let m: RegExpExecArray | null;

    while ((m = optPattern.exec(selectMatch[1])) !== null) {
        const raw = m[1];
        const label = m[2].trim();
        const parts = raw.split(";");
        if (parts.length >= 3) {
            options.push({
                exerciseId: parts[0],
                name: decodeHtmlEntities(label || parts[1]),
                date: parts[2],
                raw,
            });
        }
    }

    return options;
};

/** Extracts target groups from DFS registration HTML using a two-pass approach: first collects lag IDs and names, then matches them to header rows with time/status. */
const parseTargetGroups = (html: string): TargetGroupSummary[] => {
    const groups: TargetGroupSummary[] = [];

    const groupRowPattern = /data-lag-id="(\d+)"[^>]*data-lag-name="([^"]*)"/g;
    const groupMap = new Map<string, string>();
    let gm: RegExpExecArray | null;
    while ((gm = groupRowPattern.exec(html)) !== null) {
        if (!groupMap.has(gm[1])) groupMap.set(gm[1], gm[2]);
    }

    const headerPattern = /<th>([^<]*)<span[^>]*>(\([^)]*\))<\/span><\/th>/g;
    const linkPattern = /data-lag-id="(\d+)"/;
    const sections = html.split(/<tr[^>]*class="[^"]*header/);

    for (const section of sections.slice(1)) {
        const thMatch = headerPattern.exec(section);
        headerPattern.lastIndex = 0;
        const lagMatch = linkPattern.exec(section);
        if (!thMatch || !lagMatch) continue;

        const lagId = lagMatch[1];
        const lagName = groupMap.get(lagId) ?? "";

        groups.push({
            groupId: Number(lagId),
            name: lagName,
            timeLabel: thMatch[1].trim(),
            statusText: thMatch[2].replace(/[()]/g, "").trim(),
        });
    }

    return groups;
};

/**
 * Parses the DFS event registration page HTML.
 *
 * @param html Raw HTML from the DFS registration page.
 * @returns Extracted page data with hidden fields, exercises, and target groups.
 */
const isRegistrationClosed = (html: string): boolean => !html.includes("hiddenEventId");

const extractClosedReason = (html: string): string | null => {
    const start = html.search(/class="error"/i);
    if (start === -1) return null;

    const openTag = html.indexOf(">", start);
    if (openTag === -1) return null;

    const closeTag = html.indexOf("</", openTag);
    if (closeTag === -1) return null;

    const inner = html.slice(openTag + 1, closeTag);
    let text = "";
    let inTag = false;
    for (const ch of inner) {
        if (ch === "<") inTag = true;
        else if (ch === ">") inTag = false;
        else if (!inTag) text += ch;
    }
    const trimmed = text.replace(/\s+/g, " ").trim();
    return trimmed || null;
};

/** Extracts the logged-in actor from hiddenCurrentActor (CSV: SkytterId,Name,Class,,,Gender,,Email,Phone,AssociationId). */
const parseCurrentActor = (html: string): CurrentActor => {
    const val = getHiddenValue(html, "hiddenCurrentActor");
    const parts = val.split(",");
    return {
        skytterId: parts[0] ?? "",
        name: parts[1] ?? "",
        gunClass: parts[2] ?? "",
        associationId: parts[9] ?? "",
    };
};

export const parseRegistrationPage = (html: string): RegistrationPageData => {
    const closed = isRegistrationClosed(html);
    return {
        eventId: getHiddenValue(html, "hiddenEventId"),
        arrType: getHiddenValue(html, "hiddenArrType"),
        organizerActorId: getHiddenValue(html, "hiddenOrganizerActorId"),
        exerciseId: getHiddenValue(html, "hiddenExerciseId"),
        date: getHiddenValue(html, "hiddenDate"),
        ovelseType: getHiddenValue(html, "hiddenOvelseType"),
        registrationClosed: closed,
        closedReason: closed ? extractClosedReason(html) : null,
        currentActor: parseCurrentActor(html),
        gunClassesRegular: parseGunClasses(html, "Regular"),
        gunClassesTerrain: parseGunClasses(html, "Terrain"),
        exercises: parseExerciseOptions(html),
        targetGroups: parseTargetGroups(html),
    };
};
