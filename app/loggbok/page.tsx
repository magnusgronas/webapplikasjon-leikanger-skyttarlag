import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main"
import { createClient } from "@/lib/supabase/server"
import { getAuthIdentity } from "@/lib/auth/identity";
import { redirect } from "next/navigation";
import { loadLogs } from "@/lib/loggbok/helper_functions";


interface LoggbokData {
    id: number;
    skytter_id: string;
    date: string;
    log: string;
}

export default async function page() {

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    //Fiks redirecten
    if(!user) redirect("logg-inn")

    //Henter skytter_id
    const skytterInfo = await getAuthIdentity(user.id);
    if(!skytterInfo?.member_id) redirect("logg-inn")

    //props
    const skytter_id = skytterInfo.member_id;
    const loggbokArkiv = await loadLogs(skytter_id);

    return (
        //Placeholder Tittel "Trening {Dato}"
        //Main body text editor
        <main className={cn("-m-4 flex min-h-[calc(100%+2rem)] h-full app-bg")}>
            <Sidebar skytter_id={skytter_id} loggbokArkiv={loggbokArkiv}/>
            <div className="h-full flex-1 p-4">
                <Main skytter_id={skytter_id}/>
            </div>

        </main>
    );
}