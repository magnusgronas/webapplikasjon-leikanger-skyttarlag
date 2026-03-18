"use client";

import { useRef } from "react";
import { useDugnadState } from "@/app/dugnad/useDugnadState";
import { DugnadTable } from "@/components/dugnad/DugnadTable";
import { TaskEditorCard } from "@/components/dugnad/TaskEditorCard";
import { Input } from "@/components/ui/DugnadInput";
import { useTaskEditorState } from "./useTaskEditorState";

export default function Page() {
    const {
        query,
        setQuery,
        deadlineQuery,
        setDeadlineQuery,
        adminTaskFilter,
        setAdminTaskFilter,
        filteredRows,
        myRegistrationCount,
        totalRegistrations,
        taskCount,
        currentMemberId,
        currentMemberName,
        isAdmin,
        toggleRegistration,
        createTask,
        updateTask,
        deleteTask,
        setTaskCompletion,
        creatingTask,
        loading,
        refreshing,
        pendingTaskId,
        adminActionTaskId,
        authError,
        loadError,
    } = useDugnadState();
    const dateRef = useRef<HTMLInputElement | null>(null);
    const {
        showCreateTask,
        setShowCreateTask,
        newTitle,
        setNewTitle,
        newDescription,
        setNewDescription,
        newDeadline,
        setNewDeadline,
        newWorkload,
        setNewWorkload,
        newMaxParticipants,
        setNewMaxParticipants,
        resetCreateTaskForm,
        submitCreateTask,
        editingTask,
        editTitle,
        setEditTitle,
        editDescription,
        setEditDescription,
        editDeadline,
        setEditDeadline,
        editWorkload,
        setEditWorkload,
        editMaxParticipants,
        setEditMaxParticipants,
        startEditTask,
        cancelEditTask,
        submitEditTask,
        handleDeleteTask,
    } = useTaskEditorState({
        createTask,
        updateTask,
        deleteTask,
    });

    const openDate = () => {
        const el = dateRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
        if (!el) return;
        try {
            el.showPicker?.();
        } catch {}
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
                                <div className="relative mt-0.5">
                                    <Input
                                        size="sm"
                                        type="text"
                                        placeholder="Alle oppgaver"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        className="w-full border-0 bg-transparent px-0 py-0 pr-6 text-sm text-[#2f3338] shadow-none placeholder:text-[#7f8d99] focus:ring-0"
                                    />
                                    {query && (
                                        <button
                                            type="button"
                                            onClick={() => setQuery("")}
                                            aria-label="Tøm oppgavefilter"
                                            className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full px-1 text-xs font-semibold text-[#7a838d] hover:text-[#4f5963]"
                                        >
                                            x
                                        </button>
                                    )}
                                </div>
                            </label>

                            <label className="flex min-w-0 flex-col px-2.5 py-1 md:flex-1">
                                <span className="text-[11px] font-medium text-[#66707a]">
                                    Frist
                                </span>
                                <div className="relative mt-0.5 md:w-46">
                                    <input
                                        ref={dateRef}
                                        type="date"
                                        value={deadlineQuery}
                                        onChange={(e) => setDeadlineQuery(e.target.value)}
                                        onClick={openDate}
                                        onKeyDown={(e) => {
                                            if (
                                                (e.key === "Backspace" || e.key === "Delete") &&
                                                deadlineQuery
                                            ) {
                                                setDeadlineQuery("");
                                            } else if (e.key === "Enter" || e.key === " ") {
                                                openDate();
                                            }
                                        }}
                                        aria-label="Velg dato"
                                        className="hide-date-icon w-full border-0 bg-transparent px-0 py-0 pr-6 text-sm text-[#2f3338] shadow-none placeholder:text-[#7f8d99] focus:ring-0"
                                    />
                                    {deadlineQuery && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setDeadlineQuery("");
                                            }}
                                            aria-label="Tøm fristfilter"
                                            className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full px-1 text-xs font-semibold text-[#7a838d] hover:text-[#4f5963]"
                                        >
                                            x
                                        </button>
                                    )}
                                </div>
                            </label>
                        </div>
                    </section>

                    <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                        {loading ? (
                            <div className="h-5 w-[11.5rem] animate-pulse rounded bg-white/58" />
                        ) : (
                            <p className="text-sm text-[#5f6973] transition-opacity duration-200">
                                Totalt antall påmeldte:{" "}
                                <span className="font-semibold text-[#2d3338]">
                                    {totalRegistrations}
                                </span>
                            </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                            {loading ? (
                                <span className="h-8 w-[7.5rem] animate-pulse rounded-full bg-white/58" />
                            ) : (
                                <>
                                    <span className="rounded-full border border-white/55 bg-white/52 px-3 py-1.5 text-sm text-[#5f6973] backdrop-blur-sm transition-opacity duration-200">
                                        Påmeldt{" "}
                                        <span className="font-semibold text-[#2d3338]">
                                            {myRegistrationCount}
                                        </span>{" "}
                                        av {taskCount}
                                    </span>

                                    {isAdmin && (
                                        <div className="inline-flex rounded-full border border-white/55 bg-white/52 p-1 backdrop-blur-sm">
                                            {[
                                                { value: "active", label: "Aktive" },
                                                { value: "archived", label: "Arkiv" },
                                                { value: "all", label: "Alle" },
                                            ].map((option) => {
                                                const selected = adminTaskFilter === option.value;
                                                return (
                                                    <button
                                                        key={option.value}
                                                        type="button"
                                                        onClick={() =>
                                                            setAdminTaskFilter(
                                                                option.value as
                                                                    | "active"
                                                                    | "archived"
                                                                    | "all",
                                                            )
                                                        }
                                                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                                            selected
                                                                ? "bg-[#9d8557] text-[#f7f3e9]"
                                                                : "text-[#5f6973] hover:bg-white/65"
                                                        }`}
                                                    >
                                                        {option.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            )}
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        cancelEditTask();
                                        setShowCreateTask((prev) => !prev);
                                    }}
                                    className="rounded-lg border border-[#8f7648] bg-[#9d8557] px-4 py-2 text-sm font-medium text-[#f7f3e9]"
                                >
                                    {showCreateTask ? "Lukk" : "+ Ny oppgave"}
                                </button>
                            )}
                        </div>
                    </div>

                    {isAdmin && showCreateTask && (
                        <TaskEditorCard
                            heading="Ny dugnadsoppgave"
                            titleValue={newTitle}
                            descriptionValue={newDescription}
                            deadlineValue={newDeadline}
                            workloadValue={newWorkload}
                            maxParticipantsValue={newMaxParticipants}
                            submitting={creatingTask}
                            submitLabel="Opprett oppgave"
                            submittingLabel="Lagrer..."
                            onTitleChange={setNewTitle}
                            onDescriptionChange={setNewDescription}
                            onDeadlineChange={setNewDeadline}
                            onWorkloadChange={setNewWorkload}
                            onMaxParticipantsChange={setNewMaxParticipants}
                            onSubmit={submitCreateTask}
                            onCancel={() => {
                                resetCreateTaskForm();
                                setShowCreateTask(false);
                            }}
                        />
                    )}

                    {isAdmin && editingTask && (
                        <TaskEditorCard
                            heading="Rediger oppgave"
                            titleValue={editTitle}
                            descriptionValue={editDescription}
                            deadlineValue={editDeadline}
                            workloadValue={editWorkload}
                            maxParticipantsValue={editMaxParticipants}
                            submitting={adminActionTaskId === editingTask.id}
                            submitLabel="Lagre endringer"
                            submittingLabel="Lagrer..."
                            onTitleChange={setEditTitle}
                            onDescriptionChange={setEditDescription}
                            onDeadlineChange={setEditDeadline}
                            onWorkloadChange={setEditWorkload}
                            onMaxParticipantsChange={setEditMaxParticipants}
                            onSubmit={submitEditTask}
                            onCancel={cancelEditTask}
                        />
                    )}

                    {loading && <p className="text-sm text-[#5f6973]">Laster dugnadoppgaver...</p>}
                    {refreshing && !loading && (
                        <p className="text-xs text-[#7a838d]">Oppdaterer listen...</p>
                    )}

                    {authError && (
                        <p className="text-sm text-[#c44a3a]">Du må logge inn for å se dugnad.</p>
                    )}

                    {loadError && <p className="text-sm text-[#c44a3a]">{loadError}</p>}

                    <DugnadTable
                        rows={filteredRows}
                        meId={currentMemberId}
                        meName={currentMemberName}
                        isAdmin={isAdmin}
                        loading={loading}
                        pendingTaskId={pendingTaskId}
                        adminActionTaskId={adminActionTaskId}
                        onAdminEdit={startEditTask}
                        onAdminDelete={handleDeleteTask}
                        onAdminToggleComplete={(task) =>
                            setTaskCompletion(task.id, !task.isCompleted)
                        }
                        onToggle={toggleRegistration}
                    />
                </div>
            </div>
        </div>
    );
}
