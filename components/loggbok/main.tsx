"use client";

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Upload, Trash2, Folder, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LoggbokEntry, Reservation, LoggbokImage } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import LoggbokSheet from "@/components/loggbok/loggbokSheet";
import { cn } from "@/lib/utils/tw";
import Image from "next/image";

interface MainProps {
    reservations: Reservation[];
    onRefresh: () => void;
    handleCreate: (reservation: Reservation) => Promise<void>;
    handleMarked: (reservation: Reservation) => Promise<void>;
    handleSave: (log: string) => Promise<void>;
    selectedLog: LoggbokEntry | null;
    setSelectedLog: (setSelectedLog: LoggbokEntry) => void;
    handleUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
    images: LoggbokImage[];
    handleDeleteImage: (imageId: number) => Promise<void>;
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
}

export default function Main({
    reservations,
    onRefresh,
    handleCreate,
    handleMarked,
    handleSave,
    selectedLog,
    handleUpload,
    images,
    handleDeleteImage,
    sidebarOpen,
    setSidebarOpen,
}: MainProps) {
    const [logText, setLogText] = useState(selectedLog?.log ?? "");
    const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("nb-NO");
    };

    return (
        <div className="h-full flex flex-col gap-4 p-3 relative">
            <div className="relative flex w-full h-10 items-center ">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden shrink-0"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? (
                            <PanelLeftClose className="h-6! w-6!" />
                        ) : (
                            <PanelLeftOpen className="h-6! w-6!" />
                        )}
                    </Button>
                    <h1 className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight truncate">
                        Loggbok
                    </h1>
                </div>

                <div className="flex-1 text-center min-w-0 md:absolute md:left-1/2 md:-translate-x-1/2 md:whitespace-nowrap">
                    <h1 className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight truncate">
                        {selectedLog ? formatDate(selectedLog.dato) : ""}
                    </h1>
                </div>
            </div>
            <Textarea
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                className="w-full max-w-full bg-white h-[40vh] md:h-[60vh]"
                style={{
                    lineHeight: "32px",
                    paddingTop: "8px",
                }}
            />
            <div className="flex flex-col gap-10">
                <div className="flex flex-col-reverse justify-between w-full flex-wrap gap-2 md:flex-row  md:items-center">
                    <>
                        <input
                            type="file"
                            accept="image/*"
                            id="photo-upload"
                            className="hidden"
                            onChange={handleUpload}
                        />
                        <label htmlFor="photo-upload">
                            <Button variant="outline" className="h-9 w-30" asChild>
                                <span>
                                    <Upload className="h-4 w-4 mr-2" />
                                    Last opp
                                </span>
                            </Button>
                        </label>
                    </>
                    <div className="flex w-full justify-between md:w-auto md:justify-normal gap-2">
                        <LoggbokSheet
                            reservations={reservations}
                            onClose={onRefresh}
                            onRefresh={onRefresh}
                            trigger={
                                <Button variant="outline" className="h-9 w-30">
                                    <Plus className="h-4 w-4 mr-1/2" />
                                    Ny
                                </Button>
                            }
                            handleCreate={handleCreate}
                            handleMarked={handleMarked}
                        />
                        <Button
                            className="h-9 w-30 text-white rounded-lg border border-t-primary-hover bg-t-primary text-sm font-medium text-t-primary-fg"
                            onClick={() => handleSave(logText)}
                        >
                            Lagre
                        </Button>
                    </div>
                </div>

                <div className="flex gap-5 w-full overflow-x-auto">
                    {images.map((image) => (
                        <div
                            key={image.id}
                            className={cn("relative group flex-shrink-0 cursor-pointer")}
                            onClick={() => setEnlargedImage(image.image_url)}
                        >
                            <Image
                                src={image.image_url}
                                alt="loggbok bilde"
                                width={96}
                                height={96}
                                className="h-24 w-24 object-cover rounded-md transition-all group-hover:brightness-85"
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
                    <Image
                        src={enlargedImage}
                        alt="enlarged"
                        width={1200}
                        height={800}
                        className="max-h-[80vh] max-w-[90vw] md:max-w-[92vw] lg:max-w-[96vw] w-auto h-auto object-contain rounded-md"
                    />
                </div>
            )}
        </div>
    );
}
