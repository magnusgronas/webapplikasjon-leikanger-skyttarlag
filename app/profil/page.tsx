"use client";

import { useProfileState } from "@/app/profil/useProfileState";
import { CARD_FIELDS, type MemberCard } from "@/app/profil/data";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const formatValue = (key: keyof MemberCard, value: string | number | boolean): string => {
    if (typeof value === "number") return String(value);
    if (typeof value !== "string") return value ? "Ja" : "Nei";
    if (key !== "memberType") return value;
    if (!value) return value;
    return value.charAt(0).toUpperCase() + value.slice(1);
};

export default function ProfileDetails() {
    const { card } = useProfileState();

    if (!card)
        return (
            <div className="flex flex-col gap-2">
                <Skeleton className="rounded-lg p-4 shadow-sm h-65" />
                <Skeleton className="rounded-lg w-46 h-10" />
            </div>
        );

    return (
        <div className="flex flex-col gap-2">
            <div className="rounded-lg border border-t-glass-divider bg-t-glass-inner p-4 shadow-sm">
                <div className="divide-y divide-t-glass-divider">
                    {CARD_FIELDS.filter((f) => f.key !== "skytterId").map(({ key, label }) => (
                        <div
                            key={key}
                            className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                        >
                            <span className="text-[12px] text-t-text-secondary">{label}</span>

                            {/* Her legger vi inn unntaket for klasse: */}
                            <div className="text-sm font-medium text-t-text text-right">
                                {key === "klasse" ? (
                                    <div className="flex flex-col leading-tight gap-1">
                                        <div>
                                            <span className="text-[12px] font-normal text-t-text-secondary mr-2 rounded-md bg-t-glass-inner px-2.75">
                                                ute:
                                            </span>
                                            <span>{card.klasse || "—"}</span>
                                        </div>
                                        <div>
                                            <span className="text-[12px] font-normal text-t-text-secondary mr-2 rounded-md bg-t-glass-inner px-2">
                                                inne:
                                            </span>
                                            <span>{card.klasseInne || "—"}</span>
                                        </div>
                                    </div>
                                ) : (
                                    formatValue(
                                        key,
                                        card[key] === "" ||
                                            card[key] === null ||
                                            card[key] === undefined
                                            ? "—"
                                            : card[key],
                                    )
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <Button className="w-fit" asChild>
                <Link href="https://mittdfs.no/personalia/">
                    Rediger informasjon
                    <ExternalLink className="inline-block h-4 w-4" />
                </Link>
            </Button>
        </div>
    );
}
