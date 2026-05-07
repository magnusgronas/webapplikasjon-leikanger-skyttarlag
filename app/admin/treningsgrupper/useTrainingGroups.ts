"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Lane, Member, Schedule, TrainingGroup } from "./types";
import { useDebounce } from "@/hooks/useDebounce";

export function useTrainingGroups() {
    const [groups, setGroups] = useState<TrainingGroup[]>([]);
    const [lanes, setLanes] = useState<Lane[]>([]);
    const [loading, setLoading] = useState(true);

    const [isGroupSheetOpen, setIsGroupSheetOpen] = useState(false);
    const [isBasicEditOpen, setIsBasicEditOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<Partial<TrainingGroup> | null>(null);
    const [isScheduleSheetOpen, setIsScheduleSheetOpen] = useState(false);
    const [activeGroupId, setActiveGroupId] = useState<number | null>(null);

    const [newSchedule, setNewSchedule] = useState<Partial<Schedule>>({
        day_of_week: 1,
        target_start: 1,
        target_end: 1,
    });
    const [memSearch, setMemSearch] = useState("");
    const [foundMembers, setFoundMembers] = useState<Member[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const debouncedSearch = useDebounce(memSearch, 400);

    const fetchGroups = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/treningsgruppe");
            const data = (await res.json()) as { groups: TrainingGroup[] };
            setGroups(data.groups || []);
        } catch {
            toast.error("Kunne ikke hente grupper");
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchLanes = useCallback(async () => {
        try {
            const res = await fetch("/api/baner");
            const data = (await res.json()) as Lane[];
            setLanes(data || []);
        } catch {
            toast.error("Kunne ikke hente baner");
        }
    }, []);

    useEffect(() => {
        void fetchGroups();
        void fetchLanes();
    }, [fetchGroups, fetchLanes]);

    const onSearchMembers = useCallback(async (q: string): Promise<Member[]> => {
        if (q.length < 2) return [];
        try {
            const res = await fetch(`/api/admin/medlemmer?query=${encodeURIComponent(q)}`);
            const data = (await res.json()) as { rows: Member[] };
            return data.rows || [];
        } catch {
            return [];
        }
    }, []);

    useEffect(() => {
        const runSearch = async () => {
            if (debouncedSearch) {
                setIsSearching(true);
                const results = await onSearchMembers(debouncedSearch);
                setFoundMembers(results);
                setIsSearching(false);
            } else {
                setFoundMembers([]);
            }
        };
        void runSearch();
    }, [debouncedSearch, onSearchMembers]);

    const handleSaveGroup = async (
        groupData: Partial<TrainingGroup>,
        memberIds: string[],
        schedule: Partial<Schedule> | null,
    ) => {
        try {
            const method = groupData.id ? "PATCH" : "POST";
            const url = groupData.id
                ? `/api/admin/treningsgruppe/${groupData.id}`
                : "/api/admin/treningsgruppe";

            const groupRes = await fetch(url, {
                method,
                body: JSON.stringify(groupData),
            });

            if (!groupRes.ok) throw new Error();
            const { group: savedGroup } = (await groupRes.json()) as { group: TrainingGroup };

            if (!groupData.id) {
                for (const memberId of memberIds) {
                    await fetch(`/api/admin/treningsgruppe/${savedGroup.id}/medlemmer`, {
                        method: "POST",
                        body: JSON.stringify({ member_id: memberId }),
                    });
                }
                if (schedule) {
                    await fetch(`/api/admin/treningsgruppe/${savedGroup.id}/treningstid`, {
                        method: "POST",
                        body: JSON.stringify(schedule),
                    });
                }
            }

            toast.success(groupData.id ? "Gruppe oppdatert" : "Gruppe opprettet");
            setIsGroupSheetOpen(false);
            void fetchGroups();
        } catch {
            toast.error("Lagring feilet");
        }
    };

    const handleDeleteGroup = async (id: number) => {
        const res = await fetch(`/api/admin/treningsgruppe/${id}`, { method: "DELETE" });
        if (res.ok) {
            toast.success("Gruppe slettet");
            void fetchGroups();
        }
    };

    const handleAddMember = async (groupId: number, memberId: string) => {
        const res = await fetch(`/api/admin/treningsgruppe/${groupId}/medlemmer`, {
            method: "POST",
            body: JSON.stringify({ member_id: memberId }),
        });
        if (res.ok) {
            toast.success("Medlem lagt til i gruppe");
            void fetchGroups();
        }
    };

    const handleRemoveMember = async (groupId: number, memberId: string) => {
        const res = await fetch(
            `/api/admin/treningsgruppe/${groupId}/medlemmer?memberId=${memberId}`,
            { method: "DELETE" },
        );
        if (res.ok) {
            toast.success("Medlem fjernet fra gruppe");
            void fetchGroups();
        }
    };

    const handleAddSchedule = async (e: React.ChangeEvent) => {
        e.preventDefault();
        if (!activeGroupId) return;
        const res = await fetch(`/api/admin/treningsgruppe/${activeGroupId}/treningstid`, {
            method: "POST",
            body: JSON.stringify(newSchedule),
        });
        if (res.ok) {
            toast.success("Treningstid lagt til");
            setIsScheduleSheetOpen(false);
            void fetchGroups();
        }
    };

    const handleDeleteSchedule = async (groupId: number, id: number) => {
        const res = await fetch(`/api/admin/treningsgruppe/${groupId}/treningstid?id=${id}`, {
            method: "DELETE",
        });
        if (res.ok) {
            toast.success("Treningstid slettet");
            void fetchGroups();
        }
    };

    return {
        groups,
        lanes,
        loading,
        isGroupSheetOpen,
        setIsGroupSheetOpen,
        isBasicEditOpen,
        setIsBasicEditOpen,
        editingGroup,
        setEditingGroup,
        isScheduleSheetOpen,
        setIsScheduleSheetOpen,
        activeGroupId,
        setActiveGroupId,
        newSchedule,
        setNewSchedule,
        memSearch,
        setMemSearch,
        foundMembers,
        isSearching,
        onSearchMembers,
        handleSaveGroup,
        handleDeleteGroup,
        handleAddMember,
        handleRemoveMember,
        handleAddSchedule,
        handleDeleteSchedule,
    };
}
