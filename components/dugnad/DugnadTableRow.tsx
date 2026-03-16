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
        chip: "bg-[#efe9e8] text-[#766462]",
        label: "Mangler folk",
    },
    few: {
        chip: "bg-[#f0eee8] text-[#6f6857]",
        label: "Trenger flere",
    },
    covered: {
        chip: "bg-[#e8eeec] text-[#5f6973]",
        label: "Full",
    },
};

const formatDeadline = (iso: string): string => {
    const date = new Date(iso + "T00:00:00");
    return date.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
};

const getStatus = (task: Task, regLevel: RegistrationLevel) => {
    if (task.isCompleted) {
        return {
            chip: "bg-[#d4e4d0] text-[#5a7356]",
            label: "Utført",
        };
    }

    return REG_UI[regLevel];
};

const getToggleLabel = (
    isPending: boolean,
    isCompleted: boolean,
    isRegistered: boolean,
    isFull: boolean,
) => {
    if (isPending) return "Lagrer...";
    if (isCompleted) return "Utført";
    if (isRegistered) return "Påmeldt";
    if (isFull) return "Full";
    return "+";
};

const getToggleClasses = (disableSignup: boolean, isPending: boolean, isRegistered: boolean) => {
    if (disableSignup || isPending) {
        return "cursor-not-allowed border border-[#d0d7de] bg-[#eef2f5] text-[#98a3ad]";
    }

    if (isRegistered) {
        return "border border-[#b7c9b2] bg-[#eaf1e8] text-[#60705f] hover:bg-[#dfe9dc]";
    }

    return "cursor-pointer border border-[#8f7648] bg-[#9d8557] text-[#f7f3e9] hover:bg-[#8f7648]";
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
        return <span className="text-sm text-[#95a0ab]">Ingen påmeldte</span>;
    }

    return row.members.map((member, index) => (
        <span
            key={member.id}
            className={cn(
                "leading-5",
                index > 0 && "ml-2 border-l border-[#c8d0d8] pl-2",
                member.id === meId && "font-medium text-[#46535d]",
            )}
        >
            {member.id === meId ? meName : member.name}
        </span>
    ));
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
    openAdminMenu: (event: MouseEvent<HTMLButtonElement>, task: Task) => void;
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
    const disableSignup = task.isCompleted || (!isRegistered && isFull);
    const isOpen = openId === task.id;
    const isPending = pendingTaskId === task.id;
    const isAdminActionPending = adminActionTaskId === task.id;

    return (
        <tr
            onClick={() => toggleOpen(task.id)}
            className={cn(
                "cursor-pointer border-t border-[#bfd1e2] align-top transition-[opacity,transform,background-color] duration-200",
                "hover:bg-white/34",
                isOpen && "bg-white/40",
                !loading && "animate-[dugnad-row-in_220ms_ease-out_both]",
                task.isCompleted && "bg-[#e8efe6] hover:bg-[#e8efe6] text-[#9aaa96]",
            )}
            style={{
                animationDelay: !loading ? `${Math.min(rowIndex, 8) * 20}ms` : "0ms",
            }}
        >
            <td className="py-4 pl-4 pr-3 align-top">
                <p className="text-sm text-[#5f6973]">{formatDeadline(task.deadline)}</p>
            </td>
            <td className="py-4 px-3">
                <p className="font-medium text-[#2d3338]">{task.name}</p>
                <p className="mt-0.5 text-sm text-[#68737e]">{task.description}</p>

                <div className="mt-2 md:hidden">
                    <span
                        className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                            status.chip,
                        )}
                    >
                        {status.label}
                    </span>
                </div>

                {isOpen && (
                    <div className="mt-3 border-t border-white/50 pt-2.5">
                        <p className="text-[11px] font-medium text-[#6a737d]">Påmeldte medlemmer</p>
                        <div className="mt-1.5 flex flex-wrap items-center text-sm text-[#5f6973]">
                            <RegisteredMembers meId={meId} meName={meName} row={row} />
                        </div>
                    </div>
                )}
            </td>
            <td className="hidden py-4 px-3 text-center lg:table-cell">
                <span
                    className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                        status.chip,
                    )}
                >
                    {status.label}
                </span>
            </td>
            <td className="py-4 px-3 text-center">
                <p className="text-sm font-medium text-[#2d3338]">{task.workload}t</p>
                <p
                    className={cn(
                        "mt-0.5 text-xs",
                        registrationsCount > 0 ? "text-[#5f6973]" : "text-[#95a0ab]",
                    )}
                >
                    {registrationsCount}/{task.maxParticipants}
                </p>
            </td>
            <td className="py-4 pl-3 pr-4 text-right">
                <div
                    className="flex items-center justify-end gap-2"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="flex w-[6.5rem] shrink-0 items-center justify-end gap-2">
                        <span className="inline-flex text-xs text-[#7a838d]">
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
                            {getToggleLabel(isPending, task.isCompleted, isRegistered, isFull)}
                        </button>
                    </div>
                    {isAdmin && (
                        <button
                            type="button"
                            disabled={isAdminActionPending}
                            onClick={(event) => openAdminMenu(event, task)}
                            className="cursor-pointer rounded-lg border border-white/55 bg-white/58 px-2.5 py-1.5 text-xs font-semibold text-[#5f6973] transition-colors hover:border-[#b8c7d5] hover:bg-white/88 hover:text-[#3f4b56] disabled:cursor-not-allowed disabled:opacity-70"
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
