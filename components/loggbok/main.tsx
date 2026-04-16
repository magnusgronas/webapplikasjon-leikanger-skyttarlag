"use client";

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { createLog } from "@/lib/loggbok/helper_functions"
import { useState } from "react";

interface MainProps {
    skytter_id: string;
}

export default function Main({skytter_id}: MainProps) {
    const [logText, setLogText] = useState("");

    const handleSave = async () => {
        await createLog(skytter_id, logText);
    };

    return (
        <div className="h-full flex flex-col gap-4 p-3">
            <div className="flex w-full h-10">
                <p>
                    Loggbok
                </p>
                <Button onClick={handleSave} variant="ghost" size="icon" className="ml-auto">
                      <Plus />
                </Button>
            </div>
            <Textarea value={logText}  onChange={(e) => setLogText(e.target.value)}  className="w-full h-full flex-1 bg-white"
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