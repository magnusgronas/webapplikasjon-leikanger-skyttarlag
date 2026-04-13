import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main"


export default function page() {

    return (
        //Placeholder Tittel "Trening {Dato}"
        //Main body text editor
        <main className={cn("-m-4 flex min-h-[calc(100%+2rem)] h-full app-bg")}>
            <Sidebar />
            <div className="h-full flex-1 p-4">
                <Main />
            </div>

        </main>
    );
}