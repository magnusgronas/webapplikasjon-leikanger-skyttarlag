"use client";

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
    Plus,
    Upload,
    Trash2,
    PanelLeftClose,
    PanelLeftOpen,
    Save,
    ImageIcon,
    Calendar,
} from "lucide-react";
import { LoggbokEntry, Reservation, LoggbokImage } from "@/lib/loggbok/helper_functions";
import { useState } from "react";
import LoggbokSheet from "@/components/loggbok/loggbokSheet";
import { cn } from "@/lib/utils/tw";
import Image from "next/image";
import { toast } from "sonner";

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
        return new Date(date).toLocaleDateString("nb-NO", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    return (
        <div className="h-full flex flex-col gap-6 p-4 md:p-6 lg:p-8 animate-in fade-in duration-500">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-t-glass-border pb-6">
                <div className="flex items-center gap-3 min-w-0">
                    <Button
                        variant="outline"
                        size="icon"
                        className="md:hidden shrink-0 border-t-glass-border bg-t-glass"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? (
                            <PanelLeftClose className="h-5 w-5" />
                        ) : (
                            <PanelLeftOpen className="h-5 w-5" />
                        )}
                    </Button>
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight text-t-text">Loggbok</h1>
                        {selectedLog && (
                            <div className="flex items-center gap-2 mt-1 text-t-text-secondary">
                                <Calendar className="h-3.5 w-3.5 text-t-primary" />
                                <p className="text-sm font-medium capitalize">
                                    {formatDate(selectedLog.dato)}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <LoggbokSheet
                        reservations={reservations}
                        onClose={onRefresh}
                        onRefresh={onRefresh}
                        trigger={
                            <Button
                                variant="outline"
                                className="h-10 gap-2 border-t-glass-border bg-t-glass shadow-sm"
                            >
                                <Plus className="h-4 w-4" />
                                <span className="hidden sm:inline">Ny logg</span>
                                <span className="sm:hidden">Ny</span>
                            </Button>
                        }
                        handleCreate={handleCreate}
                        handleMarked={handleMarked}
                    />
                    <Button
                        className="h-10 gap-2 bg-t-primary text-t-primary-fg hover:bg-t-primary-hover shadow-md transition-all active:scale-95"
                        onClick={() => handleSave(logText)}
                        disabled={!selectedLog}
                    >
                        <Save className="h-4 w-4" />
                        Lagre
                    </Button>
                </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0 gap-6">
                <div className="relative group flex-1">
                    <div className="absolute inset-0 bg-t-primary/5 rounded-2xl -m-2 blur-2xl opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
                    <Textarea
                        value={logText}
                        onChange={(e) => setLogText(e.target.value)}
                        placeholder={
                            selectedLog
                                ? "Skriv om dagens trening..."
                                : "Velg eller opprett en logg for å begynne å skrive"
                        }
                        disabled={!selectedLog}
                        className={cn(
                            "w-full h-full min-h-[40vh] md:min-h-[50vh] p-6 text-base md:text-lg leading-relaxed resize-none",
                            "bg-t-glass-inner/50 backdrop-blur-sm border-t-glass-border rounded-2xl shadow-inner",
                            "focus-visible:ring-t-primary/20 transition-all duration-300",
                        )}
                        style={{
                            lineHeight: "1.6",
                        }}
                    />
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-t-text font-semibold">
                            <ImageIcon className="h-4 w-4 text-t-primary" />
                            <span>Bilder</span>
                            <span className="text-xs font-normal text-t-text-muted px-2 py-0.5 rounded-full bg-t-glass-inner border border-t-glass-border">
                                {images.length}
                            </span>
                        </div>

                        {selectedLog && (
                            <>
                                <input
                                    type="file"
                                    accept="image/*"
                                    id="photo-upload"
                                    className="hidden"
                                    onChange={handleUpload}
                                />
                                <label htmlFor="photo-upload">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 gap-2 text-t-primary hover:bg-t-primary/10"
                                        asChild
                                    >
                                        <span>
                                            <Upload className="h-3.5 w-3.5" />
                                            Legg til bilde
                                        </span>
                                    </Button>
                                </label>
                            </>
                        )}
                    </div>

                    {images.length > 0 ? (
                        <div className="flex w-100 gap-4 p-4 rounded-2xl bg-t-glass-inner/30 border border-t-glass-border overflow-x-auto">
                            {images.map((image) => (
                                <div key={image.id} className="relative group shrink-0">
                                    <div
                                        className="h-28 w-28 md:h-32 md:w-32 rounded-xl overflow-hidden cursor-zoom-in border-2 border-transparent hover:border-t-primary transition-all shadow-sm"
                                        onClick={() => setEnlargedImage(image.image_url)}
                                    >
                                        <Image
                                            src={image.image_url}
                                            alt="loggbok bilde"
                                            width={128}
                                            height={128}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                                        />
                                    </div>
                                    <Button
                                        variant="destructive"
                                        size="icon"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const confirmed = window.confirm(
                                                "Er du sikker på at du vil slette bildet?",
                                            );
                                            if (!confirmed) return;
                                            handleDeleteImage(image.id);
                                            toast.success("Bilde slettet");
                                        }}
                                        className="absolute -top-2 -right-2 h-7 w-7 rounded-full shadow-lg opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-200"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        selectedLog && (
                            <div className="py-12 flex flex-col w-100 items-center justify-center rounded-2xl border-2 bg-t-glass-inner/10 text-t-text-muted">
                                <ImageIcon className="h-10 w-10 mb-2 opacity-20" />
                                <p className="text-sm">Ingen bilder lagt til ennå</p>
                            </div>
                        )
                    )}
                </div>
            </div>

            {enlargedImage && (
                <div
                    className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-100 animate-in fade-in duration-300 cursor-pointer"
                    onClick={() => setEnlargedImage(null)}
                >
                    <div className="relative max-w-[95vw] max-h-[90vh]">
                        <Image
                            src={enlargedImage}
                            alt="enlarged"
                            width={1600}
                            height={1200}
                            className="w-full h-full object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
                        />
                        <p className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-white/60 text-sm font-medium">
                            Klikk for å lukke
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
