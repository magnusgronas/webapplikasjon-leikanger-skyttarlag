import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans } from "next/font/google";
import "@/app/styles/globals.css";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { cn } from "@/lib/utils/clsx";
import { NextFontWithVariable } from "next/dist/compiled/@next/font";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="no">
            <body
                className={cn(
                    jetbrainsMono.variable,
                    notoSans.variable,
                    "font-sans antialiased flex h-screen overflow-hidden",
                )}
            >
                <Sidebar />
                <div className={cn("flex flex-col flex-1 bg-nav")}>
                    <Header />
                    <main
                        className={cn(
                            "flex-1 bg-background rounded-tl-2xl p-4 overflow-auto shadow-inner",
                        )}
                    >
                        {children}
                    </main>
                </div>
            </body>
        </html>
    );
}
