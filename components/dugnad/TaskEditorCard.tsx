"use client";

import type { FormEvent } from "react";
import { Input } from "@/components/ui/DugnadInput";

interface TaskEditorCardProps {
    heading: string;
    titleValue: string;
    descriptionValue: string;
    deadlineValue: string;
    estimatedHoursValue: string;
    difficultyValue: string;
    maxParticipantsValue: string;
    submitting: boolean;
    submitLabel: string;
    submittingLabel: string;
    onTitleChange: (value: string) => void;
    onDescriptionChange: (value: string) => void;
    onDeadlineChange: (value: string) => void;
    onEstimatedHoursChange: (value: string) => void;
    onDifficultyChange: (value: string) => void;
    onMaxParticipantsChange: (value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancel: () => void;
}

export const TaskEditorCard = ({
    heading,
    titleValue,
    descriptionValue,
    deadlineValue,
    estimatedHoursValue,
    difficultyValue,
    maxParticipantsValue,
    submitting,
    submitLabel,
    submittingLabel,
    onTitleChange,
    onDescriptionChange,
    onDeadlineChange,
    onEstimatedHoursChange,
    onDifficultyChange,
    onMaxParticipantsChange,
    onSubmit,
    onCancel,
}: TaskEditorCardProps) => (
    <section className="rounded-md border border-t-glass-border bg-t-glass p-3 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)] sm:p-4">
        <h2 className="text-sm font-semibold text-t-text">{heading}</h2>
        <form onSubmit={onSubmit} className="mt-3 space-y-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                Oppgave
                <Input
                    type="text"
                    value={titleValue}
                    onChange={(e) => onTitleChange(e.target.value)}
                    className="border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body"
                    required
                    minLength={2}
                />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                Beskrivelse
                <textarea
                    value={descriptionValue}
                    onChange={(e) => onDescriptionChange(e.target.value)}
                    className="min-h-20 rounded-md border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body outline-none transition-colors focus:border-t-primary-hover"
                    required
                    minLength={2}
                />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                    Frist
                    <Input
                        type="date"
                        value={deadlineValue}
                        onChange={(e) => onDeadlineChange(e.target.value)}
                        className="border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                    Estimerte timer
                    <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={estimatedHoursValue}
                        onChange={(e) => onEstimatedHoursChange(e.target.value)}
                        className="border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                    Vanskelighet
                    <select
                        value={difficultyValue}
                        onChange={(e) => onDifficultyChange(e.target.value)}
                        className="rounded-md border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body outline-none transition-colors focus:border-t-primary-hover"
                    >
                        <option value="1">Enkel</option>
                        <option value="2">Middels</option>
                        <option value="3">Vanskelig</option>
                    </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-t-text-secondary">
                    Maks deltakere
                    <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={maxParticipantsValue}
                        onChange={(e) => onMaxParticipantsChange(e.target.value)}
                        className="border border-t-glass-field bg-t-glass-field-inner px-2.5 py-2 text-sm text-t-text-body"
                        required
                    />
                </label>
            </div>

            <div className="flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-lg border border-t-border-cancel bg-t-glass-field px-3 py-2 text-sm font-medium text-t-text-tertiary"
                >
                    Avbryt
                </button>
                <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg border border-t-primary-hover bg-t-primary px-4 py-2 text-sm font-medium text-t-primary-fg disabled:cursor-not-allowed disabled:opacity-70"
                >
                    {submitting ? submittingLabel : submitLabel}
                </button>
            </div>
        </form>
    </section>
);
