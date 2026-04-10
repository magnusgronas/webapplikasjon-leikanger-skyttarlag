import { type TaskRow } from "@/app/dugnad/data";
import {
    type AdminActions,
    deriveRowState,
    formatDeadline,
    getToggleClasses,
    getToggleLabel,
    formatTaskEffort,
} from "@/components/dugnad/dugnad-helpers";
import { InlineAdminActions } from "@/components/dugnad/InlineAdminActions";
import { RegisteredMembers } from "@/components/dugnad/RegisteredMembers";
import { cn } from "@/lib/utils/tw";

interface CardProps extends AdminActions {
    row: TaskRow;
    meId: string;
    meName: string;
    isOpen: boolean;
    showActions: boolean;
    pendingTaskId: string | null;
    adminActionTaskId: string | null;
    onToggleOpen: () => void;
}

export const DugnadTaskCard = ({
    row,
    meId,
    meName,
    isOpen,
    showActions,
    isAdmin,
    pendingTaskId,
    adminActionTaskId,
    onToggleOpen,
    onToggle,
    onToggleActions,
    onAdminEdit,
    onAdminDelete,
    onAdminToggleComplete,
}: CardProps) => {
    const { task, registrationsCount, isRegistered, status, isFull, isExpired, disableSignup } =
        deriveRowState(row);
    const isPending = pendingTaskId === task.id;
    const isAdminPending = adminActionTaskId === task.id;
    const showActionsBtn = isAdmin || (isRegistered && !task.isCompleted);

    return (
        <div
            onClick={onToggleOpen}
            className={cn(
                "cursor-pointer rounded-lg border border-t-glass-border bg-t-glass-table backdrop-blur-md shadow-[0_2px_8px_var(--t-glass-table-shadow)] transition-colors",
                isOpen && "border-t-border-focus",
                task.isCompleted && "bg-t-row-completed",
                isExpired && "bg-t-row-expired",
            )}
        >
            <div className="p-3">
                <div className="flex items-center gap-2">
                    <span
                        className={cn(
                            "text-sm tabular-nums text-t-text-tertiary",
                            (task.isCompleted || isExpired) && "text-t-archived-text",
                        )}
                    >
                        {formatDeadline(task.deadline)}
                    </span>
                    <span
                        className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                            status.chip,
                        )}
                    >
                        {status.label}
                    </span>
                    <span
                        className={cn(
                            "ml-auto text-sm text-t-text-tertiary",
                            (task.isCompleted || isExpired) && "text-t-archived-text",
                        )}
                    >
                        <span className="font-medium text-t-text">{formatTaskEffort(task)}</span>
                    </span>
                </div>

                <p
                    className={cn(
                        "mt-1.5 font-medium text-t-text",
                        task.isCompleted && "text-t-archived-title",
                        isExpired && "text-t-archived-title",
                    )}
                >
                    {task.name}
                </p>
                <p
                    className={cn(
                        "mt-0.5 line-clamp-2 text-sm text-t-archived-description",
                        (task.isCompleted || isExpired) && "text-t-archived-text",
                    )}
                >
                    {task.description}
                </p>

                <div
                    className="mt-2.5 flex items-center justify-between"
                    onClick={(e) => e.stopPropagation()}
                >
                    <span
                        className={cn(
                            "text-xs",
                            registrationsCount > 0 ? "text-t-text-tertiary" : "text-t-text-muted",
                        )}
                    >
                        {registrationsCount}/{task.maxParticipants} p&aring;meldte
                    </span>
                    <div className="flex items-center gap-1.5">
                        {showActionsBtn && (
                            <button
                                type="button"
                                disabled={isAdminPending}
                                onClick={onToggleActions}
                                className={cn(
                                    "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                                    showActions
                                        ? "border-t-border-focus bg-t-glass-field-inner text-t-text"
                                        : "border-t-glass-inner-border bg-t-glass-field text-t-text-tertiary hover:border-t-border hover:text-t-text",
                                    "disabled:cursor-not-allowed disabled:opacity-70",
                                )}
                                aria-label={`Handlinger for ${task.name}`}
                            >
                                ...
                            </button>
                        )}
                        <button
                            onClick={() => onToggle(task.id)}
                            disabled={disableSignup || isPending}
                            aria-busy={isPending}
                            className={cn(
                                "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                                getToggleClasses(disableSignup, isPending, isRegistered),
                            )}
                        >
                            {getToggleLabel(
                                isPending,
                                task.isCompleted,
                                isExpired,
                                isRegistered,
                                isFull,
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {showActions && (
                <InlineAdminActions
                    task={task}
                    isRegistered={isRegistered}
                    isAdmin={isAdmin}
                    pending={isAdminPending}
                    className="flex items-center gap-1.5 border-t border-t-glass-divider bg-t-glass-thead/40 px-3 py-2"
                    btnClass="flex-1 py-1.5 font-semibold"
                    onToggle={onToggle}
                    onAdminEdit={onAdminEdit}
                    onAdminDelete={onAdminDelete}
                    onAdminToggleComplete={onAdminToggleComplete}
                />
            )}

            {isOpen && (
                <div className="border-t border-t-glass-divider bg-t-glass-thead/30 px-3 py-2.5">
                    <p className="text-[11px] font-medium text-t-label-header">
                        P&aring;meldte medlemmer
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center text-sm text-t-text-tertiary">
                        <RegisteredMembers meId={meId} meName={meName} row={row} />
                    </div>
                </div>
            )}
        </div>
    );
};
