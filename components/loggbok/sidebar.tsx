"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"
import { LoggbokEntry } from "@/lib/loggbok/helper_functions";

interface SidebarProps{
    loggbokArkiv: LoggbokEntry[];
    onDelete: (id: number) => void
    selectedLog: LoggbokEntry | null;
    setSelectedLog: (log: LoggbokEntry) => void;
}
export default function Sidebar({loggbokArkiv, onDelete, selectedLog, setSelectedLog}: SidebarProps){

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
                        {loggbokArkiv.map((fil) => (
                            <div key={fil.id} className="border-b flex">
                                <Button
                                    variant="ghost"
                                    className={`w-2/3 mr-auto ${selectedLog?.id === fil.id ? "bg-gray-200" : ""}`}
                                    onClick={() => setSelectedLog(fil)}
                                    >
                                    {fil.dato}
                                </Button>
                                <Button variant="ghost" size="icon" className="ml-auto" onClick={() => onDelete(fil.id)}>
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