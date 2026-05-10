import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans, Roboto_Serif } from "next/font/google";
import type { ReactNode } from "react";
import "@/app/styles/globals.css";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/Footer";
import { Providers } from "@/components/Providers";
import { cn } from "@/lib/utils/tw";
import { NextFontWithVariable } from "next/dist/compiled/@next/font";

const notoSans = Noto_Sans({
    variable: "--font-noto-sans",
    subsets: ["latin"],
});

const jetbrainsMono: NextFontWithVariable = JetBrains_Mono({
    variable: "--font-jetbrains-mono",
    subsets: ["latin"],
});

const robotoSerif = Roboto_Serif({
    variable: "--font-roboto-serif",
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
                    robotoSerif.variable,
                    "font-sans antialiased flex h-dvh max-w-[100vw] overflow-hidden",
                )}
            >
                <Providers>
                    <Sidebar />
                    <div
                        className={cn(
                            "flex flex-col flex-1 min-w-0 md:bg-nav h-dvh overflow-hidden",
                        )}
                    >
                        <Header />
                        <main
                            id="app-main-scroll"
                            className={cn(
                                "flex flex-1 flex-col min-w-0 md:rounded-tl-2xl md:border-t md:border-l app-bg overflow-y-auto",
                                "z-0 -mt-14 pt-14 md:mt-0 md:pt-0",
                            )}
                        >
                            <div className="flex-1 min-w-0 px-4 pt-4">{children}</div>
                            <div className="mt-auto">
                                <Footer />
                            </div>
                        </main>
                    </div>
                </Providers>
            </body>
        </html>
    );
}
