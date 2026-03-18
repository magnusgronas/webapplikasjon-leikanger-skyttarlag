"use client";

import { type MouseEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { type Task, type TaskRow } from "@/app/dugnad/data";
import { DugnadTableRow } from "@/components/dugnad/DugnadTableRow";
import { cn } from "@/lib/utils/tw";

interface DugnadTableProps {
    rows: TaskRow[];
    meId: string;
    meName: string;
    isAdmin?: boolean;
    loading?: boolean;
    pendingTaskId?: string | null;
    adminActionTaskId?: string | null;
    onAdminEdit?: (task: Task) => void;
    onAdminDelete?: (task: Task) => void | Promise<unknown>;
    onAdminToggleComplete?: (task: Task) => void | Promise<unknown>;
    onToggle: (taskId: string) => void;
}

interface AdminMenuState {
    task: Task;
    isRegistered: boolean;
    top: number;
    left: number;
}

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
    onAdminToggleComplete,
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

    const openAdminMenu = (
        event: MouseEvent<HTMLButtonElement>,
        task: Task,
        registered: boolean,
    ) => {
        event.preventDefault();
        event.stopPropagation();

        if (menuState?.task.id === task.id) {
            closeMenu();
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const menuWidth = 128;
        const showMeldAv = registered && !task.isCompleted;
        const adminButtonCount = isAdmin
            ? Number(Boolean(onAdminToggleComplete)) +
              Number(Boolean(onAdminEdit)) +
              Number(Boolean(onAdminDelete))
            : 0;
        const btnCount = (showMeldAv ? 1 : 0) + adminButtonCount;
        const menuHeight = btnCount * 38 + 6;

        let left = rect.right + 6;
        if (left + menuWidth > window.innerWidth - 8) {
            left = Math.max(8, window.innerWidth - menuWidth - 8);
        }

        const halfMenuHeight = menuHeight / 2;
        let top = rect.top + rect.height / 2;
        const minTop = 8 + halfMenuHeight;
        const maxTop = window.innerHeight - 8 - halfMenuHeight;
        top = Math.min(Math.max(top, minTop), maxTop);

        setMenuState({ task, isRegistered: registered, top, left });
    };

    const adminMenuPending =
        menuState !== null && adminActionTaskId !== null && adminActionTaskId === menuState.task.id;

    return (
        <>
            <div className="overflow-hidden rounded-md bg-t-glass-table backdrop-blur-md shadow-[0_14px_34px_var(--t-glass-table-shadow)]">
                <div className="overflow-x-auto">
                    <table className="w-full bg-transparent text-left lg:min-w-245">
                        <thead className="bg-t-glass-thead">
                            <tr className="text-xs font-medium tracking-wide text-t-text-secondary">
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
                                rows.map((row, rowIndex) => (
                                    <DugnadTableRow
                                        key={row.task.id}
                                        row={row}
                                        rowIndex={rowIndex}
                                        meId={meId}
                                        meName={meName}
                                        openId={openId}
                                        loading={loading}
                                        pendingTaskId={pendingTaskId}
                                        adminActionTaskId={adminActionTaskId}
                                        isAdmin={isAdmin}
                                        toggleOpen={toggleOpen}
                                        onToggle={onToggle}
                                        openAdminMenu={openAdminMenu}
                                    />
                                ))
                            ) : loading ? (
                                Array.from({ length: 6 }, (_, idx) => (
                                    <tr
                                        key={`loading-row-${idx}`}
                                        className="border-t border-t-border"
                                    >
                                        <td className="py-4 pl-4 pr-3">
                                            <div className="h-4 w-14 animate-pulse rounded bg-t-skeleton" />
                                        </td>
                                        <td className="py-4 px-3">
                                            <div className="h-4 w-44 animate-pulse rounded bg-t-skeleton" />
                                            <div className="mt-2 h-3 w-64 animate-pulse rounded bg-t-skeleton-light" />
                                        </td>
                                        <td className="hidden py-4 px-3 text-center lg:table-cell">
                                            <div className="mx-auto h-6 w-[5.5rem] animate-pulse rounded-full bg-t-skeleton-light" />
                                        </td>
                                        <td className="py-4 px-3 text-center">
                                            <div className="mx-auto h-4 w-10 animate-pulse rounded bg-t-skeleton" />
                                        </td>
                                        <td className="py-4 pl-3 pr-4 text-right">
                                            <div className="ml-auto h-8 w-[4.5rem] animate-pulse rounded-lg bg-t-skeleton-light" />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="py-16 text-center text-t-text-muted">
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
                            className="absolute min-w-[7rem] overflow-hidden rounded-lg border border-t-border-subtle bg-background shadow-[0_12px_24px_var(--t-glass-table-shadow)]"
                            style={{
                                top: `${menuState.top}px`,
                                left: `${menuState.left}px`,
                                transform: "translateY(-50%)",
                            }}
                            onClick={(event) => event.stopPropagation()}
                        >
                            {menuState.isRegistered && !menuState.task.isCompleted && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        closeMenu();
                                        onToggle(menuState.task.id);
                                    }}
                                    className={cn(
                                        "block w-full cursor-pointer px-3 py-2 text-left text-xs font-medium text-t-text-interactive hover:bg-t-menu-hover",
                                        isAdmin && "border-b border-t-menu-border",
                                    )}
                                >
                                    Meld av
                                </button>
                            )}
                            {isAdmin && (
                                <>
                                    {onAdminToggleComplete && (
                                        <button
                                            type="button"
                                            disabled={adminMenuPending}
                                            onClick={() => {
                                                closeMenu();
                                                void onAdminToggleComplete(menuState.task);
                                            }}
                                            className="block w-full cursor-pointer border-b border-t-menu-border px-3 py-2 text-left text-xs font-medium text-t-text-interactive hover:bg-t-menu-hover disabled:cursor-not-allowed disabled:opacity-70"
                                        >
                                            {menuState.task.isCompleted
                                                ? "Åpne igjen"
                                                : "Marker utført"}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={adminMenuPending}
                                        onClick={() => {
                                            closeMenu();
                                            onAdminEdit?.(menuState.task);
                                        }}
                                        className="block w-full cursor-pointer border-b border-t-menu-border px-3 py-2 text-left text-xs font-medium text-t-text-interactive hover:bg-t-menu-hover disabled:cursor-not-allowed disabled:opacity-70"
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
                                        className="block w-full cursor-pointer px-3 py-2 text-left text-xs font-medium text-t-error-delete hover:bg-[#fcf1ef] disabled:cursor-not-allowed disabled:opacity-70"
                                    >
                                        Slett
                                    </button>
                                </>
                            )}
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
};
