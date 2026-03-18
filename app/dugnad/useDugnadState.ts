"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { VolunteerTasksPayload } from "@/app/dugnad/data";
import type { TaskMutationInput } from "@/lib/dugnad/task-mutation";

type AdminTaskFilter = "active" | "archived" | "all";

const EMPTY_PAYLOAD: VolunteerTasksPayload = {
    currentMember: { id: "", name: "Deg", isAdmin: false },
    rows: [],
};

const isVolunteerTasksPayload = (value: unknown): value is VolunteerTasksPayload => {
    if (typeof value !== "object" || value === null) return false;
    const candidate = value as Partial<VolunteerTasksPayload>;
    return Boolean(candidate.currentMember && Array.isArray(candidate.rows));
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
    const [query, setQuery] = useState("");
    const [deadlineQuery, setDeadlineQuery] = useState("");
    const [adminTaskFilter, setAdminTaskFilter] = useState<AdminTaskFilter>("active");
    const [payload, setPayload] = useState<VolunteerTasksPayload>(EMPTY_PAYLOAD);
    const [loading, setLoading] = useState(true);
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
    const [adminActionTaskId, setAdminActionTaskId] = useState<string | null>(null);
    const [creatingTask, setCreatingTask] = useState(false);
    const [authError, setAuthError] = useState(false);
    const [loadError, setLoadError] = useState("");

    const applyOptimisticToggle = useCallback((taskId: string, status: "added" | "removed") => {
        setPayload((prev) => {
            const nextRows = prev.rows.map((row) => {
                if (row.task.id !== taskId) return row;

                const memberId = prev.currentMember.id;
                const memberName = prev.currentMember.name;

                const nextMembers =
                    status === "added"
                        ? row.members.some((member) => member.id === memberId)
                            ? row.members
                            : [...row.members, { id: memberId, name: memberName }]
                        : row.members.filter((member) => member.id !== memberId);

                return {
                    ...row,
                    members: nextMembers,
                    registrationsCount: nextMembers.length,
                    isRegistered: status === "added",
                };
            });

            return {
                ...prev,
                rows: nextRows,
            };
        });
    }, []);

    const handleFailedResponse = useCallback(
        async (
            response: Response,
            fallbackMessage: string,
            options?: { clearPayloadOnAuthError?: boolean },
        ): Promise<boolean> => {
            if (response.status === 401) {
                setAuthError(true);
                if (options?.clearPayloadOnAuthError) {
                    setPayload(EMPTY_PAYLOAD);
                }

                return true;
            }

            if (response.ok) {
                return false;
            }

            const body = (await response.json().catch(() => null)) as { error?: string } | null;
            setLoadError(getServerErrorMessage(body?.error, fallbackMessage));
            return true;
        },
        [],
    );

    const refresh = useCallback(
        async (options?: { silent?: boolean }) => {
            if (!options?.silent) {
                setLoading(true);
            }
            setLoadError("");
            setAuthError(false);

            try {
                const response = await fetch("/api/dugnad/tasks", { cache: "no-store" });

                const failed = await handleFailedResponse(
                    response,
                    "Kunne ikke laste dugnadoppgaver.",
                    { clearPayloadOnAuthError: true },
                );

                if (failed) {
                    return;
                }

                const data: unknown = await response.json();
                if (!isVolunteerTasksPayload(data)) {
                    setLoadError("Ugyldig svar fra server.");
                    return;
                }

                setPayload(data);
            } catch {
                setLoadError("Nettverksfeil ved henting av dugnadoppgaver.");
            } finally {
                if (!options?.silent) {
                    setLoading(false);
                }

                setHasLoadedOnce(true);
            }
        },
        [handleFailedResponse],
    );

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const toggleRegistration = async (taskId: string) => {
        setLoadError("");
        setPendingTaskId(taskId);

        try {
            const response = await fetch(`/api/dugnad/tasks/${taskId}/toggle`, { method: "POST" });

            const failed = await handleFailedResponse(response, "Kunne ikke oppdatere påmelding.");
            if (failed) {
                return;
            }

            const body = (await response.json().catch(() => null)) as { status?: string } | null;
            if (body?.status === "added" || body?.status === "removed") {
                applyOptimisticToggle(taskId, body.status);
            }

            void refresh({ silent: true });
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

            const failed = await handleFailedResponse(response, "Kunne ikke opprette oppgave.");
            if (failed) {
                return false;
            }

            await refresh({ silent: true });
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

            const failed = await handleFailedResponse(response, "Kunne ikke oppdatere oppgave.");
            if (failed) {
                return false;
            }

            await refresh({ silent: true });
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

            const failed = await handleFailedResponse(response, "Kunne ikke slette oppgave.");
            if (failed) {
                return false;
            }

            await refresh({ silent: true });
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

            const failed = await handleFailedResponse(
                response,
                completed
                    ? "Kunne ikke markere oppgaven som utført."
                    : "Kunne ikke åpne oppgaven igjen.",
            );
            if (failed) {
                return false;
            }

            await refresh({ silent: true });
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

    const initialLoading = loading && !hasLoadedOnce;
    const refreshing = pendingTaskId !== null || adminActionTaskId !== null;

    const rows = payload.rows;
    const currentMember = payload.currentMember;
    const isAdmin = currentMember.isAdmin;

    const filteredRows = useMemo(
        () =>
            rows.filter(({ task, members }) => {
                const textFilter = query.trim().toLowerCase();
                const dateFilter = deadlineQuery;
                const today = new Date().toISOString().slice(0, 10);
                const isArchived = task.isCompleted || task.deadline < today;

                const matchesText =
                    task.name.toLowerCase().includes(textFilter) ||
                    task.description.toLowerCase().includes(textFilter) ||
                    members.some((member) => member.name.toLowerCase().includes(textFilter));

                const matchesDate = dateFilter === "" || task.deadline === dateFilter;
                const matchesAdminFilter = isAdmin
                    ? adminTaskFilter === "all"
                        ? true
                        : adminTaskFilter === "archived"
                          ? isArchived
                          : !isArchived
                    : !isArchived;

                return matchesText && matchesDate && matchesAdminFilter;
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
        loading: initialLoading,
        refreshing,
        pendingTaskId,
        adminActionTaskId,
        authError,
        loadError,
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
        refresh,
    };
};
