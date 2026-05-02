"use client";

import { Textarea } from "@/components/ui/textarea";
import {Button} from "@/components/ui/button";
import { Plus, Upload, Trash2} from "lucide-react"
import { LoggbokEntry, Reservation, LoggbokImage } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import LoggbokSheet from "@/components/loggbok/loggbokSheet";
import { cn } from "@/lib/utils/tw";

interface MainProps {
    reservations: Reservation[];
    onRefresh:() => void;
    handleCreate: (reservation: Reservation) => Promise<void>;
    handleMarked: (reservation: Reservation) => Promise<void>;
    handleSave: (log: string) => Promise<void>;
    selectedLog: LoggbokEntry | null;
    setSelectedLog: (setSelectedLog: LoggbokEntry) => void;
    handleUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
    images: LoggbokImage[];
    handleDeleteImage: (imageId: number) => Promise<void>;

}

export default function Main({reservations, onRefresh, handleCreate, handleMarked, handleSave, selectedLog, handleUpload, images, handleDeleteImage}: MainProps) {
    const [logText, setLogText] = useState(selectedLog?.log ?? "");
    const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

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
            <div className="flex flex-col gap-10">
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
                            <Button
                                className="w-30 text-white rounded-lg border border-t-primary-hover bg-t-primary text-sm font-medium text-t-primary-fg"
                                onClick={() => handleSave(logText)}
                            >
                                Lagre
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="flex gap-5 w-full overflow-x-auto">
                    {images.map((image) => (
                        <div
                            key={image.id}
                            className={cn("relative group flex-shrink-0 cursor-pointer")}
                        >
                            <img
                                src={image.image_url}
                                alt="loggbok bilde"
                                className="h-24 w-24 object-cover rounded-md transition-all group-hover:brightness-85"
                                onClick={() => setEnlargedImage(image.image_url)}
                            />
                            <Button
                                onClick={() => {
                                    const confirmed = window.confirm(
                                        "Er du sikker på at du vil slette bildet?",
                                    );
                                    if (!confirmed) return;
                                    handleDeleteImage(image.id);
                                }}
                                className="absolute top-1 left-1 text-white border-t-primary-hover bg-t-primary rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Trash2 className="h-2 w-2" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            {enlargedImage && (
                <div
                    className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 cursor-pointer"
                    onClick={() => setEnlargedImage(null)}
                >
                    <img
                        src={enlargedImage}
                        alt="enlarged"
                        className="h-[80vh] w-auto rounded-md"
                    />
                </div>
            )}
        </div>
    );
}