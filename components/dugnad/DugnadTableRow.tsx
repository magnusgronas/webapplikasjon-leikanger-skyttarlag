import { type MouseEvent } from "react";
import {
    type RegistrationLevel,
    type Task,
    type TaskRow,
    getRegistrationLevel,
} from "@/app/dugnad/data";
import { cn } from "@/lib/utils/tw";

const REG_UI: Record<RegistrationLevel, { chip: string; label: string }> = {
    missing: {
        chip: "bg-t-status-missing text-t-status-missing-fg",
        label: "Mangler folk",
    },
    few: {
        chip: "bg-t-status-few text-t-status-few-fg",
        label: "Trenger flere",
    },
    covered: {
        chip: "bg-t-status-covered text-t-status-covered-fg",
        label: "Full",
    },
};

const formatDeadline = (iso: string): string => {
    const date = new Date(iso + "T00:00:00");
    return date.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
};

const isPastDeadline = (iso: string): boolean => iso < new Date().toISOString().slice(0, 10);

const getStatus = (task: Task, regLevel: RegistrationLevel) => {
    if (task.isCompleted) {
        return {
            chip: "bg-t-status-completed text-t-status-completed-fg",
            label: "Utført",
        };
    }

    if (isPastDeadline(task.deadline)) {
        return {
            chip: "bg-t-status-expired text-t-status-expired-fg",
            label: "Utgått",
        };
    }

    return REG_UI[regLevel];
};

const getToggleLabel = (
    isPending: boolean,
    isCompleted: boolean,
    isExpired: boolean,
    isRegistered: boolean,
    isFull: boolean,
) => {
    if (isPending) return "Lagrer...";
    if (isCompleted) return "Utført";
    if (isExpired) return "Utgått";
    if (isRegistered) return "Påmeldt";
    if (isFull) return "Full";
    return "+";
};

const getToggleClasses = (disableSignup: boolean, isPending: boolean, isRegistered: boolean) => {
    if (disableSignup || isPending) {
        return "cursor-not-allowed border border-t-disabled-border bg-t-disabled text-t-disabled-fg";
    }

    if (isRegistered) {
        return "border border-t-secondary-border bg-t-secondary text-t-secondary-fg hover:bg-t-secondary-hover";
    }

    return "cursor-pointer border border-t-primary-hover bg-t-primary text-t-primary-fg hover:bg-t-primary-hover";
};

const RegisteredMembers = ({
    meId,
    meName,
    row,
}: {
    meId: string;
    meName: string;
    row: TaskRow;
}) => {
    if (row.members.length === 0) {
        return <span className="text-sm text-t-text-muted">Ingen påmeldte</span>;
    }

    return row.members.map((member, index) => (
        <span
            key={member.id}
            className={cn(
                "leading-5",
                index > 0 && "ml-2 border-l border-t-border-separator pl-2",
                member.id === meId && "font-medium text-t-text-emphasis",
            )}
        >
            {member.id === meId ? meName : member.name}
        </span>
    ));
};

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

interface DugnadTableRowProps {
    row: TaskRow;
    rowIndex: number;
    meId: string;
    meName: string;
    openId: string | null;
    loading: boolean;
    pendingTaskId: string | null;
    adminActionTaskId: string | null;
    isAdmin: boolean;
    toggleOpen: (taskId: string) => void;
    onToggle: (taskId: string) => void;
    openAdminMenu: (
        event: MouseEvent<HTMLButtonElement>,
        task: Task,
        isRegistered: boolean,
    ) => void;
}

export const DugnadTableRow = ({
    row,
    rowIndex,
    meId,
    meName,
    openId,
    loading,
    pendingTaskId,
    adminActionTaskId,
    isAdmin,
    toggleOpen,
    onToggle,
    openAdminMenu,
}: DugnadTableRowProps) => {
    const { task, registrationsCount, isRegistered } = row;
    const regLevel = getRegistrationLevel(registrationsCount, task.maxParticipants);
    const status = getStatus(task, regLevel);
    const isFull = regLevel === "covered";
    const isExpired = !task.isCompleted && isPastDeadline(task.deadline);
    const disableSignup = task.isCompleted || isExpired || (!isRegistered && isFull);
    const isOpen = openId === task.id;
    const isPending = pendingTaskId === task.id;
    const isAdminActionPending = adminActionTaskId === task.id;
    const showActionsButton = isAdmin || (isRegistered && !task.isCompleted);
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
                <p className={styles.workload}>{task.workload}t</p>
            </td>
            <td className="py-4 pl-3 pr-4 text-right">
                <div
                    className="flex items-center justify-end gap-2"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="flex w-[6.5rem] shrink-0 items-center justify-end gap-2">
                        <span className="inline-flex text-xs text-t-text-hint">
                            {isOpen ? "▾" : "▸"}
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
                    {showActionsButton && (
                        <button
                            type="button"
                            disabled={isAdminActionPending}
                            onClick={(event) => openAdminMenu(event, task, isRegistered)}
                            className="cursor-pointer rounded-lg border border-t-glass-inner-border bg-t-glass-field px-2.5 py-1.5 text-xs font-semibold text-t-text-tertiary transition-colors hover:border-t-border hover:bg-t-glass-field-inner hover:text-t-text disabled:cursor-not-allowed disabled:opacity-70"
                            aria-label={`Handlinger for ${task.name}`}
                        >
                            ...
                        </button>
                    )}
                </div>
            </td>
        </tr>
    );
};
