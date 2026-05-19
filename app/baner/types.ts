export interface BaneData {
    id: number;
    name: string;
    description: string;
    distance: number;
    is_inside: boolean;
    num_targets: number;
}

export interface BookingData {
    target_number: number;
    start_time: string;
    end_time: string;
}

export interface AvailabilityData {
    num_targets: number;
    bookings: BookingData[];
}

