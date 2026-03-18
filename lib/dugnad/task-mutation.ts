export interface TaskMutationInput {
    title: string;
    description: string;
    deadline: string;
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

    const workloadRaw =
        typeof input.workload === "number" || typeof input.workload === "string"
            ? Number(input.workload)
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

    if (!Number.isFinite(workloadRaw) || workloadRaw < 0 || !Number.isInteger(workloadRaw)) {
        return { ok: false, error: "invalid_workload" };
    }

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
            workload: workloadRaw,
            maxParticipants: maxParticipantsRaw,
        },
    };
};
