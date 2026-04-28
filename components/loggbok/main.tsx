"use client";

import { Textarea } from "@/components/ui/textarea";
import {Button} from "@/components/ui/button";
import { Plus, Upload} from "lucide-react"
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
    handleUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
}

export default function Main({reservations, onRefresh, handleCreate, handleMarked, handleSave, selectedLog, handleUpload}: MainProps) {
    const [logText, setLogText] = useState(selectedLog?.log ?? "");

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("nb-NO");
    };


    return (
        <div className="h-full flex flex-col gap-4 p-3 relative">
            <div className="flex w-full h-10">
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Loggbok</h1>
                <h1 className="absolute left-1/2 -translate-x-1/2 text-xl font-semibold tracking-tight sm:text-2xl">
                    {selectedLog ? formatDate(selectedLog.dato) : ""}
                </h1>
            </div>
            <Textarea
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                className="w-full bg-white"
                //make the textarea look like a notebook
                style={{
                    height: "60vh",
                    lineHeight: "32px",
                    paddingTop: "8px",
                }}
            />
            <div className="flex items-center justify-between w-full">
                <div className="w-50">
                    <>
                        <input
                            type="file"
                            accept="image/*"
                            id="photo-upload"
                            className="hidden"
                            onChange={handleUpload}
                        />
                        <label htmlFor="photo-upload">
                                <Button variant="outline" asChild>
                                    <span>
                                        <Upload className="h-4 w-4 mr-2" />
                                        Last opp
                                    </span>
                                </Button>
                        </label>
                    </>
                </div>
                <div className="flex gap-2">
                    <div className="ml-auto flex gap-2">
                        <LoggbokSheet
                            reservations={reservations}
                            onClose={onRefresh}
                            onRefresh={onRefresh}
                            trigger={
                                <Button variant="outline" className="w-30">
                                    <Plus className="h-4 w-4 mr-1/2" />
                                    Ny
                                </Button>
                            }
                            handleCreate={handleCreate}
                            handleMarked={handleMarked}
                        />
                        <Button className="w-30 bg-green-500 hover:bg-green-600 text-white" onClick={() => handleSave(logText)}>
                            Lagre
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}