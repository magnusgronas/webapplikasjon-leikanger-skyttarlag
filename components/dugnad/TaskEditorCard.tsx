"use client";

import type { FormEvent } from "react";
import { Input } from "@/components/ui/DugnadInput";

interface TaskEditorCardProps {
    heading: string;
    titleValue: string;
    descriptionValue: string;
    deadlineValue: string;
    workloadValue: string;
    maxParticipantsValue: string;
    submitting: boolean;
    submitLabel: string;
    submittingLabel: string;
    onTitleChange: (value: string) => void;
    onDescriptionChange: (value: string) => void;
    onDeadlineChange: (value: string) => void;
    onWorkloadChange: (value: string) => void;
    onMaxParticipantsChange: (value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancel: () => void;
}

export const TaskEditorCard = ({
    heading,
    titleValue,
    descriptionValue,
    deadlineValue,
    workloadValue,
    maxParticipantsValue,
    submitting,
    submitLabel,
    submittingLabel,
    onTitleChange,
    onDescriptionChange,
    onDeadlineChange,
    onWorkloadChange,
    onMaxParticipantsChange,
    onSubmit,
    onCancel,
}: TaskEditorCardProps) => (
    <section className="rounded-md border border-white/50 bg-white/48 p-3 backdrop-blur-md shadow-[0_10px_28px_rgba(65,110,158,0.14)] sm:p-4">
        <h2 className="text-sm font-semibold text-[#2d3338]">{heading}</h2>
        <form onSubmit={onSubmit} className="mt-3 space-y-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#66707a]">
                Oppgave
                <Input
                    type="text"
                    value={titleValue}
                    onChange={(e) => onTitleChange(e.target.value)}
                    className="border border-white/60 bg-white/70 px-2.5 py-2 text-sm text-[#2f3338]"
                    required
                    minLength={2}
                />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-[#66707a]">
                Beskrivelse
                <textarea
                    value={descriptionValue}
                    onChange={(e) => onDescriptionChange(e.target.value)}
                    className="min-h-20 rounded-md border border-white/60 bg-white/70 px-2.5 py-2 text-sm text-[#2f3338] outline-none transition-colors focus:border-[#8f7648]"
                    required
                    minLength={2}
                />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-medium text-[#66707a]">
                    Frist
                    <Input
                        type="date"
                        value={deadlineValue}
                        onChange={(e) => onDeadlineChange(e.target.value)}
                        className="border border-white/60 bg-white/70 px-2.5 py-2 text-sm text-[#2f3338]"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-[#66707a]">
                    Arbeidsmengde (timer)
                    <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={workloadValue}
                        onChange={(e) => onWorkloadChange(e.target.value)}
                        className="border border-white/60 bg-white/70 px-2.5 py-2 text-sm text-[#2f3338]"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-[#66707a]">
                    Maks deltakere
                    <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={maxParticipantsValue}
                        onChange={(e) => onMaxParticipantsChange(e.target.value)}
                        className="border border-white/60 bg-white/70 px-2.5 py-2 text-sm text-[#2f3338]"
                        required
                    />
                </label>
            </div>

            <div className="flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-lg border border-[#c4cdd6] bg-white/65 px-3 py-2 text-sm font-medium text-[#5f6973]"
                >
                    Avbryt
                </button>
                <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg border border-[#8f7648] bg-[#9d8557] px-4 py-2 text-sm font-medium text-[#f7f3e9] disabled:cursor-not-allowed disabled:opacity-70"
                >
                    {submitting ? submittingLabel : submitLabel}
                </button>
            </div>
        </form>
    </section>
);
