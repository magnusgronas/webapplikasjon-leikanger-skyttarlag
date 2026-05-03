import type { TaskMutationInput } from "@/lib/dugnad/task-mutation";

export const buildVolunteerTaskPayload = (input: TaskMutationInput) => ({
    title: input.title,
    description: input.description,
    deadline: input.deadline,
    estimated_hours: input.estimatedHours,
    difficulty: input.difficulty,
    workload: input.workload,
    max_participants: input.maxParticipants,
});
