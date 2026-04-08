"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/auth-context";
import { ThemeProvider } from "@/components/theme-provider";

export const Providers = ({ children }: { children: ReactNode }) => (
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <AuthProvider>{children}</AuthProvider>
                </ThemeProvider>
);
