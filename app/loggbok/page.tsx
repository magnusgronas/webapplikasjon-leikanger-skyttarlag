"use client";

import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main";
import { LoggbokEntry, LoggbokImage, Reservation } from "@/lib/loggbok/helper_functions";
import { useCallback, useEffect, useState } from "react";
import { compressImage } from "@/lib/loggbok/image_compression_helper";
import useSWR from "swr";

interface LoggbokResponse {
    logs: LoggbokEntry[];
    reservations: Reservation[];
}

interface ImagesResponse {
    images: LoggbokImage[];
}

export default function Page() {
    const { data: loggbokData, mutate: mutateLoggbok } = useSWR<LoggbokResponse>("/api/loggbok");
    const [selectedLog, setSelectedLog] = useState<LoggbokEntry | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const logs = loggbokData?.logs || [];
    const reservations = loggbokData?.reservations || [];

    const { data: imageData, mutate: mutateImages } = useSWR<ImagesResponse>(
        selectedLog ? `/api/loggbok/${selectedLog.id}/image` : null,
    );
    const images = imageData?.images || [];

    useEffect(() => {
        if (!selectedLog && logs.length > 0) {
            setSelectedLog(logs[0]);
        }
    }, [logs, selectedLog]);

    const handleDelete = async (id: number) => {
        await fetch(`/api/loggbok/${id}`, {
            method: "DELETE",
        });
        await mutateLoggbok();
        if (selectedLog?.id === id) {
            setSelectedLog(logs.find((l) => l.id !== id) ?? null);
        }
    };

    //Handles markiing reservation "isLogged" flag to true
    const handleMarked = async (reservation: Reservation) => {
        await fetch(`/api/loggbok/${reservation.id}`, {
            method: "PATCH",
        });
    };

    //refreshes the page
    const refresh = useCallback(async () => {
        await mutateLoggbok();
    }, [mutateLoggbok]);

    //Creates a new log
    const handleCreate = async (reservation: Reservation) => {
        const res = await fetch("/api/loggbok", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reservation: reservation }),
        });
        await handleMarked(reservation);
        const newLog = await res.json();
        await mutateLoggbok();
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
        await mutateLoggbok();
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
        await mutateImages();
    };

    const handleDeleteImage = async (imageId: number) => {
        if (!selectedLog) return;
        await fetch(`/api/loggbok/${selectedLog.id}/image`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageId }),
        });
        await mutateImages();
    };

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
            <div
                className={cn("h-full flex-1 ", sidebarOpen ? "invisible md:visible" : "visible")}
            >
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
