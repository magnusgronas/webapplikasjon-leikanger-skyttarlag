"use client";

import { type MouseEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    type RegistrationLevel,
    type Task,
    type TaskRow,
    getRegistrationLevel,
} from "@/app/dugnad/data";
import { cn } from "@/lib/utils/tw";

const formatDeadline = (iso: string): string => {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
};

interface DugnadTableProps {
    rows: TaskRow[];
    meId: string;
    meName: string;
    isAdmin?: boolean;
    loading?: boolean;
    pendingTaskId?: string | null;
    adminActionTaskId?: string | null;
    onAdminEdit?: (task: Task) => void;
    onAdminDelete?: (task: Task) => void | Promise<void>;
    onToggle: (taskId: string) => void;
}

interface AdminMenuState {
    task: Task;
    top: number;
    left: number;
}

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

export const DugnadTable = ({
    rows,
    meId,
    meName,
    isAdmin = false,
    loading = false,
    pendingTaskId = null,
    adminActionTaskId = null,
    onAdminEdit,
    onAdminDelete,
    onToggle,
}: DugnadTableProps) => {
    const [openId, setOpenId] = useState<string | null>(null);
    const [menuState, setMenuState] = useState<AdminMenuState | null>(null);

    const closeMenu = () => {
        setMenuState(null);
    };

    const toggleOpen = (actId: string) => {
        closeMenu();
        setOpenId((prev) => (prev === actId ? null : actId));
    };

    useEffect(() => {
        if (!menuState) return;

        const close = () => setMenuState(null);
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                close();
            }
        };

        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);
        window.addEventListener("keydown", closeOnEscape);

        return () => {
            window.removeEventListener("resize", close);
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("keydown", closeOnEscape);
        };
    }, [menuState]);

    const openAdminMenu = (event: MouseEvent<HTMLButtonElement>, task: Task) => {
        event.preventDefault();
        event.stopPropagation();

        if (menuState?.task.id === task.id) {
            closeMenu();
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const menuWidth = 128;
        const menuHeight = 82;

        let left = rect.right + 6;
        if (left + menuWidth > window.innerWidth - 8) {
            left = Math.max(8, window.innerWidth - menuWidth - 8);
        }

        const halfMenuHeight = menuHeight / 2;
        let top = rect.top + rect.height / 2;
        const minTop = 8 + halfMenuHeight;
        const maxTop = window.innerHeight - 8 - halfMenuHeight;
        top = Math.min(Math.max(top, minTop), maxTop);

        setMenuState({ task, top, left });
    };

    const adminMenuPending =
        menuState !== null && adminActionTaskId !== null && adminActionTaskId === menuState.task.id;

    return (
        <>
            <div className="overflow-hidden rounded-md bg-white/44 backdrop-blur-md shadow-[0_14px_34px_rgba(63,106,153,0.16)]">
                <div className="overflow-x-auto">
                    <table className="w-full bg-transparent text-left lg:min-w-245">
                        <thead className="bg-white/50">
                            <tr className="text-xs font-medium tracking-wide text-[#66707a]">
                                <th className="py-3.5 pl-4 pr-3">Frist</th>
                                <th className="py-3.5 px-3">Oppgave</th>
                                <th className="hidden py-3.5 px-3 text-center lg:table-cell">
                                    Status
                                </th>
                                <th className="py-3.5 px-3 text-center">Arbeidsmengde</th>
                                <th className="py-3.5 pl-3 pr-4" />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length > 0 ? (
                                rows.map(
                                    (
                                        { task, members, registrationsCount, isRegistered },
                                        rowIndex,
                                    ) => {
                                        const regLevel = getRegistrationLevel(
                                            registrationsCount,
                                            task.maxParticipants,
                                        );
                                        const status = task.isCompleted
                                            ? {
                                                  chip: "bg-[#d4e4d0] text-[#5a7356]",
                                                  label: "Utført",
                                              }
                                            : REG_UI[regLevel];
                                        const isFull = regLevel === "covered";
                                        const disableSignup =
                                            task.isCompleted || (!isRegistered && isFull);
                                        const isOpen = openId === task.id;
                                        const isPending = pendingTaskId === task.id;
                                        const isAdminActionPending = adminActionTaskId === task.id;

                                        return (
                                            <tr
                                                key={task.id}
                                                onClick={() => toggleOpen(task.id)}
                                                className={cn(
                                                    "cursor-pointer border-t border-[#bfd1e2] align-top transition-[opacity,transform,background-color] duration-200",
                                                    "hover:bg-white/34",
                                                    isOpen && "bg-white/40",
                                                    !loading &&
                                                        "animate-[dugnad-row-in_220ms_ease-out_both]",
                                                    task.isCompleted &&
                                                        "bg-[#e8efe6] hover:bg-[#e8efe6] text-[#9aaa96]",
                                                )}
                                                style={{
                                                    animationDelay: !loading
                                                        ? `${Math.min(rowIndex, 8) * 20}ms`
                                                        : "0ms",
                                                }}
                                            >
                                                <td className="py-4 pl-4 pr-3 align-top">
                                                    <p className="text-sm text-[#5f6973]">
                                                        {formatDeadline(task.deadline)}
                                                    </p>
                                                </td>
                                                <td className="py-4 px-3">
                                                    <p className="font-medium text-[#2d3338]">
                                                        {task.name}
                                                    </p>
                                                    <p className="mt-0.5 text-sm text-[#68737e]">
                                                        {task.description}
                                                    </p>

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
                                                            <p className="text-[11px] font-medium text-[#6a737d]">
                                                                Påmeldte medlemmer
                                                            </p>
                                                            <div className="mt-1.5 flex flex-wrap items-center text-sm text-[#5f6973]">
                                                                {members.length > 0 ? (
                                                                    members.map((p, idx) => (
                                                                        <span
                                                                            key={p.id}
                                                                            className={cn(
                                                                                "leading-5",
                                                                                idx > 0 &&
                                                                                    "ml-2 border-l border-[#c8d0d8] pl-2",
                                                                                p.id === meId &&
                                                                                    "font-medium text-[#46535d]",
                                                                            )}
                                                                        >
                                                                            {p.id === meId
                                                                                ? meName
                                                                                : p.name}
                                                                        </span>
                                                                    ))
                                                                ) : (
                                                                    <span className="text-sm text-[#95a0ab]">
                                                                        Ingen påmeldte
                                                                    </span>
                                                                )}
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
                                                    <p className="text-sm font-medium text-[#2d3338]">
                                                        {task.workload}t
                                                    </p>
                                                    <p
                                                        className={cn(
                                                            "mt-0.5 text-xs",
                                                            registrationsCount > 0
                                                                ? "text-[#5f6973]"
                                                                : "text-[#95a0ab]",
                                                        )}
                                                    >
                                                        {registrationsCount}/{task.maxParticipants}
                                                    </p>
                                                </td>
                                                <td className="py-4 pl-3 pr-4 text-right">
                                                    <div
                                                        className="flex items-center justify-end gap-2"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <div className="flex w-[6.5rem] shrink-0 items-center justify-end gap-2">
                                                            <span className="inline-flex text-xs text-[#7a838d]">
                                                                {isOpen ? "▾" : "▸"}
                                                            </span>
                                                            <button
                                                                onClick={() => onToggle(task.id)}
                                                                disabled={
                                                                    disableSignup || isPending
                                                                }
                                                                aria-busy={isPending}
                                                                className={cn(
                                                                    "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
                                                                    (disableSignup || isPending) &&
                                                                        "cursor-not-allowed border border-[#d0d7de] bg-[#eef2f5] text-[#98a3ad]",
                                                                    !disableSignup && isRegistered
                                                                        ? "border border-[#b7c9b2] bg-[#eaf1e8] text-[#60705f] hover:bg-[#dfe9dc]"
                                                                        : !disableSignup
                                                                          ? "cursor-pointer border border-[#8f7648] bg-[#9d8557] text-[#f7f3e9] hover:bg-[#8f7648]"
                                                                          : "",
                                                                )}
                                                            >
                                                                {isPending
                                                                    ? "Lagrer..."
                                                                    : task.isCompleted
                                                                      ? "Utført"
                                                                      : isRegistered
                                                                        ? "Påmeldt"
                                                                        : isFull
                                                                          ? "Full"
                                                                          : "+"}
                                                            </button>
                                                        </div>
                                                        {isAdmin && (
                                                            <button
                                                                type="button"
                                                                disabled={isAdminActionPending}
                                                                onClick={(event) =>
                                                                    openAdminMenu(event, task)
                                                                }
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
                                    },
                                )
                            ) : loading ? (
                                Array.from({ length: 6 }, (_, idx) => (
                                    <tr
                                        key={`loading-row-${idx}`}
                                        className="border-t border-[#bfd1e2]"
                                    >
                                        <td className="py-4 pl-4 pr-3">
                                            <div className="h-4 w-14 animate-pulse rounded bg-[#d6e0e9]" />
                                        </td>
                                        <td className="py-4 px-3">
                                            <div className="h-4 w-44 animate-pulse rounded bg-[#d6e0e9]" />
                                            <div className="mt-2 h-3 w-64 animate-pulse rounded bg-[#e1e8ee]" />
                                        </td>
                                        <td className="hidden py-4 px-3 text-center lg:table-cell">
                                            <div className="mx-auto h-6 w-[5.5rem] animate-pulse rounded-full bg-[#e1e8ee]" />
                                        </td>
                                        <td className="py-4 px-3 text-center">
                                            <div className="mx-auto h-4 w-10 animate-pulse rounded bg-[#d6e0e9]" />
                                        </td>
                                        <td className="py-4 pl-3 pr-4 text-right">
                                            <div className="ml-auto h-8 w-[4.5rem] animate-pulse rounded-lg bg-[#e1e8ee]" />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="py-16 text-center text-[#95a0ab]">
                                        Ingen treff funnet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div aria-hidden className="table-tail hidden h-24 xl:block" />
            </div>

            {menuState &&
                typeof document !== "undefined" &&
                createPortal(
                    <div className="fixed inset-0 z-[190]" onClick={closeMenu}>
                        <div
                            className="absolute min-w-[7rem] overflow-hidden rounded-lg border border-[#d7e1ea] bg-white shadow-[0_12px_24px_rgba(63,106,153,0.18)]"
                            style={{
                                top: `${menuState.top}px`,
                                left: `${menuState.left}px`,
                                transform: "translateY(-50%)",
                            }}
                            onClick={(event) => event.stopPropagation()}
                        >
                            <button
                                type="button"
                                disabled={adminMenuPending}
                                onClick={() => {
                                    closeMenu();
                                    onAdminEdit?.(menuState.task);
                                }}
                                className="block w-full cursor-pointer border-b border-[#eef2f5] px-3 py-2 text-left text-xs font-medium text-[#4f5963] hover:bg-[#f3f7fb] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                Rediger
                            </button>
                            <button
                                type="button"
                                disabled={adminMenuPending}
                                onClick={() => {
                                    closeMenu();
                                    void onAdminDelete?.(menuState.task);
                                }}
                                className="block w-full cursor-pointer px-3 py-2 text-left text-xs font-medium text-[#b34a3f] hover:bg-[#fcf1ef] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                Slett
                            </button>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
};
