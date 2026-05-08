"use client";

import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main";
import { LoggbokEntry, LoggbokImage, Reservation } from "@/lib/loggbok/helper_functions";
import { useCallback, useEffect, useState } from "react";
import { compressImage } from "@/lib/loggbok/image_compression_helper";

export default function Page() {
    const [logs, setLogs] = useState<LoggbokEntry[]>([]);
    const [selectedLog, setSelectedLog] = useState<LoggbokEntry | null>(null);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [images, setImages] = useState<LoggbokImage[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(true);

    useEffect(() => {
        fetch("/api/loggbok")
            .then((res) => {
                if (!res.ok) throw new Error("Feil ved henting");
                return res.json();
            })
            .then((data) => {
                setLogs(data.logs);
                setReservations(data.reservations);
                setSelectedLog(data.logs[0] ?? null);
            });
    }, []);

    const handleDelete = async (id: number) => {
        await fetch(`/api/loggbok/${id}`, {
            method: "DELETE",
        });
        setLogs((prev) => prev.filter((log) => log.id !== id));
    };

    //Handles markiing reservation "isLogged" flag to true
    const handleMarked = async (reservation: Reservation) => {
        await fetch(`/api/loggbok/${reservation.id}`, {
            method: "PATCH",
        });
    };

    //refreshes the page
    const refresh = useCallback(async () => {
        const res = await fetch("/api/loggbok");
        if (!res.ok) return;
        const data = await res.json();
        setLogs(data.logs);
        setReservations(data.reservations);
    }, []);

    //Creates a new log
    const handleCreate = async (reservation: Reservation) => {
        const res = await fetch("/api/loggbok", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reservation: reservation }),
        });
        await handleMarked(reservation);
        const newLog = await res.json();
        await refresh();
        setSelectedLog(newLog);
    };

    //takes the id of the selected log in arkiv,
    //and then updates the log column, and then updateds the rest of the logs to update textarea
    const handleSave = async (log: string) => {
        if (!selectedLog) return;
        await fetch(`/api/loggbok/${selectedLog.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ log: log }),
        });
        setLogs((prev) => prev.map((l) => (l.id === selectedLog.id ? { ...l, log } : l)));
    };

    //Uploads a picture to the r2 storage bucket
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!selectedLog || !e.target.files?.[0]) return;
        const file = e.target.files[0];

        //Uses the loggbok image compression helper
        const compressed_file = await compressImage(file);

        const formData = new FormData();
        formData.append("file", compressed_file);

        await fetch(`/api/loggbok/${selectedLog.id}/image`, {
            method: "POST",
            body: formData,
        });
        await fetchImages(selectedLog.id);
    };

    const fetchImages = useCallback(async (loggbokId: number) => {
        const res = await fetch(`/api/loggbok/${loggbokId}/image`);
        if (!res.ok) return;
        const data = await res.json();
        setImages(data.images);
    }, []);

    const handleDeleteImage = async (imageId: number) => {
        if (!selectedLog) return;
        await fetch(`/api/loggbok/${selectedLog.id}/image`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageId }),
        });
        await fetchImages(selectedLog.id); // refresh images after delete
    };

    useEffect(() => {
        if (selectedLog) fetchImages(selectedLog.id);
    }, [selectedLog, fetchImages]);

    return (
            <main className={cn("-m-4 flex min-h-[calc(100%+2rem)] h-full app-bg")}>
                <Sidebar
                    loggbokArkiv={logs}
                    onDelete={handleDelete}
                    setSelectedLog={setSelectedLog}
                    selectedLog={selectedLog}
                    open={sidebarOpen}
                    setOpen={setSidebarOpen}
                />
                <div className={cn(
                    "h-full flex-1 ",
                    sidebarOpen ? "invisible md:visible" : "visible"
                )}>
                    <Main
                        key={selectedLog?.id}
                        reservations={reservations}
                        onRefresh={refresh}
                        handleCreate={handleCreate}
                        handleMarked={handleMarked}
                        handleSave={handleSave}
                        selectedLog={selectedLog}
                        setSelectedLog={setSelectedLog}
                        handleUpload={handleUpload}
                        images={images}
                        handleDeleteImage={handleDeleteImage}
                        sidebarOpen={sidebarOpen}
                        setSidebarOpen={setSidebarOpen}


                    />
                </div>

            </main>
        );
}
