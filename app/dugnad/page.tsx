"use client";

import { useRef } from "react";
import { staticDugnadRepo } from "@/app/dugnad/repo";
import { useDugnadState } from "@/app/dugnad/useDugnadState";
import { DugnadTable } from "@/components/dugnad/DugnadTable";
import { Input } from "@/components/ui/Input";

export default function Page() {
    const {
        query,
        setQuery,
        whenQ,
        setWhenQ,
        filteredRows,
        myRegCnt,
        totalReg,
        actsCount,
        meId,
        meName,
        toggleReg,
        applyFilter,
    } = useDugnadState({ repo: staticDugnadRepo });
    const dateRef = useRef<HTMLInputElement | null>(null);

    const openDate = () => {
        const el = dateRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
        if (!el) return;
        el.showPicker?.();
    };

    return (
        <div className="-mx-4 -mt-4 min-h-[calc(100%+2rem)] app-bg p-3 text-[#2f3338] sm:p-4">
            <div className="mx-auto w-full max-w-280 py-3 sm:py-4">
                <div className="space-y-4 sm:space-y-5">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Dugnad</h1>
                        <p className="mt-1 text-sm text-[#66707a]">Meld deg på oppgaver.</p>
                    </div>

                    <section className="rounded-md border border-white/50 bg-white/48 p-1 backdrop-blur-md shadow-[0_10px_28px_rgba(65,110,158,0.14)]">
                        <div className="flex flex-col md:flex-row md:items-center md:gap-0">
                            <label className="flex min-w-0 flex-col border-b border-[#bfd1e2] px-2.5 py-1 md:flex-[1.15] md:border-r md:border-b-0 md:border-[#a9bfd4]">
                                <span className="text-[11px] font-medium text-[#66707a]">
                                    Oppgave
                                </span>
                                <Input
                                    size="sm"
                                    type="text"
                                    placeholder="Alle oppgaver"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    className="mt-0.5 w-full border-0 bg-transparent px-0 py-0 text-sm text-[#2f3338] shadow-none placeholder:text-[#7f8d99] focus:ring-0"
                                />
                            </label>

                            <label className="flex min-w-0 flex-col px-2.5 py-1 md:flex-1">
                                <span className="text-[11px] font-medium text-[#66707a]">Når</span>
                                <input
                                    ref={dateRef}
                                    type="date"
                                    value={whenQ}
                                    onChange={(e) => setWhenQ(e.target.value)}
                                    onFocus={openDate}
                                    onClick={openDate}
                                    onTouchStart={openDate}
                                    onKeyDown={(e) => {
                                        if (
                                            (e.key === "Backspace" || e.key === "Delete") &&
                                            whenQ
                                        ) {
                                            setWhenQ("");
                                        }
                                    }}
                                    aria-label="Velg dato"
                                    className="hide-date-icon mt-0.5 w-full border-0 bg-transparent px-0 py-0 text-sm text-[#2f3338] shadow-none placeholder:text-[#7f8d99] focus:ring-0 md:w-46"
                                />
                            </label>

                            <div className="hidden items-center px-1 md:flex md:w-auto md:py-0.5">
                                <button
                                    type="button"
                                    onClick={applyFilter}
                                    className="rounded-md border border-[#8f7648] bg-[#9d8557] px-5 py-2 text-[13px] font-semibold text-[#f7f3e9] transition-colors hover:bg-[#8f7648]"
                                >
                                    Søk
                                </button>
                            </div>
                        </div>
                    </section>

                    <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                        <p className="text-sm text-[#5f6973]">
                            Totalt antall påmeldte:{" "}
                            <span className="font-semibold text-[#2d3338]">{totalReg}</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-white/55 bg-white/52 px-3 py-1.5 text-sm text-[#5f6973] backdrop-blur-sm">
                                Påmeldt{" "}
                                <span className="font-semibold text-[#2d3338]">{myRegCnt}</span> av{" "}
                                {actsCount}
                            </span>
                            <button className="rounded-lg border border-[#8f7648] bg-[#9d8557] px-4 py-2 text-sm font-medium text-[#f7f3e9]">
                                + Ny oppgave
                            </button>
                        </div>
                    </div>

                    <DugnadTable
                        rows={filteredRows}
                        meId={meId}
                        meName={meName}
                        onToggle={toggleReg}
                    />
                </div>
            </div>
        </div>
    );
}
