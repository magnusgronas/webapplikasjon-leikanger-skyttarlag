export interface Task {
    id: string;
    name: string;
    description: string;
    deadline: string;
    estimatedHours: number;
    difficulty: 1 | 2 | 3;
    workload: number;
    isCompleted: boolean;
    maxParticipants: number;
}

export interface Member {
    id: string;
    name: string;
}

export interface CurrentMember extends Member {
    isAdmin: boolean;
}

export interface TaskRow {
    task: Task;
    members: Member[];
    registrationsCount: number;
    isRegistered: boolean;
}

export type RegistrationLevel = "missing" | "few" | "covered";

export interface VolunteerTasksPayload {
    currentMember: CurrentMember;
    rows: TaskRow[];
}

export const getRegistrationLevel = (count: number, maxParticipants: number): RegistrationLevel => {
    if (count === 0) return "missing";
    if (count < maxParticipants) return "few";
    return "covered";
};
