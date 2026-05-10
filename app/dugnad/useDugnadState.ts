"use client";

import { useMemo, useState } from "react";
import type { VolunteerTasksPayload } from "@/app/dugnad/data";
import { type AdminTaskFilter, matchesTaskFilter } from "@/lib/dugnad/task-filter";
import type { TaskMutationInput } from "@/lib/dugnad/task-mutation";
import useSWR from "swr";

const EMPTY_PAYLOAD: VolunteerTasksPayload = {
    currentMember: { id: "", name: "Deg", isAdmin: false },
    rows: [],
};

const SERVER_ERROR_MESSAGES = new Map<string, string>([
    ["task_full", "Oppgaven er full."],
    ["task_completed", "Oppgaven er allerede utført."],
    ["task_not_found", "Fant ikke oppgaven."],
    ["not_authenticated", "Du er ikke logget inn."],
    ["admin_required", "Bare administrator kan endre dugnadoppgaver."],
    ["invalid_title", "Oppgavenavn må ha minst 2 tegn."],
    ["invalid_description", "Beskrivelse må ha minst 2 tegn."],
    ["invalid_deadline", "Ugyldig fristdato."],
    ["invalid_workload", "Arbeidsmengde må være et heltall på 0 eller mer."],
    ["invalid_max_participants", "Maks antall må være et heltall større enn 0."],
    ["invalid_completion_state", "Ugyldig fullføringsstatus."],
    ["task_update_failed", "Kunne ikke oppdatere oppgaven."],
    ["task_delete_failed", "Kunne ikke slette oppgaven."],
    ["task_complete_failed", "Kunne ikke markere oppgaven som utført."],
    ["task_reopen_failed", "Kunne ikke åpne oppgaven igjen."],
]);

const getServerErrorMessage = (errorCode: string | undefined, fallback: string): string => {
    if (!errorCode) return fallback;
    return SERVER_ERROR_MESSAGES.get(errorCode) ?? fallback;
};

