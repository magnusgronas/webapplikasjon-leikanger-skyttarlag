import type {
    CurrentActor,
    ExerciseOption,
    GunClass,
    TargetGroupSummary,
} from "@/lib/dfs/parse-registration-page";

export type { CalendarEvent } from "@/lib/dfs/parse-calendar";
export type {
    CurrentActor,
    ExerciseOption,
    GunClass,
    TargetGroupSummary,
} from "@/lib/dfs/parse-registration-page";
export type { TargetSlot } from "@/lib/dfs/registration";

export interface EventDetail {
    eventId: string;
    arrType: string;
    registrationClosed: boolean;
    closedReason: string | null;
    currentActor: CurrentActor;
    gunClassesRegular: GunClass[];
    exercises: ExerciseOption[];
    targetGroups: TargetGroupSummary[];
}

export type EventTab = "all" | "mine";
