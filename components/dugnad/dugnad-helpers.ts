import {
    type RegistrationLevel,
    type Task,
    type TaskRow,
    getRegistrationLevel,
} from "@/app/dugnad/data";

const REG_UI: Record<RegistrationLevel, { chip: string; label: string }> = {
    missing: {
        chip: "bg-t-status-missing text-t-status-missing-fg",
        label: "Mangler folk",
    },
    few: {
        chip: "bg-t-status-few text-t-status-few-fg",
        label: "Trenger flere",
    },
    covered: {
        chip: "bg-t-status-covered text-t-status-covered-fg",
        label: "Full",
    },
};

export const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
    1: "Lett",
    2: "Middels",
    3: "Tungt",
};

export const formatTaskEffort = (task: Task): string =>
    `${task.estimatedHours} t · ${DIFFICULTY_LABEL[task.difficulty]}`;

export const formatDeadline = (iso: string): string => {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
};

export const isPastDeadline = (iso: string): boolean => iso < new Date().toISOString().slice(0, 10);

export const getStatus = (task: Task, regLevel: RegistrationLevel) => {
    if (task.isCompleted) {
        return { chip: "bg-t-status-completed text-t-status-completed-fg", label: "Utført" };
    }
    if (isPastDeadline(task.deadline)) {
        return { chip: "bg-t-status-expired text-t-status-expired-fg", label: "Utgått" };
    }
    return REG_UI[regLevel];
};

export const getToggleLabel = (
    isPending: boolean,
    isCompleted: boolean,
    isExpired: boolean,
    isRegistered: boolean,
    isFull: boolean,
): string => {
    if (isPending) return "Lagrer...";
    if (isCompleted) return "Utført";
    if (isExpired) return "Utgått";
    if (isRegistered) return "Påmeldt";
    if (isFull) return "Full";
    return "+";
};

export const getToggleClasses = (
    disableSignup: boolean,
    isPending: boolean,
    isRegistered: boolean,
): string => {
    if (disableSignup || isPending) {
        return "cursor-not-allowed border border-t-disabled-border bg-t-disabled text-t-disabled-fg";
    }
    if (isRegistered) {
        return "border border-t-secondary-border bg-t-secondary text-t-secondary-fg hover:bg-t-secondary-hover";
    }
    return "cursor-pointer border border-t-primary-hover bg-t-primary text-t-primary-fg hover:bg-t-primary-hover";
};

export interface AdminActions {
    isAdmin: boolean;
    onToggle: (taskId: string) => void;
    onToggleActions: () => void;
    onAdminEdit?: (task: Task) => void;
    onAdminDelete?: (task: Task) => void | Promise<unknown>;
    onAdminToggleComplete?: (task: Task) => void | Promise<unknown>;
}

export interface DerivedRowState {
    task: Task;
    registrationsCount: number;
    isRegistered: boolean;
    regLevel: RegistrationLevel;
    status: { chip: string; label: string };
    isFull: boolean;
    isExpired: boolean;
    disableSignup: boolean;
}

export const deriveRowState = (row: TaskRow): DerivedRowState => {
    const { task, registrationsCount, isRegistered } = row;
    const regLevel = getRegistrationLevel(registrationsCount, task.maxParticipants);
    const status = getStatus(task, regLevel);
    const isFull = regLevel === "covered";
    const isExpired = !task.isCompleted && isPastDeadline(task.deadline);
    const disableSignup = task.isCompleted || isExpired || (!isRegistered && isFull);
    return {
        task,
        registrationsCount,
        isRegistered,
        regLevel,
        status,
        isFull,
        isExpired,
        disableSignup,
    };
};
