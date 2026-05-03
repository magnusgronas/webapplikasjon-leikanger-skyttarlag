import { buildAuthenticatedJson } from "@/lib/auth/route-session";
import { type CalendarFilter, extractCalendarFilters } from "@/lib/dfs/parse-calendar";
import { fetchDfsJson } from "@/lib/dfs/route-calendar";

const todayStr = () => new Date().toISOString().slice(0, 10);
const yearLaterStr = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
};

const cleanName = (name: string) => name.replace(/^[\s-]+/, "").trim();

const sortFilterOptions = (filters: CalendarFilter[]): CalendarFilter[] =>
    filters.map((f) => {
        if (f.name !== "gunRegionId") {
            return {
                ...f,
                options: [...f.options]
                    .map((o) => ({ ...o, name: cleanName(o.name) }))
                    .sort((a, b) => a.name.localeCompare(b.name, "nb")),
            };
        }

        const groups: CalendarFilter["options"][] = [];
        let current: CalendarFilter["options"] = [];
        for (const opt of f.options) {
            if (opt.type === "district") {
                if (current.length) groups.push(current);
                current = [opt];
            } else {
                current.push(opt);
            }
        }
        if (current.length) groups.push(current);

        const sorted = groups.flatMap((g) => {
            const [district, ...teams] = g;
            teams.sort((a, b) => a.name.localeCompare(b.name, "nb"));
            return district?.type === "district" ? [district, ...teams] : teams;
        });

        return { ...f, options: sorted };
    });

/**
 * GET /api/events/filters — returns Samlag, Stevnetype, and Skytterlag filter
 * options from DFS. Fetched live (no cache).
 */
export const GET = async (req: Request) => {
    const params = new URLSearchParams({
        tab: "all",
        dateFrom: todayStr(),
        dateTo: yearLaterStr(),
    });

    const fetched = await fetchDfsJson(req, `/api/calendar?${params}`);
    if (!fetched.ok) return fetched.response;

    return buildAuthenticatedJson(req, fetched.apply, {
        filters: sortFilterOptions(extractCalendarFilters(fetched.body)),
    });
};
