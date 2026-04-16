import { createClient } from "@/lib/supabase/server"

export interface LoggbokEntry {
    id: number;
    skytter_id: string;
    date: string;
    log: string;
}

//Creates a log for a member
export const createLog = async (skytter_id: string, log: string): Promise<LoggbokEntry> => {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("loggbok")
        .insert({
            skytter_id: skytter_id,
            log: log,
        })
        .select()
        .single()

    if (error) throw error;
    return data as LoggbokEntry;
}

//Returns all logs for a member
export const loadLogs = async (skytter_id: string): Promise<LoggbokEntry[]> => {
    const supabase = await createClient()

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
    const supabase = await createClient()

    const { error } = await supabase
        .from("loggbok")
        .delete()
        .eq("id", id)

    if (error) throw error;
}

//Updates a log by id
export const updateLog = async (id: number, log: string) => {
    const supabase = await createClient()

    const { error } = await supabase
        .from("loggbok")
        .update({ log: log })
        .eq("id", id)

    if (error) throw error;
}