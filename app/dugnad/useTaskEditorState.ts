"use client";

import { type FormEvent, useState } from "react";
import type { Task } from "@/app/dugnad/data";
import type { TaskMutationInput } from "@/lib/dugnad/task-mutation";

interface UseTaskEditorStateArgs {
    createTask: (input: TaskMutationInput) => Promise<boolean>;
    updateTask: (taskId: string, input: TaskMutationInput) => Promise<boolean>;
    deleteTask: (taskId: string) => Promise<boolean>;
}

const INITIAL_ESTIMATED_HOURS = "2";
const INITIAL_DIFFICULTY = "2";
const INITIAL_MAX_PARTICIPANTS = "1";

const toDifficulty = (value: string): 1 | 2 | 3 => {
    const n = Number(value);
    return n === 1 || n === 2 || n === 3 ? n : 2;
};

const toTaskInput = (values: {
    title: string;
    description: string;
    deadline: string;
    estimatedHours: string;
    difficulty: string;
    maxParticipants: string;
}): TaskMutationInput => {
    const estimatedHours = Math.floor(Number(values.estimatedHours));
    const difficulty = toDifficulty(values.difficulty);
    const workload = estimatedHours * difficulty;

    return {
        title: values.title,
        description: values.description,
        deadline: values.deadline,
        estimatedHours,
        difficulty,
        workload,
        maxParticipants: Number(values.maxParticipants),
    };
};

export const useTaskEditorState = ({
    createTask,
    updateTask,
    deleteTask,
}: UseTaskEditorStateArgs) => {
    const [showCreateTask, setShowCreateTask] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [newDeadline, setNewDeadline] = useState("");
    const [newEstimatedHours, setNewEstimatedHours] = useState(INITIAL_ESTIMATED_HOURS);
    const [newDifficulty, setNewDifficulty] = useState<string>(INITIAL_DIFFICULTY);
    const [newMaxParticipants, setNewMaxParticipants] = useState(INITIAL_MAX_PARTICIPANTS);

    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editDeadline, setEditDeadline] = useState("");
    const [editEstimatedHours, setEditEstimatedHours] = useState(INITIAL_ESTIMATED_HOURS);
    const [editDifficulty, setEditDifficulty] = useState<string>(INITIAL_DIFFICULTY);
    const [editMaxParticipants, setEditMaxParticipants] = useState(INITIAL_MAX_PARTICIPANTS);

    const resetCreateTaskForm = () => {
        setNewTitle("");
        setNewDescription("");
        setNewDeadline("");
        setNewEstimatedHours(INITIAL_ESTIMATED_HOURS);
        setNewDifficulty(INITIAL_DIFFICULTY);
        setNewMaxParticipants(INITIAL_MAX_PARTICIPANTS);
    };

    const cancelEditTask = () => {
        setEditingTask(null);
        setEditTitle("");
        setEditDescription("");
        setEditDeadline("");
        setEditEstimatedHours(INITIAL_ESTIMATED_HOURS);
        setEditDifficulty(INITIAL_DIFFICULTY);
        setEditMaxParticipants(INITIAL_MAX_PARTICIPANTS);
    };

    const submitCreateTask = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const created = await createTask(
            toTaskInput({
                title: newTitle,
                description: newDescription,
                deadline: newDeadline,
                estimatedHours: newEstimatedHours,
                difficulty: newDifficulty,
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
        setEditEstimatedHours(String(task.estimatedHours));
        setEditDifficulty(String(task.difficulty));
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
                estimatedHours: editEstimatedHours,
                difficulty: editDifficulty,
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
        newEstimatedHours,
        setNewEstimatedHours,
        newDifficulty,
        setNewDifficulty,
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
        editEstimatedHours,
        setEditEstimatedHours,
        editDifficulty,
        setEditDifficulty,
        editMaxParticipants,
        setEditMaxParticipants,
        startEditTask,
        cancelEditTask,
        submitEditTask,
        handleDeleteTask,
    };
};
