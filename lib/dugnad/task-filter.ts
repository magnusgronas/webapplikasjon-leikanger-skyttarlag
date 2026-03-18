/**
 * Admin-visible dugnad task list filters.
 */
export type AdminTaskFilter = "active" | "archived" | "all";

const osloDateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Oslo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

const getLocalDateKey = (date: Date): string => {
    const parts = osloDateFormatter.formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (!year || !month || !day) {
        throw new Error("Failed to format Oslo date key");
    }

    return `${year}-${month}-${day}`;
};

/**
 * Returns whether a task belongs in the archive based on completion or Oslo-local deadline.
 *
 * @param isCompleted Whether the task is marked as completed.
 * @param deadline ISO `YYYY-MM-DD` deadline string.
 * @returns `true` when the task should be treated as archived.
 */
export const isTaskArchived = (isCompleted: boolean, deadline: string): boolean =>
    isCompleted || deadline < getLocalDateKey(new Date());

/**
 * Returns whether one task should be visible for the current admin/member filter.
 *
 * @param isAdmin Whether the current member is an admin.
 * @param filter Selected admin task filter.
 * @param isCompleted Whether the task is marked as completed.
 * @param deadline ISO `YYYY-MM-DD` deadline string.
 * @returns `true` when the task matches the current filter.
 */
export const matchesTaskFilter = (
    isAdmin: boolean,
    filter: AdminTaskFilter,
    isCompleted: boolean,
    deadline: string,
): boolean => {
    const archived = isTaskArchived(isCompleted, deadline);
    if (!isAdmin) return !archived;
    if (filter === "all") return true;
    return filter === "archived" ? archived : !archived;
};
