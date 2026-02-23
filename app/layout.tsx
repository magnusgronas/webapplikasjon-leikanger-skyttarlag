import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "@/app/styles/globals.css";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/Footer";
import { cn } from "@/lib/utils/tw";
import { NextFontWithVariable } from "next/dist/compiled/@next/font";
import { ThemeProvider } from "next-themes";

const notoSans = Noto_Sans({
    variable: "--font-noto-sans",
    subsets: ["latin"],
});

const jetbrainsMono: NextFontWithVariable = JetBrains_Mono({
    variable: "--font-jetbrains-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Leikanger Skytterlag",
    description: "Leikanger Skytterlag",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="no" suppressHydrationWarning>
            <body
                className={cn(
                    jetbrainsMono.variable,
                    notoSans.variable,
                    "font-sans antialiased flex h-screen overflow-hidden",
                )}
            >
                <ThemeProvider
                    attribute="class"
                    defaultTheme="system"
                    enableSystem
                    disableTransitionOnChange
                >
                    <Sidebar />
                    <div className={cn("flex flex-col flex-1 bg-nav")}>
                        <Header />
                        <main
                            id="app-main-scroll"
                            className={cn(
                                "flex-1 overflow-auto bg-background px-4 pb-0 pt-4 md:rounded-tl-2xl",
                            )}
                        >
                            {children}
                            <div className="-mx-4">
                                <Footer />
                            </div>
                        </main>
                    </div>
                </ThemeProvider>
            </body>
        </html>
    );
}
