import { type Task } from "@/app/dugnad/data";

interface InlineAdminActionsProps {
    task: Task;
    isRegistered: boolean;
    isAdmin: boolean;
    pending: boolean;
    className?: string;
    btnClass?: string;
    onToggle: (taskId: string) => void;
    onAdminEdit?: (task: Task) => void;
    onAdminDelete?: (task: Task) => void | Promise<unknown>;
    onAdminToggleComplete?: (task: Task) => void | Promise<unknown>;
}

const BTN_BASE =
    "rounded-md border bg-t-glass-field-inner text-xs transition-colors disabled:opacity-70";

export const InlineAdminActions = ({
    task,
    isRegistered,
    isAdmin,
    pending,
    className = "",
    btnClass = "",
    onToggle,
    onAdminEdit,
    onAdminDelete,
    onAdminToggleComplete,
}: InlineAdminActionsProps) => (
    <div className={className} onClick={(e) => e.stopPropagation()}>
        {isRegistered && !task.isCompleted && (
            <button
                type="button"
                onClick={() => onToggle(task.id)}
                className={`${BTN_BASE} border-t-glass-border font-medium text-t-text-secondary hover:border-t-border ${btnClass}`}
            >
                Meld av
            </button>
        )}
        {isAdmin && onAdminToggleComplete && (
            <button
                type="button"
                disabled={pending}
                onClick={() => void onAdminToggleComplete(task)}
                className={`${BTN_BASE} border-t-glass-border font-medium text-t-text-secondary hover:border-t-border ${btnClass}`}
            >
                {task.isCompleted ? "Gjen\u00e5pne" : "Utf\u00f8rt"}
            </button>
        )}
        {isAdmin && onAdminEdit && (
            <button
                type="button"
                disabled={pending}
                onClick={() => onAdminEdit(task)}
                className={`${BTN_BASE} border-t-glass-border font-medium text-t-text-secondary hover:border-t-border ${btnClass}`}
            >
                Rediger
            </button>
        )}
        {isAdmin && onAdminDelete && (
            <button
                type="button"
                disabled={pending}
                onClick={() => void onAdminDelete(task)}
                className={`${BTN_BASE} border-t-error/15 font-medium text-t-error hover:border-t-error/30 hover:bg-[#fcf1ef] ${btnClass}`}
            >
                Slett
            </button>
        )}
    </div>
);
