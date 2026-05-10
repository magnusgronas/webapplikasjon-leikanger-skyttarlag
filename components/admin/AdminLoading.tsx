"use client";

import { Loader2 } from "lucide-react";

/**
 * A standard centered loading spinner for admin pages.
 */
export const AdminLoading = () => (
    <div className="flex h-60 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
);
