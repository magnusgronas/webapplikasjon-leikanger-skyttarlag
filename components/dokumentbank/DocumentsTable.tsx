"use client";

import { Fragment, useState } from "react";
import { DocumentCategorySelect } from "./DocumentCategorySelect";

export type DocumentRow = {
    id: number;
    name: string;
    category: string | null;
    createdAt: string;
};

type DocumentsTableProps = {
    rows: DocumentRow[];
    isAdmin: boolean;

    formatDateAction: (value: string) => string;

    onDownloadAction: (id: number) => void | Promise<void>;
    onDeleteAction: (id: number) => void | Promise<void>;

    editingId: number | null;
    editName: string;
    setEditNameAction: (v: string) => void;
    editCategory: string;
    setEditCategoryAction: (v: string) => void;
    editSaving: boolean;
    editError: string;

    onStartEditAction: (row: DocumentRow) => void;
    onCancelEditAction: () => void;
    onSaveEditAction: () => void | Promise<void>;
};

export const DocumentsTable = ({
    rows,
    isAdmin,
    formatDateAction,
    onDownloadAction,
    onDeleteAction,
    editingId,
    editName,
    setEditNameAction,
    editCategory,
    setEditCategoryAction,
    editSaving,
    editError,
    onStartEditAction,
    onCancelEditAction,
    onSaveEditAction,
}: DocumentsTableProps) => {
    const [openActionsForId, setOpenActionsForId] = useState<number | null>(null);

    if (rows.length === 0) {
        return null;
    }

    const columnCount = isAdmin ? 4 : 3;

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-t-glass-thead">
                    <tr className="text-xs font-medium tracking-wide text-t-text-secondary">
                        <th className="py-3.5 pl-4 pr-3">Dokumentnavn</th>
                        <th className="py-3.5 px-3">Opplastningsdato</th>
                        <th className="py-3.5 px-3 text-right">Fil</th>
                        {isAdmin && <th className="py-3.5 pr-4 pl-3 text-right">Admin</th>}
                    </tr>
                </thead>

                <tbody>
                    {rows.map((r) => {
                        const editingThis = isAdmin && editingId === r.id;

                        return (
                            <Fragment key={r.id}>
                                <tr className="border-t border-t-border">
                                    <td className="py-3.5 pl-4 pr-3">{r.name}</td>

                                    <td className="py-3.5 px-3 text-t-text-secondary">
                                        {formatDateAction(r.createdAt)}
                                    </td>

                                    <td className="py-3.5 px-3 text-right">
                                        <button
                                            className="underline"
                                            type="button"
                                            onClick={() => void onDownloadAction(r.id)}
                                        >
                                            Last ned
                                        </button>
                                    </td>

                                    {isAdmin && (
                                        <td className="py-3.5 pr-4 pl-3 text-right">
                                            <div className="relative inline-block">
                                                <button
                                                    type="button"
                                                    aria-label="Dokumenthandlinger"
                                                    className="rounded-md border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text-secondary hover:text-t-text hover:bg-t-glass-hover"
                                                    onClick={() =>
                                                        setOpenActionsForId((prev) =>
                                                            prev === r.id ? null : r.id,
                                                        )
                                                    }
                                                >
                                                    ⋯
                                                </button>

                                                {openActionsForId === r.id && (
                                                    <div className="absolute right-0 z-10 mt-2 w-40 rounded-md border border-t-glass-border bg-t-glass p-1 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                                                        <button
                                                            type="button"
                                                            className="w-full rounded-md px-3 py-2 text-left text-sm text-t-text-secondary hover:bg-t-glass-hover hover:text-t-text"
                                                            onClick={() => {
                                                                setOpenActionsForId(null);
                                                                onStartEditAction(r);
                                                            }}
                                                        >
                                                            Rediger
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="w-full rounded-md px-3 py-2 text-left text-sm text-t-error hover:bg-t-glass-hover"
                                                            onClick={() => {
                                                                setOpenActionsForId(null);
                                                                void onDeleteAction(r.id);
                                                            }}
                                                        >
                                                            Slett
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>

                                {editingThis && (
                                    <tr className="border-t border-t-border">
                                        <td colSpan={columnCount} className="py-3.5 px-4">
                                            <div className="rounded-md border border-t-glass-border bg-t-glass p-3 backdrop-blur-md space-y-3">
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                                                        Navn
                                                        <input
                                                            value={editName}
                                                            onChange={(e) =>
                                                                setEditNameAction(e.target.value)
                                                            }
                                                            className="rounded-md border border-t-glass-field bg-t-glass-field-inner px-3 py-2 text-sm text-t-text-body"
                                                        />
                                                    </label>

                                                    <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                                                        Kategori
                                                        <DocumentCategorySelect
                                                            value={editCategory}
                                                            onChangeAction={setEditCategoryAction}
                                                        />
                                                    </label>
                                                </div>

                                                {editError && (
                                                    <p className="text-sm text-t-error">
                                                        {editError}
                                                    </p>
                                                )}

                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={onCancelEditAction}
                                                        className="rounded-lg border border-t-border-cancel bg-t-glass-field px-3 py-2 text-sm font-medium text-t-text-tertiary"
                                                    >
                                                        Avbryt
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            editSaving || editName.trim().length < 2
                                                        }
                                                        onClick={() => void onSaveEditAction()}
                                                        className="rounded-lg border border-t-primary-hover bg-t-primary px-4 py-2 text-sm font-medium text-t-primary-fg disabled:cursor-not-allowed disabled:opacity-70"
                                                    >
                                                        {editSaving ? "Lagrer..." : "Lagre"}
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
