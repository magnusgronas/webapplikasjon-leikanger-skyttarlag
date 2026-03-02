"use client";

import { CARD_FIELDS, type MemberCard } from "@/app/profil/data";

interface MemberInfoProps {
    card: MemberCard;
}

const formatValue = (key: keyof MemberCard, value: string): string => {
    if (key !== "memberType") return value;
    if (!value) return value;

    return value.charAt(0).toUpperCase() + value.slice(1);
};

export const MemberInfo = ({ card }: MemberInfoProps) => (
    <div className="space-y-3">
        {card.isAdmin && (
            <div className="flex justify-center">
                <span className="rounded-full border border-[#b7c9b2] bg-[#eaf1e8] px-2.5 py-1 text-[11px] font-semibold text-[#60705f]">
                    Administrator
                </span>
            </div>
        )}

        <div className="rounded-full border border-white/55 bg-white/52 px-4 py-2 text-center backdrop-blur-sm">
            <span className="text-xs text-[#66707a]">Skytter-ID</span>
            <p className="text-lg font-semibold tracking-tight text-[#2d3338]">{card.skytterId}</p>
        </div>

        <div className="space-y-0.5">
            {CARD_FIELDS.filter((f) => f.key !== "skytterId").map(({ key, label }) => (
                <div
                    key={key}
                    className="flex items-baseline justify-between border-b border-white/40 py-2.5"
                >
                    <span className="text-[11px] font-medium text-[#66707a]">{label}</span>
                    <span className="text-sm text-[#2d3338]">
                        {formatValue(key, card[key] || "—")}
                    </span>
                </div>
            ))}
        </div>
    </div>
);
