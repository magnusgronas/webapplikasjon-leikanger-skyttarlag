import type { MemberCard } from "@/app/profil/data";

interface ProfileHeaderProps {
    card: MemberCard;
}

export function ProfileHeader({ card }: ProfileHeaderProps) {
    return (
        <div className="flex flex-col items-center space-y-3 pt-2 pb-4">
            {card.isAdmin && (
                <span className="rounded-full border border-t-secondary-border bg-t-secondary px-2.5 py-1 text-xs font-semibold text-t-secondary-fg">
                    Administrator
                </span>
            )}
            <div className="flex h-20 w-40 flex-col items-center justify-center rounded-full border border-t-glass-inner-border bg-t-glass-inner shadow-sm backdrop-blur-sm">
                <span className="text-[10px] uppercase tracking-wider text-t-text-secondary">
                    ID
                </span>
                <span className="text-xl font-bold tracking-tight text-t-text">
                    {card.skytterId}
                </span>
            </div>
        </div>
    );
}
