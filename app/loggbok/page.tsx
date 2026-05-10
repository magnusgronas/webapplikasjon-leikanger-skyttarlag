"use client";

import { cn } from "@/lib/utils/tw";
import Sidebar from "@/components/loggbok/sidebar";
import Main from "@/components/loggbok/main";
import { LoggbokEntry, LoggbokImage, Reservation } from "@/lib/loggbok/helper_functions";
import { useCallback, useMemo, useState } from "react";
import { compressImage } from "@/lib/loggbok/image_compression_helper";
import useSWR from "swr";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";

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

    // Initialize sidebarOpen to false on mobile, true on desktop
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const [userToggledSidebar, setUserToggledSidebar] = useState<boolean | null>(null);

    const sidebarOpen = userToggledSidebar !== null ? userToggledSidebar : isDesktop;

    const setSidebarOpen = (open: boolean) => {
        setUserToggledSidebar(open);
    };

    const logs = useMemo(() => loggbokData?.logs || [], [loggbokData]);
    const reservations = useMemo(() => loggbokData?.reservations || [], [loggbokData]);

    const activeLog = useMemo(() => selectedLog || logs[0] || null, [selectedLog, logs]);

    const { data: imageData, mutate: mutateImages } = useSWR<ImagesResponse>(
        activeLog ? `/api/loggbok/${activeLog.id}/image` : null,
    );
    const images = useMemo(() => imageData?.images || [], [imageData]);

    const handleDelete = async (id: number) => {
        await fetch(`/api/loggbok/${id}`, {
            method: "DELETE",
        });
        await mutateLoggbok();
        if (activeLog?.id === id) {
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
        if (!activeLog) return;
        await fetch(`/api/loggbok/${activeLog.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ log: log }),
        });
        await mutateLoggbok();
    };

    //Uploads a picture to the r2 storage bucket
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!activeLog || !e.target.files?.[0]) return;
        const file = e.target.files[0];

        //Uses the loggbok image compression helper
        const compressed_file = await compressImage(file);

        const formData = new FormData();
        formData.append("file", compressed_file);

        await fetch(`/api/loggbok/${activeLog.id}/image`, {
            method: "POST",
            body: formData,
        });
        await mutateImages();
    };

    const handleDeleteImage = async (imageId: number) => {
        if (!activeLog) return;
        await fetch(`/api/loggbok/${activeLog.id}/image`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageId }),
        });
        await mutateImages();
    };

    return (
        <main className={cn("-mx-4 -mt-4 flex min-h-[calc(100vh-3.5rem)] md:min-h-0")}>
            <Sidebar
                loggbokArkiv={logs}
                onDelete={handleDelete}
                setSelectedLog={setSelectedLog}
                selectedLog={activeLog}
                open={sidebarOpen}
                setOpen={setSidebarOpen}
            />
            <div className={cn("h-full flex-1 ", sidebarOpen ? "invisible md:visible" : "visible")}>
                <Main
                    key={activeLog?.id}
                    reservations={reservations}
                    onRefresh={refresh}
                    handleCreate={handleCreate}
                    handleMarked={handleMarked}
                    handleSave={handleSave}
                    selectedLog={activeLog}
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
