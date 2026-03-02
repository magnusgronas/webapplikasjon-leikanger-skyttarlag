"use client";

import { type FormEvent, useState } from "react";
import type { Task } from "@/app/dugnad/data";
import type { TaskMutationInput } from "@/lib/dugnad/task-mutation";

interface UseTaskEditorStateArgs {
    createTask: (input: TaskMutationInput) => Promise<boolean>;
    updateTask: (taskId: string, input: TaskMutationInput) => Promise<boolean>;
    deleteTask: (taskId: string) => Promise<boolean>;
}

const INITIAL_WORKLOAD = "2";
const INITIAL_MAX_PARTICIPANTS = "1";

const toTaskInput = (values: {
    title: string;
    description: string;
    deadline: string;
    workload: string;
    maxParticipants: string;
}): TaskMutationInput => ({
    title: values.title,
    description: values.description,
    deadline: values.deadline,
    workload: Number(values.workload),
    maxParticipants: Number(values.maxParticipants),
});

export const useTaskEditorState = ({
    createTask,
    updateTask,
    deleteTask,
}: UseTaskEditorStateArgs) => {
    const [showCreateTask, setShowCreateTask] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [newDeadline, setNewDeadline] = useState("");
    const [newWorkload, setNewWorkload] = useState(INITIAL_WORKLOAD);
    const [newMaxParticipants, setNewMaxParticipants] = useState(INITIAL_MAX_PARTICIPANTS);

    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editDeadline, setEditDeadline] = useState("");
    const [editWorkload, setEditWorkload] = useState(INITIAL_WORKLOAD);
    const [editMaxParticipants, setEditMaxParticipants] = useState(INITIAL_MAX_PARTICIPANTS);

    const resetCreateTaskForm = () => {
        setNewTitle("");
        setNewDescription("");
        setNewDeadline("");
        setNewWorkload(INITIAL_WORKLOAD);
        setNewMaxParticipants(INITIAL_MAX_PARTICIPANTS);
    };

    const cancelEditTask = () => {
        setEditingTask(null);
        setEditTitle("");
        setEditDescription("");
        setEditDeadline("");
        setEditWorkload(INITIAL_WORKLOAD);
        setEditMaxParticipants(INITIAL_MAX_PARTICIPANTS);
    };

    const submitCreateTask = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const created = await createTask(
            toTaskInput({
                title: newTitle,
                description: newDescription,
                deadline: newDeadline,
                workload: newWorkload,
                maxParticipants: newMaxParticipants,
            }),
        );

        if (!created) return;

        resetCreateTaskForm();
        setShowCreateTask(false);
    };

    const startEditTask = (task: Task) => {
        setShowCreateTask(false);
        setEditingTask(task);
        setEditTitle(task.name);
        setEditDescription(task.description);
        setEditDeadline(task.deadline);
        setEditWorkload(String(task.workload));
        setEditMaxParticipants(String(task.maxParticipants));
    };

    const submitEditTask = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!editingTask) return;

        const updated = await updateTask(
            editingTask.id,
            toTaskInput({
                title: editTitle,
                description: editDescription,
                deadline: editDeadline,
                workload: editWorkload,
                maxParticipants: editMaxParticipants,
            }),
        );

        if (!updated) return;
        cancelEditTask();
    };

    const handleDeleteTask = async (task: Task) => {
        const shouldDelete = window.confirm(`Slette oppgaven "${task.name}"?`);
        if (!shouldDelete) return;

        await deleteTask(task.id);
        if (editingTask?.id === task.id) {
            cancelEditTask();
        }
    };

    return {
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
    };
};
