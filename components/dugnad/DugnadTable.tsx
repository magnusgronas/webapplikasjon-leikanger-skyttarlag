"use client";

import { useState } from "react";
import { type RegLevel, type Row, getRegLevel } from "@/app/dugnad/data";
import { cn } from "@/lib/utils/tw";

interface DugnadTableProps {
    rows: Row[];
    meId: string;
    meName: string;
    onToggle: (actId: string) => void;
}

const REG_UI: Record<RegLevel, { chip: string; label: string }> = {
    missing: {
        chip: "bg-[#efe9e8] text-[#766462]",
        label: "Mangler folk",
    },
    few: {
        chip: "bg-[#f0eee8] text-[#6f6857]",
        label: "Trenger flere",
    },
    covered: {
        chip: "bg-[#e8eeec] text-[#5f6973]",
        label: "Full",
    },
};

export const DugnadTable = ({ rows, meId, meName, onToggle }: DugnadTableProps) => {
    const [openId, setOpenId] = useState<string | null>(null);

    const toggleOpen = (actId: string) => {
        setOpenId((prev) => (prev === actId ? null : actId));
    };

    return (
        <div className="overflow-hidden rounded-md bg-white/44 backdrop-blur-md shadow-[0_14px_34px_rgba(63,106,153,0.16)]">
            <div className="overflow-x-auto">
                <table className="w-full bg-transparent text-left lg:min-w-245">
                    <thead className="bg-white/50">
                        <tr className="text-xs font-medium tracking-wide text-[#66707a]">
                            <th className="py-3.5 pl-4 pr-3">Når</th>
                            <th className="py-3.5 px-3">Oppgave</th>
                            <th className="hidden py-3.5 px-3 text-center lg:table-cell">Status</th>
                            <th className="py-3.5 px-3 text-center">Belastning</th>
                            <th className="py-3.5 pl-3 pr-4" />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.length > 0 ? (
                            rows.map(({ act, people, regCnt, isReg }) => {
                                const regLevel = getRegLevel(regCnt);
                                const status = REG_UI[regLevel];
                                const isFull = regLevel === "covered";
                                const disableSignup = !isReg && isFull;
                                const isOpen = openId === act.id;

                                return (
                                    <tr
                                        key={act.id}
                                        onClick={() => toggleOpen(act.id)}
                                        className={cn(
                                            "cursor-pointer border-t border-[#bfd1e2] align-top transition-colors",
                                            "hover:bg-white/34",
                                            isOpen && "bg-white/40",
                                        )}
                                    >
                                        <td className="py-4 pl-4 pr-3 align-top">
                                            <p className="text-sm text-[#5f6973]">{act.day}</p>
                                            <p className="mt-0.5 text-xs text-[#86919c]">
                                                {act.from} - {act.to}
                                            </p>
                                        </td>
                                        <td className="py-4 px-3">
                                            <p className="font-medium text-[#2d3338]">{act.name}</p>
                                            <p className="mt-0.5 text-sm text-[#68737e]">
                                                {act.description}
                                            </p>

                                            <div className="mt-2 md:hidden">
                                                <span
                                                    className={cn(
                                                        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                                                        status.chip,
                                                    )}
                                                >
                                                    {status.label}
                                                </span>
                                            </div>

                                            {isOpen && (
                                                <div className="mt-3 border-t border-white/50 pt-2.5">
                                                    <p className="text-[11px] font-medium text-[#6a737d]">
                                                        Påmeldte medlemmer
                                                    </p>
                                                    <div className="mt-1.5 flex flex-wrap items-center text-sm text-[#5f6973]">
                                                        {people.length > 0 ? (
                                                            people.map((p, idx) => (
                                                                <span
                                                                    key={p.id}
                                                                    className={cn(
                                                                        "leading-5",
                                                                        idx > 0 &&
                                                                            "ml-2 border-l border-[#c8d0d8] pl-2",
                                                                        p.id === meId &&
                                                                            "font-medium text-[#46535d]",
                                                                    )}
                                                                >
                                                                    {p.id === meId ? meName : p.name}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-sm text-[#95a0ab]">
                                                                Ingen påmeldte
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                        <td className="hidden py-4 px-3 text-center lg:table-cell">
                                            <span
                                                className={cn(
                                                    "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                                                    status.chip,
                                                )}
                                            >
                                                {status.label}
                                            </span>
                                        </td>
                                        <td className="py-4 px-3 text-center">
                                            <span
                                                className={cn(
                                                    "text-sm font-medium",
                                                    regCnt > 0
                                                        ? "text-[#2d3338]"
                                                        : "text-[#95a0ab]",
                                                )}
                                            >
                                                {regCnt}
                                            </span>
                                        </td>
                                        <td className="py-4 pl-3 pr-4 text-right">
                                            <div
                                                className="flex items-center justify-end gap-2"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <span className="text-xs text-[#7a838d]">
                                                    {isOpen ? "▾" : "▸"}
                                                </span>
                                                <button
                                                    onClick={() => onToggle(act.id)}
                                                    disabled={disableSignup}
                                                    className={cn(
                                                        "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
                                                        disableSignup &&
                                                            "cursor-not-allowed border border-[#d0d7de] bg-[#eef2f5] text-[#98a3ad]",
                                                        !disableSignup && isReg
                                                            ? "border border-[#b7c9b2] bg-[#eaf1e8] text-[#60705f] hover:bg-[#dfe9dc]"
                                                            : !disableSignup
                                                              ? "cursor-pointer border border-[#8f7648] bg-[#9d8557] text-[#f7f3e9] hover:bg-[#8f7648]"
                                                              : "",
                                                    )}
                                                >
                                                    {isReg ? "Påmeldt" : isFull ? "Full" : "+"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="hidden cursor-pointer rounded-lg border border-white/55 bg-white/58 px-2.5 py-1.5 text-xs font-semibold text-[#5f6973] lg:inline-flex"
                                                    aria-label={`Handlinger for ${act.name}`}
                                                >
                                                    ...
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={5} className="py-16 text-center text-[#95a0ab]">
                                    Ingen treff funnet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div aria-hidden className="table-tail hidden h-24 xl:block" />
        </div>
    );
};
