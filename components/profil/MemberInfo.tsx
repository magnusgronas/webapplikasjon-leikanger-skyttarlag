"use client";

import { CARD_FIELDS, type MemberCard } from "@/app/profil/data";
import type { ReactNode } from "react";

interface MemberInfoProps {
    card: MemberCard;
    roleAction?: ReactNode;
}

const formatValue = (key: keyof MemberCard, value: string | number | boolean): string => {
    if (typeof value === "number") {
        return String(value);
    }

    if (typeof value !== "string") {
        return value ? "Ja" : "Nei";
    }

    if (key !== "memberType") return value;
    if (!value) return value;

    return value.charAt(0).toUpperCase() + value.slice(1);
};

export const MemberInfo = ({ card, roleAction }: MemberInfoProps) => (
    <div className="space-y-3">
        <div className="flex items-center justify-center gap-2 flex-wrap">
            <span
                className={
                    card.isAdmin
                        ? "rounded-full border border-t-secondary-border bg-t-secondary px-2.5 py-1 text-[11px] font-semibold text-t-secondary-fg"
                        : "rounded-full border border-t-glass-border bg-t-glass-inner px-2.5 py-1 text-[11px] font-semibold text-t-text-secondary"
                }
            >
                {card.isAdmin ? "Administrator" : "Medlem"}
            </span>
            {roleAction}
        </div>

        <div className="rounded-full border border-t-glass-inner-border bg-t-glass-inner px-4 py-2 text-center backdrop-blur-sm">
            <span className="text-xs text-t-text-secondary">Skytter-ID</span>
            <p className="text-lg font-semibold tracking-tight text-t-text">{card.skytterId}</p>
        </div>

        <div className="space-y-0.5">
            {CARD_FIELDS.filter((f) => f.key !== "skytterId").map(({ key, label }) => (
                <div
                    key={key}
                    className="flex items-baseline justify-between border-b border-t-glass-divider py-2.5"
                >
                    <span className="text-[11px] font-medium text-t-text-secondary">{label}</span>
                    <span className="text-sm text-t-text">
                        {formatValue(
                            key,
                            card[key] === "" || card[key] === null || card[key] === undefined
                                ? "—"
                                : card[key],
                        )}
                    </span>
                </div>
            ))}
        </div>

        <div className="rounded-2xl border border-t-glass-divider bg-t-glass-active px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-medium text-t-text-secondary">
                    Utførte dugnader
                </span>
                <span className="text-sm font-semibold text-t-text">
                    {card.completedDugnadCount}
                </span>
            </div>

            {card.completedDugnadTasks.length > 0 ? (
                <div className="mt-3 space-y-2">
                    {card.completedDugnadTasks.slice(0, 3).map((task) => (
                        <div
                            key={`${task.name}-${task.completedAt}`}
                            className="flex items-center justify-between gap-3 border-t border-t-glass-divider pt-2 text-sm"
                        >
                            <span className="text-t-text">{task.name}</span>
                            <span className="text-t-text-secondary">{task.completedAt}</span>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="mt-2 text-sm text-t-text-muted">
                    Ingen registrerte utførte dugnader ennå.
                </p>
            )}
        </div>
    </div>
);
