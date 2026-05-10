"use client";

import { useMemo, useState } from "react";
import { type Task, type TaskRow } from "@/app/dugnad/data";
import { DugnadTableRow } from "@/components/dugnad/DugnadTableRow";
import { DugnadTaskCard } from "@/components/dugnad/DugnadTaskCard";
import { CustomPagination } from "@/components/ui/custom-pagination";

const PAGE_SIZE = 10;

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
    const [actionsId, setActionsId] = useState<string | null>(null);
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);

    const pageRows = useMemo(
        () => rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
        [rows, safePage],
    );

    // reset to page 1 when rows change (filter switch)
    const [prevLen, setPrevLen] = useState(rows.length);
    if (rows.length !== prevLen) {
        setPrevLen(rows.length);
        if (page !== 1) setPage(1);
    }

    const toggleOpen = (id: string) => {
        setOpenId((prev) => (prev === id ? null : id));
    };

    const toggleActions = (id: string) => {
        setActionsId((prev) => (prev === id ? null : id));
    };

    const noData = rows.length === 0;

    return (
        <>
            {/* mobile: card layout */}
            <div className="space-y-2 md:hidden">
                {loading &&
                    noData &&
                    Array.from({ length: 4 }, (_, i) => (
                        <div
                            key={`m-skel-${i}`}
                            className="h-28 animate-pulse rounded-lg bg-t-glass-field"
                        />
                    ))}
                {!loading && noData && (
                    <p className="py-12 text-center text-sm text-t-text-muted">
                        Ingen treff funnet.
                    </p>
                )}
                {pageRows.map((row) => (
                    <DugnadTaskCard
                        key={row.task.id}
                        row={row}
                        meId={meId}
                        meName={meName}
                        isOpen={openId === row.task.id}
                        showActions={actionsId === row.task.id}
                        isAdmin={isAdmin}
                        pendingTaskId={pendingTaskId}
                        adminActionTaskId={adminActionTaskId}
                        onToggleOpen={() => toggleOpen(row.task.id)}
                        onToggle={onToggle}
                        onToggleActions={() => toggleActions(row.task.id)}
                        onAdminEdit={onAdminEdit}
                        onAdminDelete={onAdminDelete}
                        onAdminToggleComplete={onAdminToggleComplete}
                    />
                ))}
                <CustomPagination page={safePage} totalPages={totalPages} onPage={setPage} />
            </div>

            {/* desktop: table layout */}
            <div className="hidden md:block">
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
                                    <th className="py-3.5 px-3 text-center">Innsats</th>
                                    <th className="py-3.5 pl-3 pr-4" />
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length > 0 ? (
                                    pageRows.map((row, idx) => (
                                        <DugnadTableRow
                                            key={row.task.id}
                                            row={row}
                                            rowIndex={idx}
                                            meId={meId}
                                            meName={meName}
                                            openId={openId}
                                            showActions={actionsId === row.task.id}
                                            loading={loading}
                                            pendingTaskId={pendingTaskId}
                                            adminActionTaskId={adminActionTaskId}
                                            isAdmin={isAdmin}
                                            toggleOpen={toggleOpen}
                                            onToggle={onToggle}
                                            onToggleActions={() => toggleActions(row.task.id)}
                                            onAdminEdit={onAdminEdit}
                                            onAdminDelete={onAdminDelete}
                                            onAdminToggleComplete={onAdminToggleComplete}
                                        />
                                    ))
                                ) : loading ? (
                                    Array.from({ length: 6 }, (_, i) => (
                                        <tr key={`skel-${i}`} className="border-t border-t-border">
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
                                        <td
                                            colSpan={5}
                                            className="py-16 text-center text-t-text-muted"
                                        >
                                            Ingen treff funnet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="py-3">
                        <CustomPagination
                            page={safePage}
                            totalPages={totalPages}
                            onPage={setPage}
                        />
                    </div>
                </div>
            </div>
        </>
    );
};
