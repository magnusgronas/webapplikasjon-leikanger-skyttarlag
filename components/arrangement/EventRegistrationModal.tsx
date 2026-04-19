"use client";

import { useEffect, useRef, useState } from "react";
import type {
    CalendarEvent,
    CurrentActor,
    EventDetail,
    ExerciseOption,
    GunClass,
    TargetGroupSummary,
    TargetSlot,
} from "@/app/arrangement/data";
import { cn } from "@/lib/utils/tw";

interface ActorMatch {
    actorId: number;
    displayName: string;
    associationName: string;
}

interface ActorProfile {
    regularGunClassCode: string;
    indoorGunClassCode: string;
}

const isExerciseFull = (name: string) => /\(\s*Fullt/i.test(name);

const stripParens = (s: string) => {
    let out = "";
    let depth = 0;
    for (const ch of s) {
        if (ch === "(") depth++;
        else if (ch === ")") depth = Math.max(0, depth - 1);
        else if (depth === 0) out += ch;
    }
    return out.replace(/\s+/g, " ").trim();
};

const formatExerciseLabel = (name: string, date: string) => {
    const clean = stripParens(name);
    const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(date);
    if (!m) return clean;
    const d = new Date(`${m[3]}-${m[2]}-${m[1]}`);
    const pretty = d.toLocaleDateString("nb-NO", {
        weekday: "short",
        day: "numeric",
        month: "short",
    });
    return `${pretty} — ${clean}`;
};

interface ModalProps {
    event: CalendarEvent;
    detail: EventDetail | null;
    slots: TargetSlot[];
    loading: boolean;
    submitting: boolean;
    onLoadGroup: (groupId: number, exerciseId?: string, date?: string) => void;
    onRegister: (
        targetId: string,
        groupId: number,
        exerciseId?: string,
        date?: string,
        gunClassCode?: string,
        skytterId?: string,
    ) => void;
    onClose: () => void;
}

const ConfirmForm = ({
    actor,
    gunClasses,
    submitting,
    onConfirm,
    onCancel,
}: {
    actor: CurrentActor;
    gunClasses: GunClass[];
    submitting: boolean;
    onConfirm: (gunClassCode: string, skytterId?: string) => void;
    onCancel: () => void;
}) => {
    const [skytterId, setSkytterId] = useState(actor.skytterId);
    const [gunClass, setGunClass] = useState(actor.gunClass);
    const [query, setQuery] = useState(actor.name);
    const [selectedName, setSelectedName] = useState(actor.name);
    const [resolvedActorId, setResolvedActorId] = useState(actor.skytterId);
    const [matches, setMatches] = useState<ActorMatch[]>([]);
    const [searching, setSearching] = useState(false);
    const [showMatches, setShowMatches] = useState(false);
    const [lookupError, setLookupError] = useState("");
    const boxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const q = query.trim();
        if (q === selectedName.trim() || q.length < 2) {
            setMatches([]);
            return;
        }

        const ctrl = new AbortController();
        setSearching(true);

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/actors/search?q=${encodeURIComponent(q)}`, {
                    signal: ctrl.signal,
                });
                if (!res.ok) {
                    setMatches([]);
                    return;
                }
                const data = (await res.json()) as { actors?: ActorMatch[] };
                setMatches(data.actors ?? []);
            } catch {
                /* aborted */
            } finally {
                setSearching(false);
            }
        }, 300);

        return () => {
            ctrl.abort();
            clearTimeout(timer);
        };
    }, [query, selectedName]);

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (!boxRef.current?.contains(e.target as Node)) setShowMatches(false);
        };
        document.addEventListener("mousedown", onClick);
        return () => document.removeEventListener("mousedown", onClick);
    }, []);

    const loadActor = async (id: string) => {
        try {
            const res = await fetch(`/api/actors/${id}`);
            if (!res.ok) return null;
            const data = (await res.json()) as {
                actor?: ActorProfile & { displayName?: string };
            };
            return data.actor ?? null;
        } catch {
            return null;
        }
    };

    const applyGunClass = (code: string) => {
        if (code && gunClasses.some((gc) => gc.CompetenceId === code)) setGunClass(code);
    };

    const pickMatch = async (m: ActorMatch) => {
        setSkytterId(String(m.actorId));
        setResolvedActorId("");
        setSelectedName(m.displayName);
        setQuery(m.displayName);
        setShowMatches(false);
        setLookupError("");
        setGunClass(actor.gunClass);

        const profile = await loadActor(String(m.actorId));
        if (!profile) {
            setLookupError("Kunne ikke hente skytterdata.");
            return;
        }

        setResolvedActorId(String(m.actorId));
        applyGunClass(profile.regularGunClassCode || profile.indoorGunClassCode);
    };

    const onSkytterIdBlur = async () => {
        const id = skytterId.trim();
        if (id === actor.skytterId) {
            setResolvedActorId(actor.skytterId);
            setSelectedName(actor.name);
            setQuery(actor.name);
            setLookupError("");
            applyGunClass(actor.gunClass);
            return;
        }

        if (!/^\d{5,8}$/.test(id)) {
            setResolvedActorId("");
            setSelectedName("");
            setQuery("");
            setGunClass(actor.gunClass);
            setLookupError("Ugyldig SkytterID.");
            return;
        }

        const profile = await loadActor(id);
        if (!profile) {
            setResolvedActorId("");
            setSelectedName("");
            setQuery("");
            setGunClass(actor.gunClass);
            setLookupError("Fant ikke skytter.");
            return;
        }

        setResolvedActorId(id);
        setLookupError("");
        const name = profile.displayName ?? "";
        if (name) {
            setSelectedName(name);
            setQuery(name);
        }
        applyGunClass(profile.regularGunClassCode || profile.indoorGunClassCode);
    };

    const isSelf = skytterId === actor.skytterId;
    const hasPendingActorChange =
        query.trim() !== selectedName.trim() || skytterId.trim() !== resolvedActorId;
    const canConfirm = Boolean(gunClass) && !hasPendingActorChange;

    return (
        <div className="rounded-lg border border-t-primary/20 bg-t-primary/5 p-3.5">
            <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-[5.5rem_1fr] gap-2.5">
                    <label className="text-xs">
                        <span className="font-medium tracking-wide text-t-text-hint">
                            SkytterID
                        </span>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={skytterId}
                            onChange={(e) => {
                                const nextId = e.target.value.replace(/\D/g, "");
                                setSkytterId(nextId);
                                setLookupError("");

                                if (nextId === actor.skytterId) {
                                    setResolvedActorId(actor.skytterId);
                                    setSelectedName(actor.name);
                                    setQuery(actor.name);
                                    applyGunClass(actor.gunClass);
                                    return;
                                }

                                setSelectedName("");
                                setQuery("");
                                setGunClass(actor.gunClass);
                            }}
                            onBlur={onSkytterIdBlur}
                            className="mt-1 block w-full rounded-md border border-t-glass-border bg-t-glass-field px-2.5 py-2 text-sm tabular-nums text-t-text"
                        />
                    </label>
                    <div ref={boxRef} className="relative text-xs">
                        <span className="font-medium tracking-wide text-t-text-hint">
                            Navn {isSelf && <span className="text-t-text-muted">(meg)</span>}
                        </span>
                        <input
                            type="text"
                            value={query}
                            placeholder="Søk etter skytter..."
                            onFocus={() => setShowMatches(true)}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setShowMatches(true);
                                setLookupError("");
                            }}
                            className="mt-1 block w-full rounded-md border border-t-glass-border bg-t-glass-field px-2.5 py-2 text-sm text-t-text"
                        />
                        {showMatches && (searching || matches.length > 0) && (
                            <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-t-glass-border bg-background text-sm shadow-lg">
                                {searching && (
                                    <li className="px-3 py-2 text-t-text-tertiary">Søker...</li>
                                )}
                                {!searching &&
                                    matches.map((m) => (
                                        <li key={m.actorId}>
                                            <button
                                                type="button"
                                                onMouseDown={(e) => {
                                                    e.preventDefault();
                                                    void pickMatch(m);
                                                }}
                                                className="block w-full px-3 py-2 text-left hover:bg-t-glass-hover"
                                            >
                                                <span className="text-t-text">{m.displayName}</span>
                                                <span className="ml-1 text-t-text-tertiary">
                                                    ({m.actorId})
                                                    {m.associationName && ` - ${m.associationName}`}
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                            </ul>
                        )}
                    </div>
                </div>
                {lookupError && <p className="text-xs text-t-error">{lookupError}</p>}
                <label className="text-xs">
                    <span className="font-medium tracking-wide text-t-text-hint">Klasse</span>
                    <select
                        value={gunClass}
                        onChange={(e) => setGunClass(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-t-primary/30 bg-transparent px-2.5 py-2 text-sm text-t-text"
                    >
                        {gunClasses.map((gc) => (
                            <option key={gc.CompetenceId} value={gc.CompetenceId}>
                                {gc.CompetenceName}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <div className="mt-3 flex gap-2">
                <button
                    type="button"
                    disabled={submitting || !canConfirm}
                    onClick={() => onConfirm(gunClass, isSelf ? undefined : skytterId)}
                    className="rounded-md bg-t-primary px-4 py-1.5 text-sm font-semibold text-t-primary-fg shadow-sm transition-colors hover:bg-t-primary-hover disabled:opacity-50"
                >
                    {submitting ? "Lagrer..." : "Lagre"}
                </button>
                <button
                    type="button"
                    disabled={submitting}
                    onClick={onCancel}
                    className="rounded-md border border-t-border-cancel px-4 py-1.5 text-sm text-t-text-secondary transition-colors hover:bg-t-glass-hover disabled:opacity-50"
                >
                    Avbryt
                </button>
            </div>
        </div>
    );
};

const SlotRow = ({
    slot,
    actor,
    gunClasses,
    selectedTargetId,
    submitting,
    onSelect,
    onConfirm,
    onCancel,
}: {
    slot: TargetSlot;
    actor: CurrentActor | null;
    gunClasses: GunClass[];
    selectedTargetId: string | null;
    submitting: boolean;
    onSelect: (targetId: string) => void;
    onConfirm: (gunClassCode: string, skytterId?: string) => void;
    onCancel: () => void;
}) => {
    const taken = slot.confirmed || slot.reserved;
    const available = !taken && !slot.actorId;
    const isSelected = selectedTargetId === slot.targetId;

    return (
        <>
            <tr
                className={cn(
                    "border-b border-t-glass-divider transition-colors last:border-b-0",
                    available && !isSelected && "hover:bg-t-glass-hover/50",
                    isSelected && "bg-t-primary/5",
                )}
            >
                <td className="w-9 py-2.5 text-center">
                    <span
                        className={cn(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                            available
                                ? "bg-t-primary/10 text-t-primary"
                                : "bg-t-glass-field text-t-text-hint",
                        )}
                    >
                        {slot.skiveNumber}
                    </span>
                </td>
                <td className="py-2.5 pl-2 text-sm">
                    {taken && slot.actorName && (
                        <span className="text-t-text">{slot.actorName}</span>
                    )}
                    {taken && !slot.actorName && slot.reserved && (
                        <span className="italic text-t-text-muted">Reservert arr.</span>
                    )}
                    {taken && !slot.actorName && !slot.reserved && (
                        <span className="italic text-t-text-muted">Opptatt</span>
                    )}
                    {available && !isSelected && (
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={() => onSelect(slot.targetId)}
                            className="rounded-md bg-t-primary px-3.5 py-1 text-xs font-semibold text-t-primary-fg shadow-sm transition-all hover:bg-t-primary-hover hover:shadow disabled:opacity-50"
                        >
                            Reserver
                        </button>
                    )}
                </td>
            </tr>
            {isSelected && actor && (
                <tr>
                    <td colSpan={2} className="px-0 pb-3 pt-1">
                        <ConfirmForm
                            actor={actor}
                            gunClasses={gunClasses}
                            submitting={submitting}
                            onConfirm={onConfirm}
                            onCancel={onCancel}
                        />
                    </td>
                </tr>
            )}
        </>
    );
};

const isFull = (status: string) => /fullt/i.test(status);

const GroupSection = ({
    group,
    expanded,
    slots,
    actor,
    gunClasses,
    selectedTargetId,
    loading,
    submitting,
    onToggle,
    onSelect,
    onConfirm,
    onCancel,
}: {
    group: TargetGroupSummary;
    expanded: boolean;
    slots: TargetSlot[];
    actor: CurrentActor | null;
    gunClasses: GunClass[];
    selectedTargetId: string | null;
    loading: boolean;
    submitting: boolean;
    onToggle: () => void;
    onSelect: (targetId: string) => void;
    onConfirm: (gunClassCode: string, skytterId?: string) => void;
    onCancel: () => void;
}) => {
    const full = isFull(group.statusText);

    return (
        <div
            className={cn(
                "overflow-hidden rounded-lg border transition-shadow",
                expanded
                    ? "border-t-border-focus shadow-[0_4px_16px_var(--t-glass-shadow)]"
                    : "border-t-glass-border",
            )}
        >
            <button
                type="button"
                onClick={onToggle}
                className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors",
                    expanded ? "bg-t-glass-thead" : "bg-t-glass-inner hover:bg-t-glass-hover",
                )}
            >
                <span className="text-sm font-semibold tabular-nums text-t-text">
                    {group.timeLabel}
                </span>
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        full
                            ? "bg-t-glass-field text-t-text-muted"
                            : "bg-t-primary/10 text-t-primary",
                    )}
                >
                    {group.statusText}
                </span>
                <span className="ml-auto text-xs font-medium text-t-text-hint">
                    {expanded ? "−" : "+"}
                </span>
            </button>

            {expanded && (
                <div className="border-t border-t-glass-divider">
                    {loading && slots.length === 0 && (
                        <div className="flex items-center gap-2 px-4 py-4">
                            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-primary/30 border-t-t-primary" />
                            <span className="text-sm text-t-text-tertiary">Laster skiver...</span>
                        </div>
                    )}
                    {slots.length > 0 && (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-t-glass-divider bg-t-glass-field/50">
                                    <th className="w-9 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-t-text-hint">
                                        #
                                    </th>
                                    <th className="py-1.5 pl-2 text-left text-[10px] font-semibold uppercase tracking-wider text-t-text-hint">
                                        Skytter
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {slots.map((s) => (
                                    <SlotRow
                                        key={s.targetId}
                                        slot={s}
                                        actor={actor}
                                        gunClasses={gunClasses}
                                        selectedTargetId={selectedTargetId}
                                        submitting={submitting}
                                        onSelect={onSelect}
                                        onConfirm={onConfirm}
                                        onCancel={onCancel}
                                    />
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
};

export const EventRegistrationModal = ({
    event,
    detail,
    slots,
    loading,
    submitting,
    onLoadGroup,
    onRegister,
    onClose,
}: ModalProps) => {
    const [exercise, setExercise] = useState<ExerciseOption | null>(null);
    const [expandedGroup, setExpandedGroup] = useState<number | null>(null);
    const [selectedTarget, setSelectedTarget] = useState<string | null>(null);

    const activeExercise =
        exercise ?? (detail?.exercises.length === 1 ? detail.exercises[0] : null);

    const handleExerciseChange = (raw: string) => {
        const ex = detail?.exercises.find((e) => e.raw === raw) ?? null;
        setExercise(ex);
        setExpandedGroup(null);
        setSelectedTarget(null);
    };

    const handleGroupToggle = (group: TargetGroupSummary) => {
        setSelectedTarget(null);
        if (expandedGroup === group.groupId) {
            setExpandedGroup(null);
            return;
        }
        setExpandedGroup(group.groupId);
        onLoadGroup(group.groupId, activeExercise?.exerciseId, activeExercise?.date);
    };

    const handleConfirm = (gunClassCode: string, skytterId?: string) => {
        if (expandedGroup === null || !selectedTarget) return;
        onRegister(
            selectedTarget,
            expandedGroup,
            activeExercise?.exerciseId,
            activeExercise?.date,
            gunClassCode,
            skytterId,
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-6 backdrop-blur-sm sm:items-center sm:p-4 sm:pt-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="mx-4 flex max-h-[85vh] w-full flex-col overflow-hidden rounded-xl border border-t-border-subtle bg-background shadow-[0_24px_48px_rgba(0,0,0,0.15)] sm:mx-0 sm:max-w-xl">
                <div className="flex items-start justify-between px-4 pb-3 pt-3 sm:p-5 sm:pb-4">
                    <div>
                        <h2 className="font-title text-lg font-semibold tracking-tight text-t-text sm:text-xl">
                            {event.name}
                        </h2>
                        <p className="mt-0.5 text-sm text-t-text-secondary">{event.organizer}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-t-glass-hover text-t-text-hint transition-colors hover:text-t-text"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path
                                d="M1 1l12 12M13 1L1 13"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                            />
                        </svg>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-5 sm:px-5">
                    <div className="space-y-4">
                        {loading && !detail && (
                            <div className="flex items-center gap-2 py-6">
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-primary/30 border-t-t-primary" />
                                <span className="text-sm text-t-text-tertiary">
                                    Laster arrangement...
                                </span>
                            </div>
                        )}

                        {detail?.registrationClosed && (
                            <div className="rounded-lg border border-t-error/20 bg-t-error/5 px-4 py-3">
                                <p className="text-sm font-medium text-t-error">
                                    {detail.closedReason ??
                                        "Påmeldingen er stengt for dette arrangementet."}
                                </p>
                            </div>
                        )}

                        {detail && !detail.registrationClosed && (
                            <>
                                {detail.exercises.length > 1 && (
                                    <div>
                                        <label className="text-xs font-semibold uppercase tracking-wider text-t-text-hint">
                                            Velg dag/øvelse
                                        </label>
                                        <select
                                            value={activeExercise?.raw ?? ""}
                                            onChange={(e) => handleExerciseChange(e.target.value)}
                                            className="mt-1.5 w-full rounded-lg border border-t-glass-border bg-t-glass-field px-3 py-2.5 text-sm text-t-text shadow-sm transition-colors focus:border-t-primary/50 focus:outline-none"
                                        >
                                            <option value="">Velg...</option>
                                            {detail.exercises.map((ex) => {
                                                const full = isExerciseFull(ex.name);
                                                return (
                                                    <option
                                                        key={ex.raw}
                                                        value={ex.raw}
                                                        disabled={full}
                                                    >
                                                        {formatExerciseLabel(ex.name, ex.date)}
                                                        {full ? " (fullt)" : ""}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    </div>
                                )}

                                {activeExercise && (
                                    <div className="space-y-2.5">
                                        {detail.targetGroups.map((g) => (
                                            <GroupSection
                                                key={g.groupId}
                                                group={g}
                                                expanded={expandedGroup === g.groupId}
                                                slots={expandedGroup === g.groupId ? slots : []}
                                                actor={detail.currentActor}
                                                gunClasses={detail.gunClassesRegular}
                                                selectedTargetId={selectedTarget}
                                                loading={loading}
                                                submitting={submitting}
                                                onToggle={() => handleGroupToggle(g)}
                                                onSelect={setSelectedTarget}
                                                onConfirm={handleConfirm}
                                                onCancel={() => setSelectedTarget(null)}
                                            />
                                        ))}
                                    </div>
                                )}
                            </>
                        )}

                        {submitting && (
                            <div className="flex items-center gap-2 py-2">
                                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-primary/30 border-t-t-primary" />
                                <span className="text-sm text-t-text-tertiary">Melder på...</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
