import { type TaskRow } from "@/app/dugnad/data";
import { cn } from "@/lib/utils/tw";

export const RegisteredMembers = ({
    meId,
    meName,
    row,
}: {
    meId: string;
    meName: string;
    row: TaskRow;
}) => {
    if (row.members.length === 0) {
        return <span className="text-sm text-t-text-muted">Ingen p&aring;meldte</span>;
    }

    return row.members.map((m, i) => (
        <span
            key={m.id}
            className={cn(
                "leading-5",
                i > 0 && "ml-2 border-l border-t-border-separator pl-2",
                m.id === meId && "font-medium text-t-text-emphasis",
            )}
        >
            {m.id === meId ? meName : m.name}
        </span>
    ));
};
