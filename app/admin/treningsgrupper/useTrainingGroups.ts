"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lane, Member, Schedule, TrainingGroup } from "./types";
import { useDebounce } from "@/hooks/useDebounce";
import useSWR from "swr";

export function useTrainingGroups() {
    const {
        data: groupsData,
        isLoading: loadingGroups,
        mutate: mutateGroups,
    } = useSWR<{ groups: TrainingGroup[] }>("/api/admin/treningsgruppe");

    const { data: lanes = [], isLoading: loadingLanes } = useSWR<Lane[]>("/api/baner");

    const groups = groupsData?.groups || [];
    const loading = loadingGroups || loadingLanes;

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

    const debouncedSearch = useDebounce(memSearch, 400);

    const { data: searchData, isLoading: isSearching } = useSWR<{ rows: Member[] }>(
        debouncedSearch && debouncedSearch.length >= 2
            ? `/api/admin/medlemmer?query=${encodeURIComponent(debouncedSearch)}`
            : null,
    );

    const foundMembers = searchData?.rows || [];

    const onSearchMembers = async (q: string): Promise<Member[]> => {
        if (q.length < 2) return [];
        try {
            const res = await fetch(`/api/admin/medlemmer?query=${encodeURIComponent(q)}`);
            const data = (await res.json()) as { rows: Member[] };
            return data.rows || [];
        } catch {
            return [];
        }
    };

    const saveMembersAndSchedule = async (
        groupId: number,
        memberIds: string[],
        schedule: Partial<Schedule> | null,
    ) => {
        for (const memberId of memberIds) {
            await fetch(`/api/admin/treningsgruppe/${groupId}/medlemmer`, {
                method: "POST",
                body: JSON.stringify({ member_id: memberId }),
            });
        }
        if (schedule) {
            const schRes = await fetch(`/api/admin/treningsgruppe/${groupId}/treningstid`, {
                method: "POST",
                body: JSON.stringify(schedule),
            });
            if (!schRes.ok) {
                const body = (await schRes.json().catch(() => null)) as { error?: string } | null;
                if (body?.error) toast.error(body.error);
            }
        }
    };

    const handleSaveGroup = async (
        groupData: Partial<TrainingGroup>,
        memberIds: string[],
        schedule: Partial<Schedule> | null,
    ) => {
        try {
            const url = groupData.id
                ? `/api/admin/treningsgruppe/${groupData.id}`
                : "/api/admin/treningsgruppe";

            const groupRes = await fetch(url, {
                method: groupData.id ? "PATCH" : "POST",
                body: JSON.stringify(groupData),
            });

            if (!groupRes.ok) {
                const body = (await groupRes.json().catch(() => null)) as { error?: string } | null;
                if (body?.error === "group_already_exists") {
                    toast.error("En gruppe med dette navnet finnes allerede");
                    return;
                }
                throw new Error();
            }

            const { group: savedGroup } = (await groupRes.json()) as { group: TrainingGroup };

            if (!groupData.id) {
                await saveMembersAndSchedule(savedGroup.id, memberIds, schedule);
            }

            toast.success(groupData.id ? "Gruppe oppdatert" : "Gruppe opprettet");
            setIsGroupSheetOpen(false);
            await mutateGroups();
        } catch {
            toast.error("Lagring feilet");
        }
    };

    const handleDeleteGroup = async (id: number) => {
        const res = await fetch(`/api/admin/treningsgruppe/${id}`, { method: "DELETE" });
        if (res.ok) {
            toast.success("Gruppe slettet");
            await mutateGroups();
        }
    };

    const handleAddMember = async (groupId: number, memberId: string) => {
        const res = await fetch(`/api/admin/treningsgruppe/${groupId}/medlemmer`, {
            method: "POST",
            body: JSON.stringify({ member_id: memberId }),
        });
        if (res.ok) {
            toast.success("Medlem lagt til i gruppe");
            await mutateGroups();
        }
    };

    const handleRemoveMember = async (groupId: number, memberId: string) => {
        const res = await fetch(
            `/api/admin/treningsgruppe/${groupId}/medlemmer?memberId=${memberId}`,
            { method: "DELETE" },
        );
        if (res.ok) {
            toast.success("Medlem fjernet fra gruppe");
            await mutateGroups();
        }
    };

    const handleAddSchedule = async (e: React.FormEvent | React.ChangeEvent) => {
        e.preventDefault();
        if (!activeGroupId) return;
        const res = await fetch(`/api/admin/treningsgruppe/${activeGroupId}/treningstid`, {
            method: "POST",
            body: JSON.stringify(newSchedule),
        });
        if (res.ok) {
            toast.success("Treningstid lagt til");
            setIsScheduleSheetOpen(false);
            await mutateGroups();
        } else {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            toast.error(body?.error || "Kunne ikke legge til treningstid");
        }
    };

    const handleDeleteSchedule = async (groupId: number, id: number) => {
        const res = await fetch(`/api/admin/treningsgruppe/${groupId}/treningstid?id=${id}`, {
            method: "DELETE",
        });
        if (res.ok) {
            toast.success("Treningstid slettet");
            await mutateGroups();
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
