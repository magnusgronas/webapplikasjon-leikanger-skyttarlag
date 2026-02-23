"use client";

import { CARD_FIELDS, type MemberCard } from "@/app/profil/data";

interface MemberInfoProps {
    card: MemberCard;
}

export const MemberInfo = ({ card }: MemberInfoProps) => (
    <div className="space-y-3">
        <div className="rounded-full border border-white/55 bg-white/52 px-4 py-2 text-center backdrop-blur-sm">
            <span className="text-xs text-[#66707a]">Skytter-ID</span>
            <p className="text-lg font-semibold tracking-tight text-[#2d3338]">
                {card.skytterId}
            </p>
        </div>

        <div className="space-y-0.5">
            {CARD_FIELDS.filter((f) => f.key !== "skytterId").map(({ key, label }) => (
                <div
                    key={key}
                    className="flex items-baseline justify-between border-b border-white/40 py-2.5"
                >
                    <span className="text-[11px] font-medium text-[#66707a]">{label}</span>
                    <span className="text-sm text-[#2d3338]">{card[key] || "—"}</span>
                </div>
            ))}
        </div>
    </div>
);