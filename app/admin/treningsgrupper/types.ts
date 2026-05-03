export interface Lane {
    id: number;
    name: string;
    distance: number;
    num_targets: number;
}

export interface Schedule {
    id: number;
    lane_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    target_start: number;
    target_end: number;
    lanes?: Lane;
}

export interface Member {
    id: string;
    name: string;
}

export interface TrainingGroupMember {
    member: Member | null;
}

export interface TrainingGroup {
    id: number;
    name: string;
    shooting_club_id: number;
    description: string;
    training_group_member: TrainingGroupMember[];
    training_group_schedule: Schedule[];
}
