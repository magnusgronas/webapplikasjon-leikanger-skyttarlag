
import { cookies } from "next/headers";

//må sjekke om eg e logga inn

//Trenge 4 queries

//create

//delete

//update

//load

export interface loggbokStructure {
    id: number;
    skytter_id: string;
    date: string;
    log: string;
}

export const createLog  = async (skytter_id: string, log: string) => {

    const {data, error} = await supabase
        .from("loggbok")
        .insert({
            skytter_id: skytter_id,
            log: log,
        })
        .select()
        .single();

    if (error) {
        return error;
    }

    return data
}