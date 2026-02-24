import Link from "next/link";
import { cn } from "@/lib/utils/tw";

export const Sidebar = () => {
    return (
        <aside className={cn("hidden h-full w-64 flex-col bg-sidebar space-y-6 p-6 md:flex")}>
            <div className="text-2xl font-title">Leikanger Skyttarlag</div>
            <nav className={cn("flex flex-col gap-y-1")}>
                <Link href="/">Hjem</Link>
                <Link href="/dugnad">Dugnad</Link>
                <Link href="/dugnad/oppgaver">Dugnadsoppgaver</Link>
            </nav>
        </aside>
    );
};
