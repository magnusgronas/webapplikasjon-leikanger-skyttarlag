"use client";
import { useProfileState } from "@/app/profil/useProfileState";

export default function Page() {
    const { card } = useProfileState();
    if (card === null) return;
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-t-text">Dugnadsoversikt</h3>
                <span className="rounded-full bg-t-primary/10 px-2.5 py-0.5 text-xs font-semibold text-t-primary">
                    {card.completedDugnadCount} utført
                </span>
            </div>

            <div className="rounded-lg border border-t-glass-divider bg-t-glass-active p-4 shadow-sm">
                {card.completedDugnadTasks.length > 0 ? (
                    <div className="space-y-3">
                        {card.completedDugnadTasks.slice(0, 3).map((task) => (
                            <div
                                key={`${task.name}-${task.completedAt}`}
                                className="flex items-center justify-between border-b border-t-glass-divider pb-2 text-sm last:border-0 last:pb-0"
                            >
                                <span className="text-t-text">{task.name}</span>
                                <span className="text-xs text-t-text-secondary">
                                    {task.completedAt}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-sm text-t-text-muted py-2">
                        Ingen registrerte utførte dugnader ennå.
                    </p>
                )}
            </div>
        </div>
    );
}
