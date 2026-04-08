"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { CARD_FIELDS, type MemberCard } from "@/app/profil/data";

const formatValue = (key: keyof MemberCard, value: string | number | boolean): string => {
    if (typeof value === "number") return String(value);
    if (typeof value !== "string") return value ? "Ja" : "Nei";
    if (key !== "memberType") return value;
    if (!value) return value;
    return value.charAt(0).toUpperCase() + value.slice(1);
};

export default function ProfilOversikt() {
    const { card } = useProfileState();

    if (!card) return null;

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-t-text">Medlemsdetaljer</h3>
                <div className="rounded-lg border border-t-glass-divider bg-t-glass-inner p-4 shadow-sm">
                    <div className="divide-y divide-t-glass-divider">
                        {CARD_FIELDS.filter((f) => f.key !== "skytterId").map(({ key, label }) => (
                            <div
                                key={key}
                                className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                            >
                                <span className="text-[12px] text-t-text-secondary">{label}</span>
                                <span className="text-sm font-medium text-t-text">
                                    {formatValue(
                                        key,
                                        card[key] === "" ||
                                            card[key] === null ||
                                            card[key] === undefined
                                            ? "—"
                                            : card[key],
                                    )}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

        </div>
    );
}
