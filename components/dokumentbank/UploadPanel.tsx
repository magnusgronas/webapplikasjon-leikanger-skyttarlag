"use client";

type UploadPanelProps = {
    showUpload: boolean;
    setShowUpload: (v: boolean | ((prev: boolean) => boolean)) => void;

    uploadName: string;
    setUploadName: (v: string) => void;

    uploadCategory: string;
    setUploadCategory: (v: string) => void;

    uploading: boolean;
    uploadError: string;

    onFileChange: (file: File | null) => void;
    selectedFileName?: string;

    canUpload: boolean;
    onUpload: () => void | Promise<void>;
    onCancel: () => void;

    showToggleButton?: boolean;
};

export const UploadPanel = ({
    showUpload,
    setShowUpload,
    showToggleButton = true,
    uploadName,
    setUploadName,
    uploadCategory,
    setUploadCategory,
    uploading,
    uploadError,
    onFileChange,
    selectedFileName,
    canUpload,
    onUpload,
    onCancel,
}: UploadPanelProps) => {
    return (
        <section className="rounded-md border border-t-glass-border bg-t-glass p-3 backdrop-blur-md sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Last opp dokument</h2>

                {showToggleButton && (
                    <button
                        type="button"
                        onClick={() => setShowUpload((v) => !v)}
                        className="rounded-lg border border-t-primary-hover bg-t-primary px-4 py-2 text-sm font-medium text-t-primary-fg"
                    >
                        {showUpload ? "Lukk" : "+ Last opp dokument"}
                    </button>
                )}
            </div>

            {showUpload && (
                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                            Dokumentnavn
                            <input
                                value={uploadName}
                                onChange={(e) => setUploadName(e.target.value)}
                                placeholder="F.eks. Sakliste til årsmøte 2026"
                                className="rounded-md border border-t-glass-field bg-t-glass-field-inner px-3 py-2 text-sm text-t-text-body"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                            Kategori
                            <select
                                value={uploadCategory}
                                onChange={(e) => setUploadCategory(e.target.value)}
                                className="rounded-md border border-t-glass-field bg-t-glass-field-inner px-3 py-2 text-sm text-t-text-body"
                            >
                                <option value="Årsmøte">Årsmøte</option>
                                <option value="Bane">Bane</option>
                                <option value="Arrangement">Arrangement</option>
                                <option value="Annet">Annet</option>
                            </select>
                        </label>
                    </div>

                    <div className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                        Fil
                        <div className="flex items-center gap-3">
                            <label className="inline-flex items-center">
                                <span className="rounded-lg border border-t-primary-hover bg-t-primary px-4 py-2 text-sm font-medium text-t-primary-fg cursor-pointer">
                                    Velg fil
                                </span>
                                <input
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
                                />
                            </label>
                            <span className="text-sm text-t-text-secondary truncate">
                                {selectedFileName ? selectedFileName : "Ingen fil valgt"}
                            </span>
                        </div>
                    </div>

                    {uploadError && <p className="text-sm text-t-error">{uploadError}</p>}

                    <div className="flex items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="rounded-lg border border-t-border-cancel bg-t-glass-field px-3 py-2 text-sm font-medium text-t-text-tertiary"
                        >
                            Avbryt
                        </button>

                        <button
                            type="button"
                            disabled={uploading || !canUpload}
                            onClick={() => void onUpload()}
                            className="rounded-lg border border-t-primary-hover bg-t-primary px-4 py-2 text-sm font-medium text-t-primary-fg disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {uploading ? "Laster opp..." : "Last opp"}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
};