export const useDugnadState = () => {
    const {
        data: payload = EMPTY_PAYLOAD,
        error: swrError,
        isLoading: loading,
        mutate,
    } = useSWR<VolunteerTasksPayload>("/api/dugnad/tasks");

    const [query, setQuery] = useState("");
    const [deadlineQuery, setDeadlineQuery] = useState("");
    const [adminTaskFilter, setAdminTaskFilter] = useState<AdminTaskFilter>("active");
    const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
    const [adminActionTaskId, setAdminActionTaskId] = useState<string | null>(null);
    const [creatingTask, setCreatingTask] = useState(false);
    const [loadError, setLoadError] = useState("");

    const errorCode = useMemo(() => {
        if (!swrError) return "";
        if (swrError.status === 401) return "not_authenticated";
        return swrError.info?.error ?? "fetch_failed";
    }, [swrError]);

    const authError = errorCode === "not_authenticated";
    const currentError =
        loadError ||
        (errorCode && errorCode !== "not_authenticated"
            ? getServerErrorMessage(errorCode, "Kunne ikke laste dugnadoppgaver.")
            : "");

    const toggleRegistration = async (taskId: string) => {
        setLoadError("");
        setPendingTaskId(taskId);

        try {
            const response = await fetch(`/api/dugnad/tasks/${taskId}/toggle`, { method: "POST" });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: string } | null;
                setLoadError(getServerErrorMessage(body?.error, "Kunne ikke oppdatere påmelding."));
                return;
            }

            await mutate();
        } catch {
            setLoadError("Nettverksfeil ved oppdatering av påmelding.");
        } finally {
            setPendingTaskId(null);
        }
    };

    const createTask = async (input: TaskMutationInput): Promise<boolean> => {
        setLoadError("");
        setCreatingTask(true);

        try {
            const response = await fetch("/api/dugnad/tasks", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(input),
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: string } | null;
                setLoadError(getServerErrorMessage(body?.error, "Kunne ikke opprette oppgave."));
                return false;
            }

            await mutate();
            return true;
        } catch {
            setLoadError("Nettverksfeil ved oppretting av oppgave.");
            return false;
        } finally {
            setCreatingTask(false);
        }
    };

    const updateTask = async (taskId: string, input: TaskMutationInput): Promise<boolean> => {
        setLoadError("");
        setAdminActionTaskId(taskId);

        try {
            const response = await fetch(`/api/dugnad/tasks/${taskId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(input),
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: string } | null;
                setLoadError(getServerErrorMessage(body?.error, "Kunne ikke oppdatere oppgave."));
                return false;
            }

            await mutate();
            return true;
        } catch {
            setLoadError("Nettverksfeil ved oppdatering av oppgave.");
            return false;
        } finally {
            setAdminActionTaskId(null);
        }
    };

    const deleteTask = async (taskId: string): Promise<boolean> => {
        setLoadError("");
        setAdminActionTaskId(taskId);

        try {
            const response = await fetch(`/api/dugnad/tasks/${taskId}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: string } | null;
                setLoadError(getServerErrorMessage(body?.error, "Kunne ikke slette oppgave."));
                return false;
            }

            await mutate();
            return true;
        } catch {
            setLoadError("Nettverksfeil ved sletting av oppgave.");
            return false;
        } finally {
            setAdminActionTaskId(null);
        }
    };

    const setTaskCompletion = async (taskId: string, completed: boolean): Promise<boolean> => {
        setLoadError("");
        setAdminActionTaskId(taskId);

        try {
            const response = await fetch(`/api/dugnad/tasks/${taskId}/completion`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ completed }),
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as { error?: string } | null;
                setLoadError(
                    getServerErrorMessage(
                        body?.error,
                        completed
                            ? "Kunne ikke markere oppgaven som utført."
                            : "Kunne ikke åpne oppgaven igjen.",
                    ),
                );
                return false;
            }

            await mutate();
            return true;
        } catch {
            setLoadError(
                completed
                    ? "Nettverksfeil ved fullføring av oppgave."
                    : "Nettverksfeil ved gjenåpning av oppgave.",
            );
            return false;
        } finally {
            setAdminActionTaskId(null);
        }
    };

    const refreshing = pendingTaskId !== null || adminActionTaskId !== null;

    const rows = payload.rows;
    const currentMember = payload.currentMember;
    const isAdmin = currentMember.isAdmin;

    const filteredRows = useMemo(
        () =>
            rows.filter(({ task, members }) => {
                const textFilter = query.trim().toLowerCase();
                const dateFilter = deadlineQuery;

                const matchesText =
                    task.name.toLowerCase().includes(textFilter) ||
                    task.description.toLowerCase().includes(textFilter) ||
                    members.some((member) => member.name.toLowerCase().includes(textFilter));

                const matchesDate = dateFilter === "" || task.deadline === dateFilter;

                return (
                    matchesText &&
                    matchesDate &&
                    matchesTaskFilter(isAdmin, adminTaskFilter, task.isCompleted, task.deadline)
                );
            }),
        [adminTaskFilter, deadlineQuery, isAdmin, query, rows],
    );

    const myRegistrationCount = useMemo(
        () => filteredRows.filter((row) => row.isRegistered).length,
        [filteredRows],
    );

    const totalRegistrations = useMemo(
        () => filteredRows.reduce((sum, row) => sum + row.registrationsCount, 0),
        [filteredRows],
    );

    return {
        query,
        setQuery,
        deadlineQuery,
        setDeadlineQuery,
        adminTaskFilter,
        setAdminTaskFilter,
        filteredRows,
        loading,
        refreshing,
        pendingTaskId,
        adminActionTaskId,
        authError,
        loadError: currentError,
        myRegistrationCount,
        totalRegistrations,
        taskCount: filteredRows.length,
        currentMemberId: currentMember.id,
        currentMemberName: currentMember.name,
        isAdmin: currentMember.isAdmin,
        toggleRegistration,
        createTask,
        updateTask,
        deleteTask,
        setTaskCompletion,
        creatingTask,
        refresh: mutate,
    };
};
