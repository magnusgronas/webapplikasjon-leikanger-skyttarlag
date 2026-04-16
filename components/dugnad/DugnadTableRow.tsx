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

const getStateOverride = (isCompleted: boolean, isExpired: boolean) => {
    if (isExpired) return "text-t-row-expired-fg";
    if (isCompleted) return "text-t-archived-text";
    return false;
};

const getTitleOverride = (isCompleted: boolean, isExpired: boolean) => {
    if (isExpired) return "text-t-row-expired-fg";
    if (isCompleted) return "text-t-archived-title";
    return false;
};

const getRowStyles = (
    isCompleted: boolean,
    isExpired: boolean,
    isOpen: boolean,
    loading: boolean,
    regCount: number,
) => {
    const txt = getStateOverride(isCompleted, isExpired);
    const heading = getTitleOverride(isCompleted, isExpired);

    return {
        row: cn(
            "cursor-pointer border-t border-t-border align-top transition-[opacity,transform,background-color] duration-200",
            "hover:bg-t-glass-hover",
            isOpen && "bg-t-glass-active",
            !loading && "animate-[dugnad-row-in_220ms_ease-out_both]",
            isCompleted && "bg-t-row-completed hover:bg-t-row-completed text-t-row-completed-fg",
            isExpired && "bg-t-row-expired hover:bg-t-row-expired text-t-row-expired-fg",
        ),
        deadline: cn("text-sm text-t-text-tertiary", txt),
        title: cn("font-medium text-t-text", heading),
        description: cn("mt-0.5 text-sm text-t-archived-description", txt),
        count: cn(
            "text-xs",
            regCount > 0 ? "text-t-text-tertiary" : "text-t-text-muted",
            regCount > 0 && txt,
        ),
        members: cn("mt-1.5 flex flex-wrap items-center text-sm text-t-text-tertiary", txt),
        workload: cn("text-sm font-medium text-t-text", heading),
    };
};

interface DugnadTableRowProps extends AdminActions {
    row: TaskRow;
    rowIndex: number;
    meId: string;
    meName: string;
    openId: string | null;
    showActions: boolean;
    loading: boolean;
    pendingTaskId: string | null;
    adminActionTaskId: string | null;
    toggleOpen: (taskId: string) => void;
}

export const DugnadTableRow = ({
    row,
    rowIndex,
    meId,
    meName,
    openId,
    showActions,
    loading,
    pendingTaskId,
    adminActionTaskId,
    isAdmin,
    toggleOpen,
    onToggle,
    onToggleActions,
    onAdminEdit,
    onAdminDelete,
    onAdminToggleComplete,
}: DugnadTableRowProps) => {
    const { task, registrationsCount, isRegistered, status, isFull, isExpired, disableSignup } =
        deriveRowState(row);
    const isOpen = openId === task.id;
    const isPending = pendingTaskId === task.id;
    const isAdminPending = adminActionTaskId === task.id;
    const showActionsBtn = isAdmin || (isRegistered && !task.isCompleted);
    const styles = getRowStyles(task.isCompleted, isExpired, isOpen, loading, registrationsCount);

    return (
        <tr
            onClick={() => toggleOpen(task.id)}
            className={styles.row}
            style={{
                animationDelay: !loading ? `${Math.min(rowIndex, 8) * 20}ms` : "0ms",
            }}
        >
            <td className="py-4 pl-4 pr-3 align-top">
                <p className={styles.deadline}>{formatDeadline(task.deadline)}</p>
            </td>
            <td className="py-4 px-3">
                <p className={styles.title}>{task.name}</p>
                <p className={styles.description}>{task.description}</p>

                <div className="mt-2 md:hidden">
                    <div className="inline-flex flex-col items-start gap-1">
                        <span
                            className={cn(
                                "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                                status.chip,
                            )}
                        >
                            {status.label}
                        </span>
                        <p className={styles.count}>
                            {registrationsCount}/{task.maxParticipants}
                        </p>
                    </div>
                </div>

                {isOpen && (
                    <div className="mt-3 border-t border-t-glass-border pt-2.5">
                        <p className="text-[11px] font-medium text-t-label-header">
                            Påmeldte medlemmer
                        </p>
                        <div className={styles.members}>
                            <RegisteredMembers meId={meId} meName={meName} row={row} />
                        </div>
                    </div>
                )}
            </td>
            <td className="hidden py-4 px-3 text-center lg:table-cell">
                <div className="inline-flex flex-col items-center gap-1">
                    <span
                        className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                            status.chip,
                        )}
                    >
                        {status.label}
                    </span>
                    <p className={styles.count}>
                        {registrationsCount}/{task.maxParticipants}
                    </p>
                </div>
            </td>
            <td className="py-4 px-3 text-center">
                <p className={styles.workload}>{formatTaskEffort(task)}</p>
            </td>
            <td className="py-4 pl-3 pr-4 text-right">
                <div
                    className="flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex w-[6.5rem] shrink-0 items-center justify-end gap-2">
                        <span className="inline-flex text-xs text-t-text-hint">
                            {isOpen ? "\u25be" : "\u25b8"}
                        </span>
                        <button
                            onClick={() => onToggle(task.id)}
                            disabled={disableSignup || isPending}
                            aria-busy={isPending}
                            className={cn(
                                "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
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
                    {showActionsBtn && (
                        <button
                            type="button"
                            disabled={isAdminPending}
                            onClick={onToggleActions}
                            className={cn(
                                "cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70",
                                showActions
                                    ? "border-t-border-focus bg-t-glass-field-inner text-t-text"
                                    : "border-t-glass-inner-border bg-t-glass-field text-t-text-tertiary hover:border-t-border hover:bg-t-glass-field-inner hover:text-t-text",
                            )}
                            aria-label={`Handlinger for ${task.name}`}
                        >
                            ...
                        </button>
                    )}
                </div>
                {showActions && (
                    <InlineAdminActions
                        task={task}
                        isRegistered={isRegistered}
                        isAdmin={isAdmin}
                        pending={isAdminPending}
                        className="mt-2 flex items-center justify-end gap-1.5"
                        btnClass="px-2.5 py-1"
                        onToggle={onToggle}
                        onAdminEdit={onAdminEdit}
                        onAdminDelete={onAdminDelete}
                        onAdminToggleComplete={onAdminToggleComplete}
                    />
                )}
            </td>
        </tr>
    );
};
