"use client";

import { useEventState } from "@/app/arrangement/useEventState";
import type { EventTab } from "@/app/arrangement/data";
import { EventList } from "@/components/arrangement/EventList";
import { EventRegistrationModal } from "@/components/arrangement/EventRegistrationModal";

const TABS: { value: EventTab; label: string }[] = [
    { value: "all", label: "Alle" },
    { value: "mine", label: "Mine" },
];

export default function Page() {
    const state = useEventState();

    return (
        <div className="-mx-4 -mt-4 min-h-[calc(100%+2rem)] app-bg p-3 text-t-text-body sm:p-4">
            <div className="mx-auto w-full max-w-280 py-3 sm:py-4">
                <div className="space-y-4 sm:space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                            Arrangement
                        </h1>
                        <p className="mt-1 text-sm text-t-text-secondary">
                            Meld deg på stevner og andre arrangement.
                        </p>
                    </div>

                    <section className="rounded-md border border-t-glass-border bg-t-glass p-1 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                        <div className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center sm:gap-4">
                            <div className="inline-flex rounded-full border border-t-glass-inner-border bg-t-glass-inner p-1 backdrop-blur-sm">
                                {TABS.map((t) => (
                                    <button
                                        key={t.value}
                                        type="button"
                                        onClick={() => state.setTab(t.value)}
                                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                            state.tab === t.value
                                                ? "bg-t-primary text-t-primary-fg"
                                                : "text-t-text-tertiary hover:bg-t-glass-hover"
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 text-sm">
                                <label className="flex items-center gap-1 text-t-text-secondary">
                                    Fra
                                    <input
                                        type="date"
                                        value={state.dateFrom}
                                        onChange={(e) => state.setDateFrom(e.target.value)}
                                        className="rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text"
                                    />
                                </label>
                                <label className="flex items-center gap-1 text-t-text-secondary">
                                    Til
                                    <input
                                        type="date"
                                        value={state.dateTo}
                                        onChange={(e) => state.setDateTo(e.target.value)}
                                        className="rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text"
                                    />
                                </label>
                            </div>
                        </div>
                    </section>

                    {state.error && <p className="text-sm text-t-error">{state.error}</p>}

                    <EventList
                        events={state.events}
                        loading={state.loading}
                        submitting={state.submitting}
                        onRegister={state.openRegistration}
                        onUnregister={state.unregister}
                    />

                    {state.selectedEvent && (
                        <EventRegistrationModal
                            event={state.selectedEvent}
                            detail={state.eventDetail}
                            slots={state.slots}
                            loading={state.loadingDetail}
                            submitting={state.submitting}
                            onLoadGroup={state.loadGroup}
                            onRegister={state.register}
                            onClose={state.closeModal}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
