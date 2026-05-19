"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { useProfileState } from "@/app/profil/useProfileState";
import { DocumentsTable } from "@/components/dokumentbank/DocumentsTable";
import type { DocumentRow as TableDocumentRow } from "@/components/dokumentbank/DocumentsTable";
import { UploadPanel } from "@/components/dokumentbank/UploadPanel";
import { useDocumentsState } from "@/components/dokumentbank/useDocumentsState";
import { isDocumentFileTooLarge, MAX_DOCUMENT_SIZE_MB } from "@/lib/dokumenter/upload-limits";

const errorTextByCode: Record<string, string> = {
    not_authenticated: "Du må logge inn for å se dokumentbanken.",
    db_error: "Kunne ikke hente dokumenter. Prøv igjen senere.",
    fetch_failed: "Kunne ikke hente dokumenter.",
    network_error: "Nettverksfeil. Prøv igjen.",
    file_too_large: `Filen er for stor. Maks ${MAX_DOCUMENT_SIZE_MB} MB.`,
};

export default function Page() {
    const {
        filteredRows,
        loading,
        errorCode,
        mutate,
        query,
        setQuery,
        categoryPill,
        setCategoryPill,
        formatDate,
    } = useDocumentsState();

    const errorText = errorCode ? (errorTextByCode[errorCode] ?? `Ukjent feil: ${errorCode}`) : "";

    const [uploadName, setUploadName] = useState("");
    const [uploadCategory, setUploadCategory] = useState("Årsmøte");
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [showUpload, setShowUpload] = useState(false);
    const CATEGORY_PILLS = ["alle", "Årsmøte", "Bane", "Arrangement", "Annet"];

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editName, setEditName] = useState("");
    const [editCategory, setEditCategory] = useState("");
    const [editSaving, setEditSaving] = useState(false);
    const [editError, setEditError] = useState("");

    const { loggedIn } = useAuth();
    const { card, loading: profileLoading } = useProfileState();
    const isAdmin = loggedIn && !profileLoading && Boolean(card?.isAdmin);

    const download = async (documentId: number) => {
        const res = await fetch(`/api/dokumenter/${documentId}/download`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { url?: string };
        if (body.url) {
            window.open(body.url, "_blank", "noopener,noreferrer");
        }
    };

    const upload = async () => {
        if (!file) return;

        setUploadError("");
        setUploading(true);

        if (isDocumentFileTooLarge(file.size)) {
            setUploadError("file_too_large");
            return;
        }

        try {
            const res = await fetch("/api/admin/dokumenter/upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: uploadName,
                    category: uploadCategory || null,
                    filename: file.name,
                    contentType: file.type || "application/octet-stream",
                    sizeBytes: file.size,
                }),
            });
            if (!res.ok) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setUploadError(body?.error ?? "upload_failed");
                return;
            }
            const body = (await res.json()) as { uploadUrl: string; token?: string; path: string };

            const putRes = await fetch(body.uploadUrl, {
                method: "PUT",
                headers: { "Content-Type": file.type || "application/octet-stream" },
                body: file,
            });

            if (!putRes.ok) {
                setUploadError("upload_put_failed");
                return;
            }

            await mutate();
            setUploadName("");
            setUploadCategory("");
            setFile(null);
            setShowUpload(false);
        } catch {
            setUploadError("network_error");
        } finally {
            setUploading(false);
        }
    };

    const deleteDoc = async (documentId: number) => {
        if (!confirm("Er du sikker på du vil slette dette dokumentet?")) return;

        const res = await fetch(`/api/admin/dokumenter/${documentId}`, { method: "DELETE" });

        if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            setUploadError(body?.error ?? "delete_failed");
            return;
        }

        await mutate();
    };

    const startEdit = (r: TableDocumentRow) => {
        setEditError("");
        setEditingId(r.id);
        setEditName(r.name);
        setEditCategory(r.category ?? "");
    };

    const saveEdit = async () => {
        if (editingId === null) return;

        setEditError("");
        setEditSaving(true);
        try {
            const res = await fetch(`/api/admin/dokumenter/${editingId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: editName,
                    category: editCategory || null,
                }),
            });

            if (!res.ok) {
                const body = (await res.json().catch(() => null)) as { error?: string } | null;
                setEditError(body?.error ?? "edit_failed");
                return;
            }

            setEditingId(null);
            await mutate();
        } catch {
            setEditError("network_error");
        } finally {
            setEditSaving(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-280 py-3 sm:py-4 space-y-4 text-t-text-body">
            <div>
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Dokumentbank</h1>
                <p className="mt-1 text-sm text-t-text-secondary">Dokumenter for skytterlaget.</p>
            </div>

            <section className="rounded-md border border-t-glass-border bg-t-glass p-3 backdrop-blur-md sm:p-4 space-y-3">
                <div className="flex items-end justify-between gap-3">
                    <label className="flex w-full max-w-sm flex-col gap-1 text-xs font-medium text-t-text-secondary">
                        Søk
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Søk på dokumentnavn"
                            className="rounded-md border border-t-glass-field bg-t-glass-field-inner px-3 py-2 text-sm text-t-text-body"
                        />
                    </label>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setShowUpload((v) => !v)}
                            className="h-10 rounded-lg border border-t-primary-hover bg-t-primary px-4 text-sm font-medium text-t-primary-fg"
                        >
                            {showUpload ? "Lukk" : "+ Last opp dokument"}
                        </button>
                    )}
                </div>
                <div className="inline-flex rounded-full border border-t-glass-inner-border bg-t-glass-inner p-1 backdrop-blur-sm">
                    {CATEGORY_PILLS.map((c) => {
                        const selected = categoryPill === c;
                        return (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setCategoryPill(c)}
                                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                    selected
                                        ? "bg-t-primary text-t-primary-fg"
                                        : "text-t-text-tertiary hover:bg-t-glass-hover"
                                }`}
                            >
                                {c === "alle" ? "Alle" : c}
                            </button>
                        );
                    })}
                </div>

                {isAdmin && showUpload && (
                    <UploadPanel
                        showUpload={showUpload}
                        setShowUploadAction={setShowUpload}
                        showToggleButton={false}
                        uploadName={uploadName}
                        setUploadNameAction={setUploadName}
                        uploadCategory={uploadCategory}
                        setUploadCategoryAction={setUploadCategory}
                        uploading={uploading}
                        uploadError={uploadError}
                        onFileChangeAction={(f) => {
                            if (!f) {
                                setFile(null);
                                return;
                            }
                            if (isDocumentFileTooLarge(f.size)) {
                                setFile(null);
                                setUploadError("file_too_large");
                                return;
                            }
                            setUploadError("");
                            setFile(f);
                        }}
                        selectedFileName={file?.name}
                        canUpload={Boolean(uploadName.trim()) && Boolean(file)}
                        onUploadAction={upload}
                        onCancelAction={() => {
                            setShowUpload(false);
                            setUploadError("");
                        }}
                    />
                )}

                {loading && <p className="text-sm text-t-text-tertiary">Laster...</p>}
                {errorText && <p className="text-sm text-t-error">{errorText}</p>}

                {!loading && !errorText && (
                    <DocumentsTable
                        rows={filteredRows.map((r) => ({
                            id: r.id,
                            name: r.name,
                            category: r.category,
                            createdAt: r.createdAt,
                        }))}
                        isAdmin={isAdmin}
                        formatDateAction={formatDate}
                        onDownloadAction={(id) => void download(id)}
                        onDeleteAction={(id) => void deleteDoc(id)}
                        editingId={editingId}
                        editName={editName}
                        setEditNameAction={setEditName}
                        editCategory={editCategory}
                        setEditCategoryAction={setEditCategory}
                        editSaving={editSaving}
                        editError={editError}
                        onStartEditAction={startEdit}
                        onCancelEditAction={() => setEditingId(null)}
                        onSaveEditAction={() => void saveEdit()}
                    />
                )}
            </section>
        </div>
    );
}
