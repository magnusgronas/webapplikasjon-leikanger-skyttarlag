"use client";

import { Textarea } from "@/components/ui/textarea";
import {Button} from "@/components/ui/button";
import { Plus, Check} from "lucide-react"
import { LoggbokEntry, Reservation } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import LoggbokSheet from "@/components/loggbok/loggbokSheet";

interface MainProps {
    reservations: Reservation[];
    onRefresh:() => void;
    handleCreate: (reservation: Reservation) => Promise<void>;
    handleMarked: (reservation: Reservation) => Promise<void>;
    handleSave: (log: string) => Promise<void>;

    selectedLog: LoggbokEntry | null;
    setSelectedLog: (setSelectedLog: LoggbokEntry) => void;
}

export default function Main({reservations, onRefresh, handleCreate, handleMarked, handleSave, selectedLog}: MainProps) {
    const [logText, setLogText] = useState(selectedLog?.log ?? "");


    return (
        <div className="h-full flex flex-col gap-4 p-3">
            <div className="flex w-full h-10">
                <p>
                    Loggbok
                </p>
                <LoggbokSheet reservations={reservations}
                              onClose={onRefresh}
                              trigger={<Button variant="ghost" size="icon"><Plus /></Button>}
                              handleCreate={handleCreate}
                              handleMarked={handleMarked}
                />
                <Button variant="ghost" size="icon" onClick={() => handleSave(logText)}>
                    <Check />
                </Button>
            </div>
            <Textarea
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                className="w-full h-full flex-1 bg-white"
                  //make the textarea look like a notebook
                  style={{
                      backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #e5e7eb 31px, #e5e7eb 32px)",
                      lineHeight: "32px",
                      paddingTop: "8px",
                  }}
            />
        </div>
    )
}