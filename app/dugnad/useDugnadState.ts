"use client";

import { useEffect, useMemo, useState } from "react";
import { isPerson, type Row } from "@/app/dugnad/data";
import type { DugnadRepo } from "@/app/dugnad/repo";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";

const MOBILE_QUERY = "(max-width: 767px)";

interface UseDugnadStateArgs {
    repo: DugnadRepo;
}

interface ProfileName {
    name: string;
}

const isProfileName = (value: unknown): value is ProfileName => {
    if (typeof value !== "object" || value === null) return false;
    const candidate = value as { name?: unknown };
    return typeof candidate.name === "string" && candidate.name.trim().length > 0;
};

export const useDugnadState = ({ repo }: UseDugnadStateArgs) => {
    const [query, setQuery] = useState("");
    const [whenQ, setWhenQ] = useState("");
    const [qFilter, setQFilter] = useState("");
    const [whenFilter, setWhenFilter] = useState("");
    const [regs, setRegs] = useState(() => repo.regs());
    const isMobile = useMediaQuery(MOBILE_QUERY);

    const currUser = repo.currUser();
    const acts = repo.acts();
    const [meName, setMeName] = useState(currUser.name);

    useEffect(() => {
        let mounted = true;

        const loadProfileName = async () => {
            try {
                const res = await fetch("/api/profile");
                if (!res.ok) return;

                const data: unknown = await res.json();
                if (mounted && isProfileName(data)) {
                    setMeName(data.name.trim());
                }
            } catch {
                // Keep fallback static name when profile is unavailable.
            }
        };

        void loadProfileName();

        return () => {
            mounted = false;
        };
    }, []);

    const toggleReg = (actId: string) => {
        setRegs((prev) => {
            const next = new Map(prev);
            const cur = next.get(actId) ?? [];
            const isReg = cur.includes(currUser.id);

            next.set(actId, isReg ? cur.filter((id) => id !== currUser.id) : [...cur, currUser.id]);

            return next;
        });
    };

    const rows: Row[] = useMemo(
        () =>
            acts.map((act) => {
                const ids = regs.get(act.id) ?? [];
                const people = ids.map((id) => repo.personById(id)).filter(isPerson);
                const regCnt = people.length;
                const isReg = ids.includes(currUser.id);

                return { act, people, regCnt, isReg };
            }),
        [acts, currUser.id, regs, repo],
    );

    const filteredRows = useMemo(
        () =>
            rows.filter(({ act, people }) => {
                const q = (isMobile ? query : qFilter).trim().toLowerCase();
                const when = isMobile ? whenQ : whenFilter;

                const matchesQuery =
                    act.name.toLowerCase().includes(q) ||
                    act.description.toLowerCase().includes(q) ||
                    people.some((p) => p.name.toLowerCase().includes(q));
                const matchesWhen = when === "" || act.date === when;

                return matchesQuery && matchesWhen;
            }),
        [isMobile, qFilter, query, rows, whenFilter, whenQ],
    );

    const myRegCnt = useMemo(() => rows.filter((r) => r.isReg).length, [rows]);
    const totalReg = useMemo(() => rows.reduce((sum, row) => sum + row.regCnt, 0), [rows]);

    const applyFilter = () => {
        setQFilter(query);
        setWhenFilter(whenQ);
    };

    return {
        query,
        setQuery,
        whenQ,
        setWhenQ,
        isMobile,
        filteredRows,
        myRegCnt,
        totalReg,
        actsCount: acts.length,
        meId: currUser.id,
        meName,
        toggleReg,
        applyFilter,
    };
};
