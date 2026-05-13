"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/auth-context";
import { ProfileProvider } from "@/lib/profile/profile-context";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { SWRConfig } from "swr";
import { fetcher } from "@/lib/utils/fetcher";

export const Providers = ({ children }: { children: ReactNode }) => (
    <SWRConfig value={{ fetcher }}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <AuthProvider>
                <ProfileProvider>{children}</ProfileProvider>
            </AuthProvider>
            <Toaster richColors position="top-center" />
        </ThemeProvider>
    </SWRConfig>
);
