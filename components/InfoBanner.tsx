"use client";

import { Info, AlertTriangle, AlertCircle } from "lucide-react";
import useSWR from "swr";
import { cn } from "@/lib/utils/tw";
import { renderContentWithLinks } from "@/lib/utils/content-parser";

interface InfoBannerData {
    id: number;
    title: string;
    content: string;
    type: "info" | "warning" | "error";
    is_active: boolean;
}

const typeConfig = {
    info: {
        icon: Info,
        container: "bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-400",
        iconColor: "text-blue-500",
    },
    warning: {
        icon: AlertTriangle,
        container: "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400",
        iconColor: "text-amber-500",
    },
    error: {
        icon: AlertCircle,
        container: "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-400",
        iconColor: "text-red-500",
    },
};

export default function InfoBanner() {
    const { data: banner, isLoading } = useSWR<InfoBannerData>("/api/info-banner");

    if (isLoading || !banner || !banner.is_active) {
        return null;
    }

    const config = typeConfig[banner.type] || typeConfig.info;
    const Icon = config.icon;

    return (
        <div
            className={cn(
                "w-full p-5 border rounded-xl flex gap-4 animate-in fade-in slide-in-from-top-4 duration-500",
                config.container,
            )}
        >
            <div className="mt-1">
                <Icon className={cn("w-6 h-6", config.iconColor)} />
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-lg leading-tight">{banner.title}</h3>
                <p className="text-sm opacity-90 whitespace-pre-wrap">
                    {renderContentWithLinks(banner.content)}
                </p>
            </div>
        </div>
    );
}
