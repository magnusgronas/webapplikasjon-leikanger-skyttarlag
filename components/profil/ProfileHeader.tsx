import type { MemberCard } from "@/app/profil/data";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/tw";
import Image from "next/image";
import { useState } from "react";

interface ProfileHeaderProps {
    card: MemberCard;
}

const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
};

export function ProfileHeader({ card }: ProfileHeaderProps) {
    const [imageError, setLoadedError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);

    return (
        <div className="flex items-center gap-5 pt-2 pb-6">
            <div className="relative flex h-20 w-20 shrink-0 flex-col items-center justify-center overflow-hidden rounded-full border border-t-glass-inner-border bg-t-glass-inner shadow-sm backdrop-blur-sm">
                {imageLoading && !imageError && (
                    <Skeleton className="absolute inset-0 h-full w-full rounded-full bg-t-glass-divider" />
                )}
                {!imageError ? (
                    <Image
                        src="/api/profile/image"
                        alt={`Profilbilde av ${card.name}`}
                        fill
                        unoptimized
                        className={cn(
                            "object-cover transition-all duration-800",
                            imageLoading ? "opacity-0" : "opacity-100",
                        )}
                        onLoad={() => setImageLoading(false)}
                        onError={() => {
                            setImageLoading(false);
                            setLoadedError(true);
                        }}
                    />
                ) : (
                    <span className="text-2xl font-semibold tracking-tight text-t-text-secondary">
                        {getInitials(card.name)}
                    </span>
                )}
            </div>

            <div className="flex flex-col">
                <div className="flex flex-row gap-3">
                    <h2 className="text-xl font-bold tracking-tight text-t-text sm:text-2xl">
                        {card.name}
                    </h2>
                    {card.isAdmin && (
                        <span className="inline-flex items-center rounded-full border border-t-secondary-border bg-t-secondary px-2.5 py-1 my-1 text-xs font-semibold text-t-secondary-fg shadow-sm">
                            Administrator
                        </span>
                    )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-md border border-t-glass-inner-border bg-t-glass-inner px-2.5 py-1 text-sm font-medium text-t-text-secondary shadow-sm">
                        Skytter-ID:{" "}
                        <span className="ml-1 font-semibold text-t-text font-mono">
                            {card.skytterId}
                        </span>
                    </span>
                </div>
            </div>
        </div>
    );
}
