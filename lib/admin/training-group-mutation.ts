import { createAdminClient } from "@/lib/supabase/admin";
import { TrainingGroupGuardResult } from "./training-group-route";

export interface TrainingGroupScheduleInput {
    lane_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    target_start: number;
    target_end: number;
}

/**
 * Updates a training group's basic info.
 */
export async function updateTrainingGroup(
    guard: TrainingGroupGuardResult,
    name: string,
    description: string,
) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group")
        .update({ name, description })
        .eq("id", guard.groupId)
        .eq("shooting_club_id", guard.currentMember.clubId)
        .select()
        .single();
}

/**
 * Deletes a training group.
 */
export async function deleteTrainingGroup(guard: TrainingGroupGuardResult) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group")
        .delete()
        .eq("id", guard.groupId)
        .eq("shooting_club_id", guard.currentMember.clubId);
}

/**
 * Adds a member to a training group.
 */
export async function addTrainingGroupMember(guard: TrainingGroupGuardResult, member_id: string) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group_member")
        .insert([{ training_group_id: guard.groupId, member_id }]);
}

/**
 * Removes a member from a training group.
 */
export async function removeTrainingGroupMember(guard: TrainingGroupGuardResult, memberId: string) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group_member")
        .delete()
        .eq("training_group_id", guard.groupId)
        .eq("member_id", memberId);
}

/**
 * Creates a new training group.
 */
export async function createTrainingGroup(
    guard: { currentMember: { clubId: number } },
    name: string,
    description: string,
) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group")
        .insert([
            {
                name,
                description,
                shooting_club_id: guard.currentMember.clubId,
            },
        ])
        .select()
        .single();
}

/**
 * Adds a schedule entry to a training group.
 */
export async function addTrainingGroupSchedule(
    guard: TrainingGroupGuardResult,
    scheduleData: TrainingGroupScheduleInput,
) {
    const adminClient = createAdminClient();

    // Check for overlaps
    const { data: overlaps, error: overlapError } = await adminClient
        .from("training_group_schedule")
        .select("id, training_group(name)")
        .eq("lane_id", scheduleData.lane_id)
        .eq("day_of_week", scheduleData.day_of_week)
        .lt("start_time", scheduleData.end_time)
        .gt("end_time", scheduleData.start_time)
        .lte("target_start", scheduleData.target_end)
        .gte("target_end", scheduleData.target_start);

    if (overlapError) return { data: null, error: overlapError };

    if (overlaps && overlaps.length > 0) {
        // Supabase join results can sometimes be inferred as arrays or single objects depending on schema/types
        const rawGroup = overlaps[0].training_group as unknown;
        const groupData = Array.isArray(rawGroup)
            ? (rawGroup[0] as { name: string } | undefined)
            : (rawGroup as { name: string } | null);

        const groupName = groupData?.name || "en annen gruppe";
        return {
            data: null,
            error: {
                message: `Overlapper med eksisterende treningstid for ${groupName}`,
                code: "overlap",
            },
        };
    }

    return await adminClient
        .from("training_group_schedule")
        .insert([
            {
                ...scheduleData,
                training_group_id: guard.groupId,
            },
        ])
        .select()
        .single();
}

/**
 * Removes a schedule entry from a training group.
 */
export async function removeTrainingGroupSchedule(
    guard: TrainingGroupGuardResult,
    scheduleId: string,
) {
    const adminClient = createAdminClient();
    return await adminClient
        .from("training_group_schedule")
        .delete()
        .eq("id", scheduleId)
        .eq("training_group_id", guard.groupId);
}
