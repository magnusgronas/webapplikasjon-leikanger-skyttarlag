export interface TaskMutationInput {
    title: string;
    description: string;
    deadline: string;
    estimatedHours: number;
    difficulty: 1 | 2 | 3;
    workload: number;
    maxParticipants: number;
}

type ParseTaskMutationResult =
    | {
          ok: true;
          value: TaskMutationInput;
      }
    | {
          ok: false;
          error: string;
      };

/**
 * Validates and normalizes task input used by dugnad create and update routes.
 *
 * @param value Raw request payload.
 * @returns Parsed task input, or a route-safe validation error code.
 */
export const parseTaskMutationInput = (value: unknown): ParseTaskMutationResult => {
    if (typeof value !== "object" || value === null) {
        return { ok: false, error: "invalid_payload" };
    }

    const input = value as Record<string, unknown>;
    const title = typeof input.title === "string" ? input.title.trim() : "";
    const description = typeof input.description === "string" ? input.description.trim() : "";
    const deadline = typeof input.deadline === "string" ? input.deadline.trim() : "";

    const hoursRaw: number =
        typeof input.estimatedHours === "number" || typeof input.estimatedHours === "string"
            ? Number(input.estimatedHours)
            : Number.NaN;

    const difficultyRaw: number =
        typeof input.difficulty === "number" || typeof input.difficulty === "string"
            ? Number(input.difficulty)
            : Number.NaN;

    const maxParticipantsRaw =
        typeof input.maxParticipants === "number" || typeof input.maxParticipants === "string"
            ? Number(input.maxParticipants)
            : Number.NaN;

    if (title.length < 2) {
        return { ok: false, error: "invalid_title" };
    }

    if (description.length < 2) {
        return { ok: false, error: "invalid_description" };
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
        return { ok: false, error: "invalid_deadline" };
    }

    const parsedDeadline = new Date(`${deadline}T00:00:00Z`);
    if (Number.isNaN(parsedDeadline.getTime())) {
        return { ok: false, error: "invalid_deadline" };
    }

    if (!Number.isFinite(hoursRaw) || hoursRaw < 1 || !Number.isInteger(hoursRaw)) {
        return { ok: false, error: "invalid_estimated_hours" };
    }

    if (![1, 2, 3].includes(difficultyRaw)) {
        return { ok: false, error: "invalid_difficulty" };
    }

    const difficulty = difficultyRaw as 1 | 2 | 3;
    const workload = hoursRaw * difficulty;

    if (
        !Number.isFinite(maxParticipantsRaw) ||
        maxParticipantsRaw <= 0 ||
        !Number.isInteger(maxParticipantsRaw)
    ) {
        return { ok: false, error: "invalid_max_participants" };
    }

    return {
        ok: true,
        value: {
            title,
            description,
            deadline,
            estimatedHours: hoursRaw,
            difficulty,
            workload,
            maxParticipants: maxParticipantsRaw,
        },
    };
};
