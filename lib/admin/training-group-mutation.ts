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
