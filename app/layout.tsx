import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "@/app/styles/globals.css";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/Footer";
import { Providers } from "@/components/Providers";
import { cn } from "@/lib/utils/tw";
import { NextFontWithVariable } from "next/dist/compiled/@next/font";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const notoSans = Noto_Sans({
    variable: "--font-noto-sans",
    subsets: ["latin"],
});

const jetbrainsMono: NextFontWithVariable = JetBrains_Mono({
    variable: "--font-jetbrains-mono",
    subsets: ["latin"],
});

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
};

export const metadata: Metadata = {
    title: "Leikanger Skyttarlag",
    description: "Leikanger Skyttarlag",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="no" suppressHydrationWarning>
            <body
                className={cn(
                    jetbrainsMono.variable,
                    notoSans.variable,
                    "font-sans antialiased flex h-dvh",
                )}
            >
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
                    <Providers>
                        <Sidebar />
                        <div 
                            id="app-main-scroll"
                            className={cn("flex flex-col flex-1 md:bg-nav overflow-y-auto")}
                        >
                            <Header />
                            <main
                                className={cn(
                                    "flex flex-1 flex-col md:overflow-auto px-4 pb-0 pt-4 md:rounded-tl-2xl md:border-t md:border-l",
                                )}
                            >
                                <div className="flex-1">{children}</div>
                                <div className="-mx-4 mt-auto">
                                    <Footer />
                                </div>
                            </main>
                            <Toaster richColors position="top-center" />
                        </div>
                    </Providers>
                </ThemeProvider>
            </body>
        </html>
    );
}
