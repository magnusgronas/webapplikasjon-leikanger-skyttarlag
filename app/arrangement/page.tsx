"use client";

import { useState } from "react";
import { useEventState } from "@/app/arrangement/useEventState";
import { EventList } from "@/components/arrangement/EventList";
import { EventRegistrationModal } from "@/components/arrangement/EventRegistrationModal";
import type { FilterOption } from "@/lib/dfs/parse-calendar";

const renderFilterOptions = (options: FilterOption[]) => {
    const hasDistricts = options.some((o) => o.type === "district");
    if (!hasDistricts) {
        return options.map((o) => (
            <option key={o.value} value={o.value}>
                {o.name}
            </option>
        ));
    }

    const groups: Array<{ district: FilterOption | null; teams: FilterOption[] }> = [];
    for (const o of options) {
        if (o.type === "district") groups.push({ district: o, teams: [] });
        else if (groups.length) groups[groups.length - 1].teams.push(o);
        else groups.push({ district: null, teams: [o] });
    }

    return groups.map((g, i) => (
        <optgroup key={g.district?.value ?? `orphan-${i}`} label={g.district?.name ?? "Andre"}>
            {g.district && <option value={g.district.value}>Hele {g.district.name}</option>}
            {g.teams.map((t) => (
                <option key={t.value} value={t.value}>
                    {t.name}
                </option>
            ))}
        </optgroup>
    ));
};

type State = ReturnType<typeof useEventState>;

const DateRangeInput = ({ state, className }: { state: State; className?: string }) => (
    <div className={className ?? "flex items-center gap-2 text-sm text-t-text-tertiary"}>
        <input
            type="date"
            aria-label="Fra dato"
            value={state.dateFrom}
            onChange={(e) => state.setDateFrom(e.target.value)}
            className="flex-1 rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text sm:flex-none"
        />
        <span className="text-t-text-hint">–</span>
        <input
            type="date"
            aria-label="Til dato"
            value={state.dateTo}
            onChange={(e) => state.setDateTo(e.target.value)}
            className="flex-1 rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text sm:flex-none"
        />
    </div>
);

const RegionSelect = ({ state, className }: { state: State; className?: string }) => {
    const f = state.filters.find((x) => x.name === "gunRegionId");
    return (
        <select
            value={state.gunRegionId}
            onChange={(e) => state.setGunRegionId(e.target.value)}
            disabled={!f}
            className={
                className ??
                "rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text disabled:opacity-50"
            }
        >
            <option value="">{f ? `Alle ${f.label.toLowerCase()}` : "Alle samlag"}</option>
            {f && renderFilterOptions(f.options)}
        </select>
    );
};

const ExerciseSelect = ({ state, className }: { state: State; className?: string }) => {
    const f = state.filters.find((x) => x.name === "exercise");
    return (
        <select
            value={state.exercise}
            onChange={(e) => state.setExercise(e.target.value)}
            disabled={!f}
            className={
                className ??
                "rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text disabled:opacity-50"
            }
        >
            <option value="">{f ? `Alle ${f.label.toLowerCase()}` : "Alle stevnetyper"}</option>
            {f?.options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.name}
                </option>
            ))}
        </select>
    );
};

const StatusSelect = ({ state, className }: { state: State; className?: string }) => (
    <select
        value={state.statusFilter}
        onChange={(e) => state.setStatusFilter(e.target.value)}
        className={
            className ??
            "rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text"
        }
    >
        <option value="all">Alle statuser</option>
        <option value="open">Åpen for påmelding</option>
        <option value="pending">Ikke åpnet</option>
        <option value="phone">Telefon</option>
        <option value="closed">Stengt</option>
    </select>
);

