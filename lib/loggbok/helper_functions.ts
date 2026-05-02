import { createAdminClient } from "@/lib/supabase/admin";
import { resolveCurrentMember } from "@/lib/dugnad/current-member";
import { NextResponse } from "next/server";

export interface LoggbokEntry {
    id: number;
    reservation_id: number
    skytter_id: string;
    dato: string;
    lane_id: number;
    log: string;
}
export interface Reservation {
    id: number
    member_id: string
    training_group_id: number
    lane_id: number
    is_group_training: boolean
    reservation_date: string
    start_time: number
    end_time: number,
    is_logged: boolean
}
export interface LoggbokImage {
    id: number;
    loggbok_id: number;
    image_url: string;
    created_at: string;
}

export const getReservasjons = async (skytter_id: string) => {
    const supabase = createAdminClient();

    const { data, error } = await supabase
        .from("reservation")
        .select("*")
        .eq("member_id", skytter_id)
        .eq("is_logged", false)
        .order("reservation_date", { ascending: false })

    if (error) throw error;
    return data as Reservation[];

}

//Creates a log for a member and sets the reservation flag to true
export const createLog = async (reservation: Reservation, skytter_id: string): Promise<LoggbokEntry> => {
    const supabase = createAdminClient()

    const { data, error } = await supabase
        .from("loggbok")
        .insert({
            reservation_id: reservation.id,
            skytter_id: skytter_id,
            date: reservation.reservation_date,
            lane_id: reservation.lane_id,
        })
        .select()
        .single()

    if (error) throw error;
    
   const { error: updateError } = await supabase
        .from("reservation")
        .update({ is_logged: true })
        .eq("id", reservation.id)

    if (updateError) throw updateError;

    return data as LoggbokEntry;
}

//Returns all logs for a member
export const loadLogs = async (skytter_id: string): Promise<LoggbokEntry[]> => {
    const supabase = createAdminClient()

    const { data, error } = await supabase
        .from("loggbok")
        .select("*")
        .eq("skytter_id", skytter_id)
        .order("date", { ascending: false })

    if (error) throw error;
    return data as LoggbokEntry[];
}

//Deletes a log by id
export const deleteLog = async (id: number) => {
    const supabase = createAdminClient()

    const { error } = await supabase
        .from("loggbok")
        .delete()
        .eq("id", id)

    if (error) throw error;
}

//Updates a log by id
export const updateLog = async (id: number, log: string) => {
    const supabase = createAdminClient()

    const { error } = await supabase
        .from("loggbok")
        .update({ log: log })
        .eq("id", id)

    if (error) throw error;
}

