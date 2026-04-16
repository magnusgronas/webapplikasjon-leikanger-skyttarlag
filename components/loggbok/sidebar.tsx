
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"
import { LoggbokEntry } from "@/lib/loggbok/helper_functions";

interface SidebarProps{
    skytter_id: string;
    loggbokArkiv: LoggbokEntry[];
}
export default function Sidebar({skytter_id, loggbokArkiv}: SidebarProps){

    const arkiv = ["05.06.04", "22.04.02", "28.01.05"];

    return (
        <div className="border-r h-screen w-1/5 flex flex-col gap-4 p-3">
            <div className="w-full">
                <p>Arkiv</p>
                <Input
                    type="text"
                    placeholder="Search"
                />
            </div>
            <div className="flex-1 pb-4">
                <section className="h-full  rounded-md border border-t-glass-border bg-t-glass p-1 backdrop-blur-md shadow-[0_10px_28px_var(--t-glass-shadow)] ">
                    <div className="flex flex-col gap-4">
                        {arkiv.map((fil) => (
                            <div className="border-b flex">
                                <Button variant="ghost" className="w-2/3 mr-auto">
                                   {fil}
                                </Button>
                                <Button variant="ghost" size="icon" className="ml-auto">
                                    <Trash2  />
                                </Button>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}