const MobileFilterField = ({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) => (
    <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-t-text-hint">
            {label}
        </label>
        <div className="mt-1.5">{children}</div>
    </div>
);

const LocalEventsToggle = ({ state, className }: { state: State; className?: string }) => (
    <label className={className ?? "flex items-center gap-2 text-sm text-t-text-secondary"}>
        <input
            type="checkbox"
            checked={state.includeLocalEvents}
            onChange={(e) => state.setIncludeLocalEvents(e.target.checked)}
            className="h-4 w-4 rounded border-t-glass-border accent-t-primary"
        />
        Vis interne stevner
    </label>
);

export default function Page() {
    const state = useEventState();
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const activeFilterCount =
        (state.gunRegionId ? 1 : 0) +
        (state.exercise ? 1 : 0) +
        (state.statusFilter !== "all" ? 1 : 0) +
        (state.includeLocalEvents ? 1 : 0);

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

                    <section className="sm:hidden rounded-lg border border-t-glass-border bg-t-glass backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                        <div className="space-y-2 p-3">
                            <input
                                type="search"
                                value={state.search}
                                onChange={(e) => state.setSearch(e.target.value)}
                                placeholder="Søk stevne eller arrangør..."
                                className="w-full rounded-md border border-t-glass-border bg-t-glass-field px-3 py-2 text-sm text-t-text placeholder:text-t-text-hint"
                            />
                            <div className="flex gap-2">
                                <div className="inline-flex flex-1 rounded-full border border-t-glass-inner-border bg-t-glass-inner p-1 backdrop-blur-sm">
                                    {(
                                        [
                                            ["all", "Alle", () => state.setNearMe(false)],
                                            [
                                                "near",
                                                state.geoLoading ? "Henter..." : "Nær",
                                                () => state.setNearMe(!state.nearMe),
                                            ],
                                            ["mine", "Mine", () => state.setNearMe(false)],
                                        ] as const
                                    ).map(([id, label, extra]) => {
                                        const active =
                                            id === "near"
                                                ? state.nearMe
                                                : state.tab === id && !state.nearMe;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                disabled={id === "near" && state.geoDenied}
                                                onClick={() => {
                                                    extra();
                                                    if (id !== "near") state.setTab(id);
                                                }}
                                                className={`flex-1 rounded-full px-2 py-1 text-sm transition-colors disabled:opacity-40 ${
                                                    active
                                                        ? "bg-t-primary text-t-primary-fg"
                                                        : "text-t-text-tertiary"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileFiltersOpen(true)}
                                    className="relative rounded-md border border-t-glass-border bg-t-glass-inner px-3 py-1.5 text-sm text-t-text"
                                >
                                    Filter
                                    {activeFilterCount > 0 && (
                                        <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-t-primary px-1.5 text-xs font-semibold text-t-primary-fg">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>
                    </section>

                    <section className="hidden sm:block rounded-lg border border-t-glass-border bg-t-glass backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)]">
                        <div className="flex flex-wrap items-center gap-3 p-3">
                            <div className="inline-flex rounded-full border border-t-glass-inner-border bg-t-glass-inner p-1 backdrop-blur-sm">
                                <button
                                    type="button"
                                    onClick={() => {
                                        state.setTab("all");
                                        state.setNearMe(false);
                                    }}
                                    className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                        state.tab === "all" && !state.nearMe
                                            ? "bg-t-primary text-t-primary-fg"
                                            : "text-t-text-tertiary hover:bg-t-glass-hover"
                                    }`}
                                >
                                    Alle
                                </button>
                                <button
                                    type="button"
                                    disabled={state.geoDenied}
                                    onClick={() => state.setNearMe(!state.nearMe)}
                                    className={`rounded-full px-3 py-1 text-sm transition-colors disabled:opacity-40 ${
                                        state.nearMe
                                            ? "bg-t-primary text-t-primary-fg"
                                            : "text-t-text-tertiary hover:bg-t-glass-hover"
                                    }`}
                                >
                                    {state.geoLoading ? "Henter..." : "N\u00e6r meg"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        state.setTab("mine");
                                        state.setNearMe(false);
                                    }}
                                    className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                        state.tab === "mine" && !state.nearMe
                                            ? "bg-t-primary text-t-primary-fg"
                                            : "text-t-text-tertiary hover:bg-t-glass-hover"
                                    }`}
                                >
                                    Mine
                                </button>
                            </div>

                            <DateRangeInput state={state} />

                            <input
                                type="search"
                                value={state.search}
                                onChange={(e) => state.setSearch(e.target.value)}
                                placeholder="Søk stevne eller arrangør..."
                                className="ml-auto w-64 rounded border border-t-glass-border bg-transparent px-2 py-1 text-sm text-t-text placeholder:text-t-text-hint"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 border-t border-t-glass-divider px-3 py-2.5">
                            <RegionSelect state={state} />
                            <ExerciseSelect state={state} />
                            <StatusSelect state={state} />
                            <LocalEventsToggle state={state} className="ml-auto flex items-center gap-2 text-sm text-t-text-secondary" />
                        </div>
                    </section>

                    {mobileFiltersOpen && (
                        <div
                            className="fixed inset-0 z-50 flex items-end bg-black/50 sm:hidden"
                            onClick={(e) =>
                                e.target === e.currentTarget && setMobileFiltersOpen(false)
                            }
                        >
                            <div className="w-full rounded-t-2xl border-t border-t-glass-border bg-background p-4 shadow-[0_-8px_24px_rgba(0,0,0,0.2)]">
                                <div className="mb-4 flex items-center justify-between">
                                    <h2 className="font-title text-lg font-semibold text-t-text">
                                        Filter
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => setMobileFiltersOpen(false)}
                                        className="rounded-full bg-t-glass-hover p-2 text-t-text-hint"
                                        aria-label="Lukk"
                                    >
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 14 14"
                                            fill="none"
                                        >
                                            <path
                                                d="M1 1l12 12M13 1L1 13"
                                                stroke="currentColor"
                                                strokeWidth="1.5"
                                                strokeLinecap="round"
                                            />
                                        </svg>
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <MobileFilterField label="Dato">
                                        <DateRangeInput
                                            state={state}
                                            className="flex items-center gap-2 text-sm text-t-text-tertiary"
                                        />
                                    </MobileFilterField>

                                    <MobileFilterField label="Krets / Samlag">
                                        <RegionSelect
                                            state={state}
                                            className="w-full rounded-md border border-t-glass-border bg-t-glass-field px-3 py-2 text-sm text-t-text disabled:opacity-50"
                                        />
                                    </MobileFilterField>

                                    <MobileFilterField label="Stevnetype">
                                        <ExerciseSelect
                                            state={state}
                                            className="w-full rounded-md border border-t-glass-border bg-t-glass-field px-3 py-2 text-sm text-t-text disabled:opacity-50"
                                        />
                                    </MobileFilterField>

                                    <MobileFilterField label="Status">
                                        <StatusSelect
                                            state={state}
                                            className="w-full rounded-md border border-t-glass-border bg-t-glass-field px-3 py-2 text-sm text-t-text"
                                        />
                                    </MobileFilterField>

                                    <LocalEventsToggle state={state} />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setMobileFiltersOpen(false)}
                                    disabled={state.loading}
                                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-t-primary py-2.5 text-sm font-medium text-t-primary-fg disabled:opacity-70"
                                >
                                    {state.loading ? (
                                        <>
                                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-primary-fg/40 border-t-t-primary-fg" />
                                            Laster stevner...
                                        </>
                                    ) : (
                                        `Vis ${state.events.length} stevner`
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {state.error && <p className="text-sm text-t-error">{state.error}</p>}

                    <EventList
                        events={state.events}
                        loading={state.loading}
                        submitting={state.submitting}
                        distanceMap={state.distanceMap}
                        userCoord={state.userCoord}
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
